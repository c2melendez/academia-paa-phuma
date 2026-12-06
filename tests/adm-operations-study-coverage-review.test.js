import test from 'node:test';
import assert from 'node:assert/strict';
import {operationsStudyCoverageCandidates as bank} from '../qa/certification/operations-study-coverage-candidates.mjs';
import {projectStudyCoverageReview} from '../qa/certification/operations-study-coverage-review.mjs';
test('individual Study review binds 45 hashes, 135 causal values, independent B and explicit remaining criteria',()=>{
 const rows=projectStudyCoverageReview();
 assert.equal(rows.length,45);
 for(const r of rows){
  assert.equal(r.criteria.B.oracle_status,'VERIFIED');
  assert.deepEqual(r.pending,['E','G','H']);
  assert.equal(r.decision,'COMPLETE_CRITERIA');
  assert.equal(r.semantic_status,'REVIEW');assert.equal(r.new_pass,0);
 }
 const changed=structuredClone(bank),q=changed[0],wrong=(q.correct+1)%4;
 q.optionExplanations[wrong]='Explicación genérica. '+q.explanation;
 assert.throws(()=>projectStudyCoverageReview(changed),/causal option mismatch/);
 console.log('ADM_STUDY_C09_DOSSIERS '+JSON.stringify({ids:45,verified_B:45,criteria_ABCD_F:45,pending:['E','G','H'],new_pass:0}));
});
