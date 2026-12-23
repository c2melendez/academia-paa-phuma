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
