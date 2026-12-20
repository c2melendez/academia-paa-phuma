import {assertCellWorkflow} from '../qa/certification/cell-publication-e1.mjs';
// Recover successful candidate subchecks without claiming that the parent
// CI jobs passed. No historical publication pin or admission is changed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {projectCellStudyFocusedRepairs} from '../qa/certification/cell-study-reconciliation.mjs';
import {digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {decideNativeDossier} from '../qa/certification/native-dossier-gate.mjs';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const sha=b=>createHash('sha256').update(b).digest('hex');
const ref='qa/certification/evidence/ADM-cell-focused-executed-subchecks.json';
function recover(reader=read,projection=projectCellStudyFocusedRepairs()){
 const bytes=reader(ref);assert.equal(blob(bytes),'8fb64f9146f2798665649801bdcbb7ed07676508','stale focused observation');
 const r=JSON.parse(bytes);
 assert.equal(r.authority,'EXECUTED_FOCUSED_CELL_SUBCHECKS_NO_PASS');
 assert.equal(r.checkout,'92b8c97cfae6a937e14a9aa2fb8419d3852d8834');
 assert.deepEqual([r.af.run,r.af.job,r.af.job_conclusion,r.af.subcheck,r.h.run,r.h.job,r.h.job_conclusion,r.h.subcheck,r.h.artifact,r.g.run,r.g.job,r.g.conclusion,r.g.artifact],[47446077179,145435747362,'failure','success',47446077179,145435746729,'failure','success',15901385753,47446077174,145435747156,'success',15901140277]);
 assert.equal(r.g.play_checkout,'6971ec4496da900be6745dc3a62cf3d36dace98f');
 assert.deepEqual(r.g.summary,{study:150,exam:18,play:450,repaso:64,reference_rows:1420,changed:6,whole_signal_ids:0,subdecision_signal_ids:0,changed_signal_ids:0,new_pass:0});
 for(const [p,h] of Object.entries(r.pins)){if(p==='data/questionBank.js'||p==='qa/certification/cell-study-reconciliation.mjs'||p==='tests/adm-cell-study-focused-oracle.test.js')continue;assert.equal(blob(reader(p)),h,'stale focused dependency '+p);}
 assertCellWorkflow(reader('.github/workflows/deploy.yml'));
 assert.equal(blob(reader('.github/workflows/r54-bilateral.yml')),'c48697f8c59b10a0119cf10483f28a31d103e3f0');
 const af=new Map(r.af.records.map(x=>[x.id,x])),h=new Map(r.h.records.map(x=>[x.id,x]));
 assert.equal(af.size,6);assert.equal(h.size,6);assert.equal(projection.changes.length,6);
 const rows=projection.changes.map(c=>{
  const q=projection.rows.find(q=>q.id===c.id),a=af.get(c.id),b=h.get(c.id);
  assert.ok(q&&a&&b);assert.equal(q.bankRole,'estudio');
  assert.equal(digest(q),c.content_hash);assert.equal(a.content_hash,c.content_hash,'stale focused A-F');assert.equal(b.content_hash,c.content_hash,'stale focused H');
  assert.deepEqual(a.pending,['G','H']);assert.equal(a.new_pass,0);
  for(const k of 'ABCDEF'){
   const v=a.criteria[k];assert.equal(v.status,'ASSESSED_SUFFICIENT');assert.ok(v.score>=3&&v.reason.trim());
   for(const e of v.evidence){assert.equal(e.content_hash,c.content_hash);assert.equal(e.check_hash,fingerprint(q));assert.equal(e.predecessor_hash,c.predecessor_hash);}
  }
  assert.equal(a.criteria.B.oracle_status,'VERIFIED');
  assert.deepEqual([b.correct_path,b.distractor_path,b.all_distractors,b.fixture_only,b.new_pass],[true,true,true,true,0]);
  const criteria={...a.criteria,H:{status:'ASSESSED_SUFFICIENT',score:3,reason:'Cuatro alternativas ejecutadas en navegador compilado y proyección aislada; no publicación.',evidence:[{source_ref:ref,content_hash:c.content_hash,checkout:r.checkout,run:r.h.run,job:r.h.job,artifact:r.h.artifact,fixture_only:true}]},G:{status:'PARTIAL',score:null,reason:'Cribado sin señales frente a R3 candidato; falta decisión semántica integral y contraste Play publicado.',evidence:[{source_ref:ref,content_hash:c.content_hash,checkout:r.checkout,run:r.g.run,job:r.g.job,artifact:r.g.artifact,screen_only:true}]}};
  const d={id:q.id,content_hash:c.content_hash,criteria};
  return {...d,...decideNativeDossier(d)};
 });
 assert.ok(rows.every(d=>d.pending.join('')==='G'&&d.new_pass===0));
 return rows;
}
test('R235 recover six individual A-F and H subchecks, keep G pending and historical workflow pins exact',()=>{
 const rows=recover();assert.equal(rows.length,6);
 console.log('ADM_CELL_FOCUSED_RECOVERED '+JSON.stringify({ids:rows.length,verified_B:6,observed_H:6,pending_G:6,new_pass:0}));
});
test('R235 rejects stale observation, workflow or successor payload',()=>{
 for(const path of [ref,'.github/workflows/deploy.yml','.github/workflows/r54-bilateral.yml','src/main.js'])assert.throws(()=>recover(p=>p===path?Buffer.concat([read(p),Buffer.from('\n')]):read(p)));
 const p=projectCellStudyFocusedRepairs();
 assert.throws(()=>recover(read,{...p,rows:p.rows.map(q=>q.id===p.changes[0].id?{...q,prompt:q.prompt+' alterado'}:q)}));
});
