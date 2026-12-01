import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,candidateRows,review} from '../qa/certification/capacity-r58-review.mjs';
test('R58: individual references and repaired candidates bound to exact sources',()=>{
 const r=evaluate();assert.equal(r.reviewed,72);assert.equal(r.reference_matches,72);assert.equal(r.semantic_pass,0);assert.equal(r.repairs,6);
 assert.equal(r.records.filter(q=>q.kind==='CONTEXTUAL_ASSISTED_NOT_EXPERT').length,50);
 assert.equal(r.records.filter(q=>q.kind==='TEXTUAL_REFERENCE_ASSISTED').length,6);
 assert.equal(r.records.filter(q=>q.kind==='DISCIPLINARY_REFERENCE_ASSISTED').length,16);
 console.log('R58_INDIVIDUAL_REVIEW '+JSON.stringify({authority:r.authority,reviewed:r.reviewed,reference_matches:r.reference_matches,semantic_pass:r.semantic_pass,repairs:r.repairs,by_kind:Object.fromEntries([...new Set(r.records.map(x=>x.kind))].map(k=>[k,r.records.filter(x=>x.kind===k).length]))}));
});
test('R58: reject wrong key, duplicate option, stale source, promotion and missing ID',()=>{
 const clone=()=>structuredClone(candidateRows),mutate=()=>structuredClone(review);
 let a=clone();a[0].correct=(a[0].correct+1)%4;assert.throws(()=>evaluate(a),/reference\/key/);
 a=clone();a[0].options[1]=a[0].options[0];assert.throws(()=>evaluate(a),/alternatives/);
 assert.throws(()=>evaluate(candidateRows,review,()=>Buffer.from('changed')),/stale review/);
 let b=mutate();b.records[0].decision='PASS_SEMANTIC';assert.throws(()=>evaluate(candidateRows,b),/promotion/);
 b=mutate();b.records.pop();assert.throws(()=>evaluate(candidateRows,b),/cohort/);
 a=clone();a[0].candidateOnly=false;assert.throws(()=>evaluate(a),/authority/);
});
