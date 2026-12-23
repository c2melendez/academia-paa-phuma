import test from 'node:test';
import assert from 'node:assert/strict';
import {fractionBatch} from '../qa/certification/fractions-release.mjs';

test('Fracciones E0 retains the exact reviewed public versions',()=>{
 const batch=fractionBatch();
 assert.equal(batch.length,24);
 for(const q of batch){
  assert.ok(q.explanation && q.optionExplanations[q.correct]);
  assert.ok(!('criteria' in q || 'dossier' in q || 'semantic_status' in q));
  for(const delta of [{correct:(q.correct+1)%4},{explanation:'otra'},{dossier:{}},{level:'otro'}]){
   assert.throws(()=>fractionBatch(batch.map(x=>x===q?{...q,...delta}:x)));
  }
 }
 assert.throws(()=>fractionBatch(batch.slice(1)));
 assert.throws(()=>fractionBatch([...batch.slice(1),batch[1]]));
});
