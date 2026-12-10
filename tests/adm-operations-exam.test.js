import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {operationsExamCandidates as cohort} from '../data/operationsExamCandidates.js';
import {solveExamOperation,canonicalExamAnswer} from '../qa/certification/operations-exam-oracle.mjs';
import {BANK} from '../data/questionBank.js';
import {candidateBank} from '../scripts/phuma-pair-preventive-screen.mjs';
import {stimulusKey} from '../src/certification/identity.js';
import {activateReviewedR128,readActivation} from '../qa/certification/r128-admission.mjs';
import {prepareProportions} from '../qa/certification/proportions-r183-admission.mjs';
import {createHash} from 'node:crypto';
const contract=JSON.parse(readFileSync(new URL('../qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json',import.meta.url)));
test('Operaciones: 24 exclusivos candidatos, cuota exacta y B por estímulo visible',()=>{
 const scope=contract.areas.find(a=>a.id==='matematicas').subtopics.find(s=>s.subtopic==='Operaciones');
 const others=[...BANK,...candidateBank(),...activateReviewedR128(readActivation()).map(r=>r.live),...prepareProportions().records.map(r=>r.live)];
 const ids=new Set(others.map(q=>q.id)),stimuli=new Set(others.map(stimulusKey)),seen=new Set();
 assert.equal(cohort.length,scope.total);
 for(const level of contract.levels){
  const rows=cohort.filter(q=>q.level===level);assert.equal(rows.length,scope.per_level);
  for(const objective of ['OP-01','OP-02','OP-03','OP-04'])assert.equal(rows.filter(q=>q.objective===objective).length,2);
  const witness=scope.reference_forms.flatMap((n,i)=>Array(n).fill(i+1));assert.equal(witness.length,rows.length);
 }
 for(const q of cohort){
  assert.equal(q.bankRole,'simulacro');assert.equal(q.candidateOnly,true);assert.equal(q.reviewStatus,'REVIEW');
  assert.ok(!ids.has(q.id));ids.add(q.id);
  const k=stimulusKey(q);assert.ok(!stimuli.has(k)&&!seen.has(k),q.id+' stimulus collision');seen.add(k);
  const options=q.options.map(canonicalExamAnswer);assert.equal(new Set(options).size,4,q.id);
  const result=solveExamOperation(q.prompt);assert.equal(options[q.correct],result,q.id);
  assert.ok(q.optionExplanations[q.correct]===q.explanation&&Object.values(q.optionExplanations).length===4);
  assert.ok(Object.values(q.optionExplanations).every(s=>typeof s==='string'&&s.length>=15));
  console.log('ADM_OPERACIONES_EXAM_ID '+JSON.stringify({id:q.id,hash:createHash('sha256').update(JSON.stringify(q)).digest('hex'),objective:q.objective,level:q.level,oracle:'VERIFIED',answer:result,semantic_status:'REVIEW',new_pass:0}));
 }
 console.log('ADM_OPERACIONES_EXAM '+JSON.stringify({candidates:24,oracle_verified:24,local_exact:0,semantic_pass:0,active:0,by_level:[8,8,8]}));
});
test('oracle rejects altered keys, undefined roots and unsupported prompts',()=>{
 const q=cohort[0];assert.notEqual(canonicalExamAnswer(q.options[(q.correct+1)%4]),solveExamOperation(q.prompt));assert.throws(()=>solveExamOperation('Calcula √(−9).'));assert.throws(()=>solveExamOperation('Calcula 5 ÷ 0.'));assert.throws(()=>solveExamOperation('incompleto'));
});
