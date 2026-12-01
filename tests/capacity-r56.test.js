import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK,validateBank} from '../data/questionBank.js';
import {operationsR3Candidates} from '../data/operationsR3Candidates.js';
import {capacityR55Candidates as r55} from '../data/capacityR55Candidates.js';
import {capacityR56Candidates as r56} from '../data/capacityR56Candidates.js';
import {AREAS,LEVELS} from '../src/catalog.js';
import {stimulusKey,eligibility} from '../src/certification/identity.js';
import {candidateIsolationErrors} from '../src/certification/candidateIsolation.js';
import {assembleFreshExam,ExamCapacityError} from '../src/certification/freshExam.js';
test('R56: original isolated candidates and reading groups',()=>{
 assert.equal(r56.length,28);assert.deepEqual(validateBank(),[]);
 assert.deepEqual(candidateIsolationErrors(BANK,[...operationsR3Candidates,...r55,...r56]),[]);
 const ids=new Set([...BANK,...operationsR3Candidates,...r55].map(q=>q.id)),keys=new Set([...BANK,...operationsR3Candidates,...r55].map(stimulusKey));
 const counts={},passages=new Map();
 for(const q of r56){
  assert.ok(!ids.has(q.id)&&!keys.has(stimulusKey(q)),q.id);ids.add(q.id);keys.add(stimulusKey(q));
  assert.equal(q.candidateOnly,true);assert.equal(q.reviewStatus,'REVIEW');
  assert.ok(AREAS.find(a=>a.id===q.area)?.topics[q.topic]?.includes(q.subtopic),q.id);
  assert.equal(new Set(q.options).size,4);assert.ok(q.correct>=0&&q.correct<4);
  assert.equal(q.optionExplanations[q.correct],q.explanation);
  for(let i=0;i<4;i++)if(i!==q.correct)assert.ok(q.optionExplanations[i].endsWith(' '+q.explanation));
  const k=q.area+'/'+q.level;counts[k]=(counts[k]||0)+1;
  if(q.passage)passages.set(q.passage,(passages.get(q.passage)||0)+1);
 }
 assert.deepEqual(counts,{'blandas/intermedio':8,'blandas/avanzado':6,'sociales/basico':8,'espanol/avanzado':6});
 assert.deepEqual([...passages.values()],[3,3]);
});
test('R56: matched histories, all 15 area-level constraints, no reuse and unchanged active bank',()=>{
 const previous=[...BANK,...r55],next=[...previous,...r56];
 let seed=711;
 const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const report=[];
 for(const {id:level} of LEVELS){
  const first=assembleFreshExam(BANK,AREAS,level,[],rng).questions,history=first.map(q=>q.id),state=seed;
  const available=(bank,area)=>eligibility(bank,history).eligible.filter(q=>q.area===area&&q.level===level&&!q.reusedBasic);
  const grid=AREAS.map(a=>{
   const p=available(previous,a.id),n=available(next,a.id),unique=rows=>new Set(rows.map(stimulusKey)).size;
   const groups=new Map();for(const q of n.filter(q=>q.passage)){if(!groups.has(q.passage))groups.set(q.passage,new Set());groups.get(q.passage).add(stimulusKey(q));}
   return {area:a.id,quota:a.count,r55:unique(p),r56:unique(n),remaining:Math.max(0,a.count-unique(n)),visual:n.filter(q=>q.visual).length,reasoning:n.filter(q=>q.reasoningDepth).length,readingGroups:[...groups.values()].filter(g=>g.size>=3).length};
  });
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
  const r55result=attempt(previous),nextSeed=seed,r56result=attempt(next);seed=nextSeed;
  for(const g of grid)assert.ok(g.r56>=g.r55);
  report.push({level,grid,r55:r55result,r56:r56result});
 }
 assert.equal(report.flatMap(r=>r.grid).length,15);
 console.log('R56_CAPACITY_COUNTERFACTUAL '+JSON.stringify({authority:'CANDIDATE_ONLY_NO_PASS_NO_ACTIVATION',report}));
});
