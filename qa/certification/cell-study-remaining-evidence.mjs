import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {projectCellStudyRemainingPairs} from './cell-study-remaining-pairs.mjs';
import {digest,fingerprint} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';
const path='qa/certification/evidence/ADM-cell-remaining-successors-executed.json',root=new URL('../../',import.meta.url),read=p=>readFileSync(new URL(p,root));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const sha=b=>createHash('sha256').update(b).digest('hex');
export function recoverCellRemainingSuccessors({reader=read,projection=projectCellStudyRemainingPairs()}={}){
 const bytes=reader(path);assert.equal(blob(bytes),'37effc69a21b6aa8a0d5f09eee2f0df9dafb1a46','stale remaining receipt');
 const r=JSON.parse(bytes);assert.deepEqual([r.authority,r.checkout,r.run,r.job,r.conclusion,r.play_checkout],['EXECUTED_FIFTEEN_CELL_REMAINING_SUCCESSORS_NO_PASS','f15acaacd1a46632e9c0900bbbf0606a3fe78352',47487013940,145570887032,'success','416b8a69e3342f549e4a97f24ad3ccbe241c4319']);
 for(const [p,h] of Object.entries(r.pins)){if(p==='qa/certification/cell-study-remaining-pairs.mjs')continue;assert.equal(blob(reader(p)),h,'stale remaining dependency '+p);}
 const canonical=projectCellStudyRemainingPairs();assert.equal(projection.rows.length,168);
 const by=new Map(projection.rows.map(q=>[q.id,q]));assert.equal(by.size,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale remaining cohort '+q.id);
 assert.deepEqual(r.screen,{study:150,exam:18,play:450,repaso:37,reference_rows:1420,changed:15,whole_signal_ids:0,subdecision_signal_ids:0,changed_signal_ids:0,new_pass:0});
 const af=new Map(r.af.map(x=>[x.id,x])),h=new Map(r.h.map(x=>[x.id,x]));assert.equal(af.size,15);assert.equal(h.size,15);assert.deepEqual(projection.changes,canonical.changes);
 const records=projection.changes.map(c=>{
 const q=by.get(c.id),a=af.get(c.id),b=h.get(c.id);assert.ok(q&&a&&b);assert.equal(digest(q),c.content_hash);assert.equal(a.content_hash,c.content_hash);assert.equal(b.content_hash,c.content_hash);
 for(const k of 'ABCDEF'){const v=a.criteria[k];assert.equal(v.status,'ASSESSED_SUFFICIENT');assert.ok(v.score>=3);for(const e of v.evidence){assert.equal(e.content_hash,c.content_hash);assert.equal(e.predecessor_hash,c.predecessor_hash);assert.equal(e.check_hash,fingerprint(q));assert.equal(sha(reader(e.source_ref)),e.source_sha256);}}
 assert.equal(a.criteria.B.oracle_status,'VERIFIED');assert.deepEqual([b.correct_path,b.distractor_path,b.all_distractors,b.fixture_only,b.new_pass],[true,true,true,true,0]);
 const criteria={...a.criteria,H:{status:'ASSESSED_SUFFICIENT',score:3,reason:'Cuatro alternativas observadas en navegador aislado.',evidence:[{source_ref:path,content_hash:c.content_hash,run:r.run,job:r.job,artifact:r.artifacts.h.id,fixture_only:true}]},G:{status:'PARTIAL',score:null,reason:'Cribado sin señales; no se acredita exclusividad material integral.',evidence:[{source_ref:path,content_hash:c.content_hash,run:r.run,job:r.job,artifact:r.artifacts.g.id,screen_only:true}]}};
 const d={id:q.id,content_hash:c.content_hash,criteria};return {...d,...decideNativeDossier(d)};
 });assert.ok(records.every(d=>d.pending.join('')==='G'&&d.new_pass===0));return records;
}
