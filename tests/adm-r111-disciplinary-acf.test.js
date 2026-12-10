import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {readDisciplinaryReview,assessDisciplinary} from '../qa/certification/disciplinary-adjudication.mjs';
test('R111 individual A/C/F decisions, no automatic G or promotion',()=>{
 const review=readDisciplinaryReview(),byId=new Map(BANK.map(q=>[q.id,q]));const counts={A:0,C:0,F:0},insufficient={C:0,F:0};
 for(const row of review.rows.values()){
  const q=byId.get(row.id),e={content_hash:digest(q),check_hash:fingerprint(q)};
  const a=assessDisciplinary(q,e,review);
  if(row.repair){assert.equal(a,null);continue;}
  assert.ok(a.A.evidence.some(x=>x.source==='GUIA-PRE-U-UNAH-2026'&&[5,7,8,9].includes(x.printed_page)));
  for(const k of ['A','C','F'])if(a[k]){if(a[k].status==='ASSESSED_SUFFICIENT'){assert.equal(a[k].score,3);counts[k]++;}else{assert.equal(a[k].score,2);assert.equal(a[k].status,'ASSESSED_INSUFFICIENT');insufficient[k]++;}}
  assert.equal(a.G,undefined);assert.equal(a.semantic_status,undefined);
  const mutated={...q,options:[...q.options].reverse()};
  assert.equal(assessDisciplinary(mutated,{content_hash:digest(mutated),check_hash:fingerprint(mutated)},review),null);
 }
 assert.deepEqual(counts,{A:30,C:17,F:19});assert.deepEqual(insufficient,{C:13,F:11});
 console.log('ADM_R111_ACF '+JSON.stringify({...counts,insufficient,new_pass:0}));
});