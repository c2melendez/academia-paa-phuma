import test from 'node:test';
import assert from 'node:assert/strict';
import {digest} from '../qa/certification/incremental-index.mjs';
import {auditIdentities} from '../src/certification/identity.js';
import {assembleFreshStudy,measureFiveSessions} from '../src/certification/freshExam.js';
import {allocateExclusiveSubtopic} from '../src/certification/exclusiveSubtopic.js';
import {readFileSync} from 'node:fs';
import {projectCellRepairs,cellRepairPredecessors,cellRepairExpectedAnswers} from '../qa/certification/cell-repaired-projection.mjs';
const original=cellRepairPredecessors(),originalById=new Map(original.map(q=>[q.id,q]));
const answers=cellRepairExpectedAnswers();
test('26 real Cell successor contents preserve 142 untouched identities and isolate all candidates',()=>{
 const p=projectCellRepairs(),changed=new Map(p.changes.map(x=>[x.id,x]));
 assert.equal(p.changes.filter(q=>q.bank_role==='estudio').length,20);assert.equal(p.changes.filter(q=>q.bank_role==='simulacro').length,6);
 assert.equal(p.rows.filter(q=>!changed.has(q.id)&&digest(q)===digest(originalById.get(q.id))).length,142);
 assert.equal(new Set(p.rows.map(q=>q.id)).size,168);
 const a=auditIdentities(p.rows);assert.equal(a.distinctStimuli,168);assert.equal(a.duplicateIds.length,0);
 for(const q of p.rows){
  assert.ok(q.candidateOnly&&q.reviewStatus==='REVIEW'&&q.semantic_status==='REVIEW');
  assert.equal(new Set(q.options).size,4);assert.equal(q.optionExplanations[q.correct],q.explanation);
  assert.ok(q.options.every((_,i)=>typeof q.optionExplanations[i]==='string'&&q.optionExplanations[i].length>20));
  const answer=answers.get(q.id);
  if(answer){assert.equal(q.options[q.correct],answer);assert.equal(changed.get(q.id).content_hash,digest(q));assert.equal(changed.get(q.id).invalidated.join(''),'ABCDEFGH');}
 }
 for(const row of p.changes)console.log('ADM_CELL_REPAIR_ID '+JSON.stringify(row));
 console.log('ADM_CELL_REPAIR_SUMMARY '+JSON.stringify({study:20,simulacro:6,unchanged:142,distinct:a.distinctStimuli,new_pass:0}));
});
test('repaired candidate projection retains 5x10 Study sessions and exact reserved Cell quota; not contractual admission',()=>{
 const {rows}=projectCellRepairs(),studyBank=rows.filter(q=>q.bankRole==='estudio'),examBank=rows.filter(q=>q.bankRole==='simulacro');
 const c=JSON.parse(readFileSync(new URL('../qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json',import.meta.url)));
 const scope=c.areas.find(a=>a.id==='naturales').subtopics.find(s=>s.subtopic==='Célula');
 for(const level of ['basico','intermedio','avanzado']){
  const s={area:'naturales',topic:'Biología',subtopic:'Célula',level};
  const m=measureFiveSessions(studyBank,(b,h)=>assembleFreshStudy(b,s,h,()=>.41));
  assert.equal(m.distinct,50);assert.equal(m.complete,true);assert.ok(m.forms.every(f=>f.length===10));
  const pool=examBank.filter(q=>q.level===level);
  const preview=allocateExclusiveSubtopic(pool,{...scope,area:'naturales',level},{candidatePreview:true});
  assert.equal(preview.distinct,6);assert.equal(preview.contractual,false);
  assert.throws(()=>allocateExclusiveSubtopic(pool,{...scope,area:'naturales',level}),/Déficit/);
 }
});
test('projection refuses predecessor mutation and duplicate ID; no historical proof transfer',()=>{
 for(const patch of [q=>({prompt:q.prompt+' alterado'}),q=>({correct:(q.correct+1)%4}),q=>({optionExplanations:{...q.optionExplanations,[q.correct]:'incorrecto'}})]){
  assert.throws(()=>projectCellRepairs(original.map((q,i)=>i===44?{...q,...patch(q)}:q)),/stale predecessor/);
 }
 assert.throws(()=>projectCellRepairs([original[0],...original.slice(0,167)]));
 assert.equal(original.filter(q=>q.bankVersion===5).length,168);
});
