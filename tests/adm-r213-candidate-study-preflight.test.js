import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {percentagesR207Candidates} from '../data/percentagesR207Candidates.js';
import {fractionsR208Candidates} from '../data/fractionsR208Candidates.js';
import {proportionsR169Candidates} from '../data/proportionsR169Candidates.js';
import {operationsR128Candidates} from '../data/operationsR128Candidates.js';
import {stimulusKey} from '../src/certification/identity.js';
import {assembleFreshStudy,measureFiveSessions} from '../src/certification/freshExam.js';
import {checkPercentage} from '../qa/certification/percentages-r207-oracle.mjs';
import {checkFraction} from '../qa/certification/fractions-r208-oracle.mjs';
const levels=['basico','intermedio','avanzado'];
const cohorts=[['Porcentajes',percentagesR207Candidates,checkPercentage],['Fracciones',fractionsR208Candidates,checkFraction]];
function preflight(cohortPairs=cohorts){
 const prior=[...BANK,...operationsR128Candidates,...proportionsR169Candidates];
 const ids=new Set(prior.map(q=>q.id)),keys=new Set(prior.map(stimulusKey));
 const receipts=[];
 for(const [subtopic,cohort,oracle] of cohortPairs){
  assert.equal(cohort.length,150);
  for(const q of cohort){
   assert.ok(q.candidateOnly===true&&q.reviewStatus==='REVIEW'&&q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic===subtopic);
   assert.ok(!ids.has(q.id)&&!keys.has(stimulusKey(q)),'duplicate candidate '+q.id);
   ids.add(q.id);keys.add(stimulusKey(q));assert.equal(oracle(q).option_index,q.correct);
  }
  for(const level of levels){
   const pool=cohort.filter(q=>q.level===level),scope={area:'matematicas',topic:'Aritmética',subtopic,level};
   assert.equal(pool.length,50);
   const byId=new Map(pool.map(q=>[q.id,q]));let seed=213;
   const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const result=measureFiveSessions(pool,(b,h)=>assembleFreshStudy(b,scope,h,rng));
   assert.equal(result.complete,true);assert.equal(result.distinct,50);
   assert.equal(new Set(result.forms.flat()).size,50);
   for(const form of result.forms){
    assert.equal(form.length,10);
    const distribution=new Map();for(const id of form){const q=byId.get(id);assert.ok(q);distribution.set(q.familyId,(distribution.get(q.familyId)||0)+1);}
    assert.equal(distribution.size,5);assert.ok([...distribution.values()].every(n=>n===2));
   }
   receipts.push({subtopic,level,distinct:result.distinct,forms:result.forms,authority:'CANDIDATE_CAPACITY_ONLY',semantic_pass:0});
  }
 }
 return receipts;
}
test('ADM R213: six candidate strata, thirty native Study selections, 300 independently checked unique items',()=>{
 const r=preflight();assert.equal(r.length,6);assert.equal(r.flatMap(x=>x.forms).length,30);
 console.log('ADM_R213_CANDIDATE_CAPACITY '+JSON.stringify({strata:r,semantic_pass:0,activated:0}));
});
test('ADM R213: duplicate across cohorts and missing item fail closed',()=>{
 const duplicate=[...fractionsR208Candidates];duplicate[0]={...duplicate[0],prompt:percentagesR207Candidates[0].prompt};
 assert.throws(()=>preflight([cohorts[0],['Fracciones',duplicate,checkFraction]]),/duplicate candidate/);
 assert.throws(()=>preflight([['Porcentajes',percentagesR207Candidates.slice(1),checkPercentage]]));
});
