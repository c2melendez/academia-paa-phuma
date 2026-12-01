import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK,validateBank} from '../data/questionBank.js';
import {operationsR3Candidates} from '../data/operationsR3Candidates.js';
import {capacityR55Candidates as r55} from '../data/capacityR55Candidates.js';
import {capacityR56Candidates as r56} from '../data/capacityR56Candidates.js';
import {capacityR57Candidates as r57} from '../data/capacityR57Candidates.js';
import {AREAS,LEVELS} from '../src/catalog.js';
import {stimulusKey,eligibility} from '../src/certification/identity.js';
import {candidateIsolationErrors} from '../src/certification/candidateIsolation.js';
import {assembleFreshExam,ExamCapacityError} from '../src/certification/freshExam.js';

test('R57: 20 original isolated basic candidates across eight catalogue objectives',()=>{
 assert.equal(r57.length,20);assert.deepEqual(validateBank(),[]);
 const prior=[...BANK,...operationsR3Candidates,...r55,...r56],ids=new Set(prior.map(q=>q.id)),keys=new Set(prior.map(stimulusKey)),topics=new Set();
 assert.deepEqual(candidateIsolationErrors(BANK,[...operationsR3Candidates,...r55,...r56,...r57]),[]);
 for(const q of r57){
  assert.equal(q.area,'blandas');assert.equal(q.level,'basico');
  assert.equal(q.candidateOnly,true);assert.equal(q.reviewStatus,'REVIEW');
  assert.ok(AREAS.find(a=>a.id===q.area)?.topics[q.topic]?.includes(q.subtopic),q.id);
  assert.ok(!ids.has(q.id)&&!keys.has(stimulusKey(q)),q.id);
  ids.add(q.id);keys.add(stimulusKey(q));topics.add(q.subtopic);
  assert.equal(new Set(q.options).size,4);assert.ok(q.correct>=0&&q.correct<4);
  assert.equal(q.optionExplanations[q.correct],q.explanation);
  for(let i=0;i<4;i++)if(i!==q.correct)assert.ok(q.optionExplanations[i].endsWith(' '+q.explanation));
 }
 assert.equal(topics.size,8);
 assert.ok(candidateIsolationErrors([...BANK,r57[0]],r57).length>0);
});

test('R57: same first forms and seeds, all 15 strata, candidate-only second forms',()=>{
 const previous=[...BANK,...r55,...r56],next=[...previous,...r57];
 let seed=711;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const report=[];
 for(const {id:level} of LEVELS){
  const first=assembleFreshExam(BANK,AREAS,level,[],rng).questions,history=first.map(q=>q.id),state=seed;
  const available=(bank,area)=>new Set(eligibility(bank,history).eligible.filter(q=>q.area===area&&q.level===level&&!q.reusedBasic).map(stimulusKey)).size;
  const grid=AREAS.map(a=>({area:a.id,quota:a.count,r56:available(previous,a.id),r57:available(next,a.id),remaining:Math.max(0,a.count-available(next,a.id))}));
  function attempt(bank){
   seed=state;
   try{
    const q=assembleFreshExam(bank,AREAS,level,history,rng).questions;
    assert.equal(q.length,120);assert.equal(new Set([...first,...q].map(x=>x.id)).size,240);assert.equal(new Set([...first,...q].map(stimulusKey)).size,240);
    for(const a of AREAS)assert.equal(q.filter(x=>x.area===a.id).length,a.count);
    assert.ok(q.every(x=>!x.reusedBasic));
    const families=q.filter(x=>x.area==='matematicas'&&x.familyId).map(x=>x.familyId);
    assert.equal(families.length,new Set(families).size);
    return {forms:2,candidates:q.filter(x=>x.candidateOnly).length};
   }catch(e){if(!(e instanceof ExamCapacityError))throw e;return {forms:1,block:e.area,reason:e.reason};}
  }
  // Preserve the R56 replay's seed trajectory: next level starts after R55 attempt.
  const old=attempt(previous),r57result=attempt(next);
  const r55result=attempt([...BANK,...r55]);
  assert.ok(grid.every(g=>g.r57>=g.r56));
  if(level==='basico'){const g=grid.find(x=>x.area==='blandas');assert.equal(g.r57-g.r56,20);assert.equal(g.remaining,0);}
  report.push({level,grid,r56:old,r57:r57result});
 }
 assert.equal(report.flatMap(r=>r.grid).length,15);
 console.log('R57_CAPACITY_COUNTERFACTUAL '+JSON.stringify({authority:'CANDIDATE_ONLY_NO_PASS_NO_ACTIVATION',report}));
 assert.ok(report.every(r=>r.r57.forms===2),'R57 candidate second form missing');
});
