import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {operationsExamCandidates as cohort} from '../data/operationsExamCandidates.js';
import {projectOperationsExamReview} from '../qa/certification/operations-exam-review.mjs';
test('native exclusive Operations: all 24 individual A–G dossiers and 72 causal alternatives, H partial',()=>{
 const r=projectOperationsExamReview();assert.equal(r.criteria_A_G,24);assert.equal(r.partial_H,24);assert.equal(r.new_pass,0);assert.equal(r.activation_authorized,false);
 assert.ok(r.records.every(x=>x.pending.length===1&&x.pending[0]==='H'&&x.criteria.B.oracle_status==='VERIFIED'));
 for(const d of r.distributions)assert.deepEqual(d.forms.map(x=>x.length),[2,2,2,1,1]);
 console.log('ADM_OPERACIONES_EXAM_NATIVE_REVIEW '+JSON.stringify({ids:r.inventory,criteria_A_G:r.criteria_A_G,causal_alternatives:72,partial_H:r.partial_H,new_pass:r.new_pass}));
});
test('exclusive review refuses changed payload or causal computation and never grants PASS',()=>{
 const mutated=cohort.map((q,i)=>i===0?{...q,prompt:'Calcula 1+1.'}:q);assert.throws(()=>projectOperationsExamReview(mutated),/identity mismatch/);
 const evidence=JSON.parse(readFileSync(new URL('../qa/certification/operations-exam-individual-review.json',import.meta.url)));evidence.records[0].distractors[0].expression='1+1';assert.throws(()=>projectOperationsExamReview(cohort,Buffer.from(JSON.stringify(evidence))),/C\/E mismatch/);
});
