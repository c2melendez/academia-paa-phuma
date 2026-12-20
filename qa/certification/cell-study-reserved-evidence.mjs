// R245: reconcile executed R242 receipts by exact identity, not by count.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {projectCellStudyReservedRepairs} from './cell-study-reserved-repairs.mjs';
import {observeCurrentCellStudyEvidence as observeR242} from './cell-study-current-evidence.mjs';
import {digest,fingerprint} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';
const path='qa/certification/evidence/ADM-cell-reserved-successors-executed.json',root=new URL('../../',import.meta.url),read=p=>readFileSync(new URL(p,root));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const sha=b=>createHash('sha256').update(b).digest('hex');
export function recoverCellReservedSuccessors({reader=read,projection=projectCellStudyReservedRepairs()}={}){
 const bytes=reader(path);assert.equal(blob(bytes),'8d165ca71e5932a5def13397c9969dc36b72e066','stale R245 receipt');
 const r=JSON.parse(bytes);
 assert.deepEqual([r.authority,r.checkout,r.run,r.job,r.conclusion,r.play_checkout],['EXECUTED_TWO_CELL_RESERVED_SUCCESSORS_NO_PASS','3346a937b8346560eda67f0bda45ac9a21648513',47489518704,145578798183,'success','416b8a69e3342f549e4a97f24ad3ccbe241c4319']);
 assert.equal(Object.keys(r.pins).length,10);
 for(const [p,h] of Object.entries(r.pins)){if(p==='qa/certification/cell-study-reserved-repairs.mjs')continue;assert.equal(blob(reader(p)),h,'stale R245 dependency '+p);}
 assert.deepEqual(r.summary,{ids:2,response_paths:8,correct:2,distractor:6,new_pass:0});
 assert.deepEqual(r.screen,{study:150,exam:18,play:450,repaso:37,reference_rows:1420,changed:2,whole_signal_ids:0,subdecision_signal_ids:0,changed_signal_ids:0,new_pass:0});
 assert.deepEqual([r.artifacts.h.id,r.artifacts.g.id],[15919962356,15919987347]);
 const canonical=projectCellStudyReservedRepairs(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(projection.rows.length,168);assert.equal(by.size,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale R245 identity '+q.id);
 assert.deepEqual(projection.changes,canonical.changes);
 const af=new Map(r.af.map(x=>[x.id,x])),h=new Map(r.h.map(x=>[x.id,x]));assert.equal(af.size,2);assert.equal(h.size,2);assert.equal(r.af.length,2);assert.equal(r.h.length,2);
 return projection.changes.map(c=>{
  const q=by.get(c.id),a=af.get(c.id),b=h.get(c.id);assert.ok(q&&a&&b);
  assert.equal(q.bankRole,'estudio');assert.equal(digest(q),c.content_hash);assert.equal(a.content_hash,c.content_hash);assert.equal(b.content_hash,c.content_hash);
  assert.deepEqual(a.pending,['G','H']);assert.equal(a.new_pass,0);
  for(const k of 'ABCDEF'){const v=a.criteria[k];assert.equal(v.status,'ASSESSED_SUFFICIENT');assert.ok(Number.isInteger(v.score)&&v.score>=3&&v.score<=4&&v.reason.trim()&&v.evidence.length);
   for(const e of v.evidence){assert.equal(e.content_hash,c.content_hash);assert.equal(e.predecessor_hash,c.predecessor_hash);assert.equal(e.check_hash,fingerprint(q));assert.equal(e.criteria_revision,'7.11');assert.equal(sha(reader(e.source_ref)),e.source_sha256);}
  }
  assert.equal(a.criteria.B.oracle_status,'VERIFIED');
  assert.deepEqual([b.correct_path,b.distractor_path,b.all_distractors,b.fixture_only,b.new_pass],[true,true,true,true,0]);
  const criteria={...a.criteria,H:{status:'ASSESSED_SUFFICIENT',score:3,reason:'Cuatro alternativas ejecutadas en navegador aislado; no publicación.',evidence:[{source_ref:path,content_hash:c.content_hash,checkout:r.checkout,run:r.run,job:r.job,artifact:r.artifacts.h.id,fixture_only:true}]},G:{status:'PARTIAL',score:null,reason:'Cribado sin señales en R2 histórico; falta G integral y C09.',evidence:[{source_ref:path,content_hash:c.content_hash,run:r.run,job:r.job,artifact:r.artifacts.g.id,screen_only:true}]}};
  const d={id:q.id,content_hash:c.content_hash,criteria},result={...d,...decideNativeDossier(d)};
  assert.deepEqual(result.pending,['G']);assert.equal(result.new_pass,0);return result;
 });
}
export function observeCurrentCellStudyEvidence({includeDossier=false,projection=projectCellStudyReservedRepairs(),reader=read}={}){
 const previous=observeR242({projection,includeDossier}),receipts=recoverCellReservedSuccessors({reader,projection}),by=new Map(receipts.map(d=>[d.id,d]));
 const records=previous.records.map(q=>{
  if(q.afh_observed){assert.ok(!by.has(q.id));return q;}
  const d=by.get(q.id);assert.ok(d);assert.equal(d.content_hash,q.content_hash);
  return {...q,...(includeDossier?{observedCriteria:d.criteria}:{}),evidence_source:'R245-R242',afh_observed:true,pending:d.pending};
 });
 assert.equal(records.length,150);assert.equal(records.filter(q=>q.afh_observed).length,150);
 return {...previous,records,summary:{study:150,exact_AF_H:150,awaiting_AF_H:0,full_G_pending:150,new_pass:0}};
}
