import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {projectCellStudyPairRepairs} from './cell-study-pair-repairs.mjs';
import {digest,fingerprint} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';
const path='qa/certification/evidence/ADM-cell-pair-successors-executed.json',root=new URL('../../',import.meta.url),read=p=>readFileSync(new URL(p,root));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const sha=b=>createHash('sha256').update(b).digest('hex');
export function recoverCellPairSuccessors({reader=read,projection=projectCellStudyPairRepairs()}={}){
 const bytes=reader(path);assert.equal(blob(bytes),'9450569509a8c0b47689330cb2319629ed584a1e','stale pair successors receipt');
 const r=JSON.parse(bytes);
 assert.deepEqual([r.authority,r.checkout,r.run,r.job,r.conclusion,r.play_checkout],['EXECUTED_SIX_CELL_PAIR_SUCCESSORS_NO_PASS','1579eae9d5edfde4cbe052327f16169790a31d43',47480445267,145549845059,'success','416b8a69e3342f549e4a97f24ad3ccbe241c4319']);
 for(const [p,h] of Object.entries(r.pins)){if(p==='qa/certification/cell-study-pair-repairs.mjs')continue;assert.equal(blob(reader(p)),h,'stale pair successor dependency '+p);}
 assert.equal(projection.rows.length,168);
 assert.equal(sha(projection.rows.map(q=>q.id+'|'+digest(q)+'|'+sha(JSON.stringify(q))).sort().join('\n')),r.identity_sha256,'stale pair cohort');
 assert.equal(sha(projection.rows.map(q=>q.id+'|'+digest(q)).sort().join('\n')),r.content_identity_sha256);
 assert.deepEqual(r.screen,{study:150,exam:18,play:450,repaso:37,reference_rows:1420,changed:6,whole_signal_ids:0,subdecision_signal_ids:0,changed_signal_ids:0,new_pass:0});
 const af=new Map(r.af.map(x=>[x.id,x])),h=new Map(r.h.map(x=>[x.id,x]));assert.equal(af.size,6);assert.equal(h.size,6);assert.equal(projection.changes.length,6);
 const records=projection.changes.map(c=>{
 const q=projection.rows.find(q=>q.id===c.id),a=af.get(c.id),b=h.get(c.id);assert.ok(q&&a&&b);assert.equal(digest(q),c.content_hash);assert.equal(a.content_hash,c.content_hash);assert.equal(b.content_hash,c.content_hash);
 for(const k of 'ABCDEF'){const v=a.criteria[k];assert.equal(v.status,'ASSESSED_SUFFICIENT');assert.ok(v.score>=3);for(const e of v.evidence){assert.equal(e.content_hash,c.content_hash);assert.equal(e.predecessor_hash,c.predecessor_hash);assert.equal(e.check_hash,fingerprint(q));assert.equal(sha(reader(e.source_ref)),e.source_sha256);}}
 assert.equal(a.criteria.B.oracle_status,'VERIFIED');assert.deepEqual([b.correct_path,b.distractor_path,b.all_distractors,b.fixture_only,b.new_pass],[true,true,true,true,0]);
 const criteria={...a.criteria,H:{status:'ASSESSED_SUFFICIENT',score:3,reason:'Cuatro alternativas observadas en navegador aislado.',evidence:[{source_ref:path,content_hash:c.content_hash,run:r.run,job:r.job,artifact:r.artifacts.h.id,fixture_only:true}]},G:{status:'PARTIAL',score:null,reason:'Contraste sin señales; falta exclusividad material integral.',evidence:[{source_ref:path,content_hash:c.content_hash,run:r.run,job:r.job,artifact:r.artifacts.g.id,screen_only:true}]}};
 const d={id:q.id,content_hash:c.content_hash,criteria};return {...d,...decideNativeDossier(d)};
 });
 assert.ok(records.every(d=>d.pending.join('')==='G'&&d.new_pass===0));return records;
}
