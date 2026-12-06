import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {operationsStudyCoverageCandidates as candidates} from '../qa/certification/operations-study-coverage-candidates.mjs';
import {reviewExecutedStudy,expectedStudySolution} from '../qa/certification/operations-study-c09-executed-review.mjs';
const proof=()=>JSON.parse(readFileSync('qa/certification/evidence/ADM-MAT-ARIT-01-estudio-C09-executed-review.json'));
test('45 exact dossiers: every E explanation, G scope and H receipt supports submission, not admission',()=>{
 const r=reviewExecutedStudy();
 assert.equal(r.records.length,45);assert.equal(r.new_pass,0);assert.equal(r.activation_authorized,false);
 for(const d of r.records){
  assert.equal(d.decision,'SUBMIT_NATIVE_ADJUDICATION');assert.deepEqual(d.pending,[]);assert.deepEqual(d.insufficient,[]);
  assert.equal(d.oracle_status,'VERIFIED');assert.equal(d.semantic_status,'REVIEW');
  assert.ok([...'ABCDEFGH'].every(k=>d.criteria[k].status==='ASSESSED_SUFFICIENT'&&d.criteria[k].score>=3&&d.criteria[k].evidence.length));
  assert.equal(d.live.bankRole,'estudio');assert.equal(Object.hasOwn(d.live,'candidateOnly'),false);
 }
 console.log('ADM_STUDY_C09_REVIEW_COMPLETE '+JSON.stringify({ids:45,criteria_A_H:45,verified_B:45,eligible_for_submission:45,new_pass:0,activation:false}));
});
test('reject missing browser paths, signal, stale pin, and incorrect solution even with same answer',()=>{
 let p=proof();p.browser.records[0].study_paths=3;assert.throws(()=>reviewExecutedStudy({receipt:p}),/H identity mismatch/);
 p=proof();p.bilateral.summary.near=1;assert.throws(()=>reviewExecutedStudy({receipt:p}),/G provenance or signals/);
 p=proof();p.git_blob_dependencies['src/main.js']='0'.repeat(40);assert.throws(()=>reviewExecutedStudy({receipt:p}),/stale review dependency/);
 const q=candidates.find(q=>q.level==='intermedio'&&q.objective==='OP-02');
 assert.equal(expectedStudySolution(q.prompt),q.explanation);
 const altered=structuredClone(candidates);
 const x=altered.find(z=>z.id===q.id),old=x.explanation;
 x.explanation=old.replace('el envío se suma una vez','el envío se resta una vez');x.wrongExplanation=x.explanation;
 for(const k of Object.keys(x.optionExplanations))x.optionExplanations[k]=x.optionExplanations[k].replace(old,x.explanation);
 // H identity check catches any altered text before adjudication. E is independent.
 assert.notEqual(expectedStudySolution(x.prompt),x.explanation);
 assert.throws(()=>reviewExecutedStudy({bank:altered}),/H identity mismatch/);
});
