import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {projectCellStudyLocalRepair} from './cell-study-local-repair.mjs';
import {digest,fingerprint} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';
const path='qa/certification/evidence/ADM-cell-local-successor-executed.json',root=new URL('../../',import.meta.url),read=p=>readFileSync(new URL(p,root));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const sha=b=>createHash('sha256').update(b).digest('hex');
export function recoverCellLocalSuccessor({reader=read,projection=projectCellStudyLocalRepair()}={}){
 const b=reader(path);assert.equal(blob(b),'4cabf61760d6997caf6d1a5ab27fb3ef84039915','stale local successor receipt');
 const r=JSON.parse(b);assert.deepEqual([r.run,r.job,r.conclusion,r.checkout],[47473438441,145527209825,'success','78c728b10d02b78823997e63aefec63022eb3ffa']);
 for(const [p,h] of Object.entries(r.pins))assert.equal(blob(reader(p)),h,'stale local successor dependency '+p);
 const c=projection.changes[0],q=projection.rows.find(q=>q.id===c.id);
 assert.equal(projection.changes.length,1);assert.equal(digest(q),c.content_hash);assert.equal(r.af.content_hash,c.content_hash);assert.equal(r.h.content_hash,c.content_hash);
 for(const k of 'ABCDEF'){const v=r.af.criteria[k];assert.equal(v.status,'ASSESSED_SUFFICIENT');assert.ok(v.score>=3);for(const e of v.evidence){assert.equal(e.content_hash,digest(q));assert.equal(e.predecessor_hash,c.predecessor_hash);assert.equal(e.check_hash,fingerprint(q));assert.equal(sha(reader(e.source_ref)),e.source_sha256);}}
 assert.equal(r.af.criteria.B.oracle_status,'VERIFIED');assert.deepEqual([r.h.correct_path,r.h.distractor_path,r.h.all_distractors,r.h.fixture_only,r.h.new_pass],[true,true,true,true,0]);
 assert.deepEqual(r.screen,{study:150,exam:18,play:450,repaso:37,reference_rows:1420,changed:1,whole_signal_ids:0,subdecision_signal_ids:0,changed_signal_ids:0,new_pass:0});
 const criteria={...r.af.criteria,H:{status:'ASSESSED_SUFFICIENT',score:3,reason:'Cuatro alternativas observadas en navegador aislado.',evidence:[{source_ref:path,content_hash:digest(q),run:r.run,job:r.job,artifact:r.artifacts.h.id,fixture_only:true}]},G:{status:'PARTIAL',score:null,reason:'Cribado publicado sin señales; falta decisión G integral.',evidence:[{source_ref:path,content_hash:digest(q),run:r.run,job:r.job,artifact:r.artifacts.g.id,screen_only:true}]}};
 const d={id:q.id,content_hash:digest(q),criteria};return {...d,...decideNativeDossier(d)};
}
