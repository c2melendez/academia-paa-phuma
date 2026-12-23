import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedPercentages} from '../qa/certification/percentages-r207-practice.mjs';
import {readNativeAdmissionSegment} from '../qa/certification/native-admission-segment-current.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {checkPercentage} from '../qa/certification/percentages-r207-oracle.mjs';
import {decideNativeDossier} from '../qa/certification/native-dossier-gate-current.mjs';
test('R207 exact Study decisions, feedback, stale and ambiguous negatives',()=>{
 const a=reviewedPercentages(),s=readNativeAdmissionSegment('MATEMATICAS-01-PORCENTAJES','estudio');
 assert.deepEqual(a.map(x=>x.record),s.records);
 assert.equal(digest(a.map(({q})=>({id:q.id,content_hash:digest(q),paths:s.source.paths_per_id})).sort((a,b)=>a.id.localeCompare(b.id))),s.source.observations);
 for(const {q,criteria} of a){
  assert.throws(()=>checkPercentage({...q,correct:(q.correct+1)%4}));
  assert.throws(()=>checkPercentage({...q,options:q.options.map(()=>q.options[q.correct])}));
  assert.equal(decideNativeDossier({id:q.id,criteria},{staleCriteria:['H']}).decision,'COMPLETE_CRITERIA');
  assert.equal(q.optionExplanations[q.correct],q.explanation);
  assert.ok(Object.values(q.optionExplanations).every(x=>x.endsWith(q.explanation)));
 }
});

import {studySuccessorPublicationState} from '../scripts/adm92-successors.mjs';
test('ADM 9.2 holds arithmetic Study successors until exact Proporciones E1 revalidation',()=>{
 const bundle={checkout:'a'.repeat(40)};
 assert.equal(studySuccessorPublicationState(undefined,bundle).status,'BLOCKED_MISSING_E1');
 const pending={authority:'REVALIDATION_PENDING',historical_semantic_pass:150,semantic_pass:147,
  revalidation_pending:3,new_pass:0,admissions:[],pending_records:[{},{},{}],
  impacted_dependencies:[{path:'.github/workflows/pages-docente.yml'},{path:'scripts/publish-cell-c09-pages.mjs'}],
  untracked_dependencies:[{path:'scripts/publish-proportions-exam.mjs'},{path:'scripts/adm92-successors.mjs'}]};
 const held=studySuccessorPublicationState(pending,bundle);
 assert.equal(held.allow,false);assert.equal(held.status,'HELD_REVALIDATION_PENDING');
 const ready={authority:'NATIVE_PROPORTIONS_STUDY_E1_RECONCILED',semantic_pass:150,new_pass:0,
  revalidation_pending:0,checkout:bundle.checkout,
  publication:{marker:bundle.checkout,conclusion:'success',destination:'github-pages',artifact_sha256:'b'.repeat(64)}};
 const accepted=studySuccessorPublicationState(ready,bundle);
 assert.equal(accepted.allow,true);assert.equal(accepted.status,'READY');
 const invalid=studySuccessorPublicationState({...pending,semantic_pass:146},bundle);
 assert.equal(invalid.allow,false);assert.equal(invalid.status,'BLOCKED_INVALID_E1');
});
