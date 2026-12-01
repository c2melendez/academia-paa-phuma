import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {R116_SUCCESSORS,projectR116} from '../data/disciplinaryR116Successors.js';
import {digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {readDisciplinaryReview,assessDisciplinary} from '../qa/certification/disciplinary-adjudication.mjs';
import {distinctOptionFeedback} from '../src/feedback.js';
test('R116 repairs entire insufficient R115 cohort; all 51 feedback paths, no old evidence transfer',()=>{
 const review=readDisciplinaryReview(),before=new Map(BANK.map(q=>[q.id,q])),projected=projectR116(BANK);
 const deficient=BANK.filter(q=>{const r=assessDisciplinary(q,{content_hash:digest(q),check_hash:fingerprint(q)},review);return r&&Object.values(r).some(v=>v.status==='ASSESSED_INSUFFICIENT')});
 assert.equal(deficient.length,17);assert.deepEqual(R116_SUCCESSORS.map(x=>x.id).sort(),deficient.map(x=>x.id).sort());
 assert.equal(projected.length,BANK.length);assert.equal(new Set(projected.map(q=>q.id)).size,BANK.length);
 let checked=0;const stems=new Set();
 for(const q of projected){const p=before.get(q.id);if(!deficient.some(r=>r.id===q.id)){assert.equal(digest(q),digest(p));continue;}
  assert.notEqual(digest(q),digest(p));assert.equal(q.correct,p.correct);for(const k of ['area','topic','subtopic','level'])assert.equal(q[k],p[k]);assert.equal(q.reviewStatus,'REVIEW');
  assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert.ok(!BANK.some(x=>x.prompt===q.prompt));stems.add(q.prompt);
  const fb=q.options.flatMap((_,i)=>i===q.correct?[]:[distinctOptionFeedback(q,i)]);assert.equal(new Set(fb).size,3);assert.ok(fb.every(x=>x.length>30));checked+=fb.length;
  assert.equal(assessDisciplinary(q,{content_hash:digest(q),check_hash:fingerprint(q)},review),null);
 }
 assert.equal(stems.size,17);assert.equal(checked,51);
 const by=new Map(projected.map(q=>[q.id,q]));
 assert.equal(by.get('disciplinary-avanzado-naturales-16').options[0],String(4/2*(6**2-2**2)-90).replace('-','−')+' J');
 assert.equal([2/2,1/.5,3/3,3/.5].indexOf(6),by.get('disciplinary-intermedio-naturales-5').correct);
 assert.throws(()=>projectR116(BANK.map(q=>q.id===R116_SUCCESSORS[0].id?{...q,prompt:q.prompt+'?'}:q)),/predecessor drift/);
 console.log('ADM_R116_REPAIR '+JSON.stringify({repaired:17,causal_alternatives:checked,unchanged:projected.length-17,semantic_status:'REVIEW',new_pass:0}));
});
