import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalog,projectPublic} from '../qa/certification/project-public.mjs';
import {publicExam} from '../qa/certification/public-c09.mjs';
import {readNativeAdmissionSegment} from '../qa/certification/native-admission-segment-current.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../qa/certification/'+p+'.json',import.meta.url)));
const c=read('contracts/ADM-SIM-EXAM-001_v1.0');
test('90 scopes, 1800 positions, no automatic admission',()=>{
 assert.equal(catalog(c).size,90);
 const invalid=structuredClone(c);
 invalid.areas[0].subtopics[0].per_level++;
 assert.throws(()=>catalog(invalid));
 assert.throws(()=>projectPublic(c,{bank:[],bundle:{rows:[]}}));
});
for(const entry of read('public/index'))test(entry.scope+' exact public identities and 5 forms per level',()=>{
 const s=readNativeAdmissionSegment(entry.scope,'simulacro'),items=read('public/'+entry.scope);
 const teacher=items.map(q=>({...q,role:'simulacro',hash:digest(q)}));
 const check=(qs,t)=>publicExam(s,qs,t,c,entry.objectives);
 assert.equal(check(items,teacher).length,items.length);
 assert.throws(()=>check(items.slice(1),teacher));
 assert.throws(()=>check(items,teacher.slice(1)));
 for(const q of items){
  const changed=items.map(x=>x===q?{...x,correct:(q.correct+1)%4}:x);
  assert.throws(()=>check(changed,teacher));
 }
});

import {publicAdmissions} from '../qa/certification/public-c09.mjs';
test('Porcentajes E1 binds each version and rejects stale Pages and partial evidence',()=>{
 const scope='MATEMATICAS-01-PORCENTAJES';
 const e=read('evidence/ADM-'+scope+'-c09-pages-e1');
 const segment=readNativeAdmissionSegment(scope,'simulacro');
 const items=read('public/'+scope);
 const teacher=items.map(q=>({...q,role:'simulacro',hash:digest(q)}));
 const rows=publicExam(segment,items,teacher,c,e.coverage.map(m=>m.objective));
 // Independent solutions in the order of the pinned public stimuli.
 const solutions=[
  [240*35,100],[54*100,60],[(100-80)*100,80],[48-32,1],[180*85,100],[100-37-42,1],[(6+18)*100,20+30],[(50-40)*100,40],
  [(360-90)*40,100],[(420-36)*100,80],[(72-40)*100,160],[45*100/50-42*100/60,1],[800*125*90,10000],[320*(100-25-30),100],[80*10+120*20,200],[20*100,80],
  [(600-90-30)*75,100],[810*10000,120*75],[(500*88/100-400)*100,400],[(250*.4+65)*100/300-40,1],[2400*75*80*30,1000000],[500*(100-24-18)*60,10000],[(500*.48-200*.3)*100,300],[(720-480)*100,480]];
 for(const [i,q] of items.entries()){
  const [num,den]=solutions[i];
  assert.deepEqual(q.options.filter(o=>{
   const [a,b=1]=o.split('/').map(Number);
   return b>0&&a*den===num*b;
  }),[q.options[q.correct]]);
 }
 const admitted=publicAdmissions(segment,rows,e);
 assert.equal(admitted.length,24);
 for(const [i,a] of admitted.entries()){
  assert.equal(a.content_hash,digest(items[i]));
  assert.equal(a.teacher_status,'PENDING');
  assert.equal(a.empirical_status,'NOT_RUN');
  assert.equal(a.publication.checkout,e.pages.marker);
  assert.equal(a.oracle_status,'VERIFIED');
 }
 for(const change of [r=>r.pages.marker='0'.repeat(40),r=>r.ci.conclusion='failure',
   r=>r.rows.pop(),r=>r.rows[0].content_hash='0'.repeat(64),r=>r.full_exam_enabled=true]){
  const bad=structuredClone(e);change(bad);
  assert.throws(()=>publicAdmissions(segment,rows,bad));
 }
});
