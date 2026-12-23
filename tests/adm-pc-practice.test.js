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
