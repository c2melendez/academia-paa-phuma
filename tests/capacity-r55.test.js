import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK,validateBank} from '../data/questionBank.js';
import {capacityR55Candidates as candidates} from '../data/capacityR55Candidates.js';
import {operationsR3Candidates} from '../data/operationsR3Candidates.js';
import {AREAS,LEVELS} from '../src/catalog.js';
import {stimulusKey,eligibility} from '../src/certification/identity.js';
import {candidateIsolationErrors} from '../src/certification/candidateIsolation.js';
import {assembleFreshExam,ExamCapacityError} from '../src/certification/freshExam.js';

test('R55: 24 isolated candidates, distinct exact stimuli, four options and mapped scope',()=>{
 assert.equal(candidates.length,24);
 assert.deepEqual(validateBank(),[]);
 assert.deepEqual(candidateIsolationErrors(BANK,[...operationsR3Candidates,...candidates]),[]);
 const keys=new Set([...BANK,...operationsR3Candidates].map(stimulusKey)),ids=new Set([...BANK,...operationsR3Candidates].map(q=>q.id));
 const counts={};
 for(const q of candidates){
  assert.equal(q.candidateOnly,true);assert.equal(q.reviewStatus,'REVIEW');
  assert.ok(!keys.has(stimulusKey(q))&&!ids.has(q.id),q.id);keys.add(stimulusKey(q));ids.add(q.id);
  assert.ok(AREAS.find(a=>a.id===q.area)?.topics[q.topic]?.includes(q.subtopic),q.id);
  assert.ok(LEVELS.some(l=>l.id===q.level));
  assert.equal(new Set(q.options).size,4);
  assert.ok(q.correct>=0&&q.correct<4);
  assert.equal(q.optionExplanations[q.correct],q.explanation);
  for(let i=0;i<4;i++)if(i!==q.correct)assert.ok(q.optionExplanations[i].endsWith(' '+q.explanation));
  const k=q.area+'/'+q.level;counts[k]=(counts[k]||0)+1;
 }
 assert.deepEqual(counts,{'naturales/basico':8,'blandas/intermedio':8,'blandas/avanzado':8});
});
test('R55: candidate-only counterfactual on same first form; report remaining deficit',()=>{
 let seed=711;
 const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const augmented=[...BANK,...candidates],report=[];
 for(const {id:level} of LEVELS){
  const first=assembleFreshExam(BANK,AREAS,level,[],rng).questions;
  const history=first.map(q=>q.id);
  const before=eligibility(BANK,history).eligible,after=eligibility(augmented,history).eligible;
  const area=level==='basico'?'naturales':'blandas';
  const available=rows=>rows.filter(q=>q.level===level&&q.area===area&&!q.reusedBasic).length;
  assert.equal(available(after)-available(before),8);
  const state=seed;
  function attempt(bank){
   seed=state;
   try{
    const q=assembleFreshExam(bank,AREAS,level,history,rng).questions;
    assert.equal(q.length,120);
    assert.equal(new Set([...first,...q].map(stimulusKey)).size,240);
    for(const a of AREAS)assert.equal(q.filter(x=>x.area===a.id).length,a.count);
    return {forms:2,candidate_used:q.filter(x=>x.candidateOnly).length};
   }catch(e){if(!(e instanceof ExamCapacityError))throw e;return {forms:1,block:e.area,reason:e.reason};}
  }
  const active=attempt(BANK),candidate=attempt(augmented);
  report.push({level,area,before:available(before),after:available(after),raw_deficit_after:Math.max(0,20-available(after)),active,candidate});
 }
 console.log('R55_CAPACITY_COUNTERFACTUAL '+JSON.stringify({authority:'CANDIDATE_ONLY_NO_PASS_NO_ACTIVATION',report}));
});
