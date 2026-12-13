import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {reviewCellV111StudyAlignment,reviewCellV111RepairedDossiers,recoverATPAlignment} from '../qa/certification/cell-v111-distractor-oracle.mjs';
import {projectCellReservedCompositionEvidence} from '../qa/certification/cell-reserved-composition-evidence.mjs';

export function verifyATP(projection,readPlay){
 const dossiers=reviewCellV111RepairedDossiers({projection});
 const report=reviewCellV111StudyAlignment({readPlay,dossiers});
 assert.equal(report.records.length,2);
 for(const row of report.records){
  const q=projection.rows.find(item=>item.id===row.id);
  const criteria=recoverATPAlignment(q);
  assert.equal(recoverATPAlignment({...q,correct:(q.correct+1)%4}),null);
  assert.equal(recoverATPAlignment({...q,prompt:q.prompt+'!'}),null);
  for(const key of ['A','F']){
   const [proof]=criteria[key].evidence;
   assert.equal(proof.source_sha256,report.dependencies[proof.source_ref]);
   assert.equal(proof.route_sha256,report.dependencies['src/components/review/CellReviewR4.tsx']);
   assert.equal(proof.content_hash,row.content_hash);
  }
  assert.equal(row.pf.status,'FORM_ANALOGUE_REVIEW');
  assert.equal(row.pc.status,'CANDIDATE_SUPPORT_REVIEW');
 }
 for(const file of Object.keys(report.dependencies)){
  assert.throws(()=>reviewCellV111StudyAlignment({dossiers,readPlay:path=>
   path===file?Buffer.from('changed'):readPlay(path)}),/stale Cell alignment dependency/);
 }
 return report;
}
if(import.meta.main){
 const root=process.argv[2];
 assert.ok(root,'Play checkout required');
 console.log('ADM_ATP_ALIGNMENT',JSON.stringify(verifyATP(projectCellReservedCompositionEvidence(),path=>readFileSync(resolve(root,path)))));
}
