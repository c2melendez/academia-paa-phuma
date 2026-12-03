import test from 'node:test';
import assert from 'node:assert/strict';
import {operationsStudyCoverageCandidates as candidates} from '../qa/certification/operations-study-coverage-candidates.mjs';
import {BANK} from '../data/questionBank.js';
import {activateReviewedR128,readActivation} from '../qa/certification/r128-admission.mjs';
import {prepareExclusivePublication} from '../qa/certification/exclusive-operations-admission.mjs';
import {reconcileOperationsStudyRole} from '../qa/certification/operations-study-role.mjs';
import {verifyStudyCoverageCandidate} from '../qa/certification/operations-study-coverage-oracle.mjs';
import {stimulusKey,auditIdentities} from '../src/certification/identity.js';
import {assembleFreshStudy,measureFiveSessions} from '../src/certification/freshExam.js';
const levels=['basico','intermedio','avanzado'],objectives=['OP-01','OP-02','OP-03','OP-04'];
const native=activateReviewedR128(readActivation()).map(r=>r.live);
const actual=[...BANK,...native];
const sim=prepareExclusivePublication().bank;
test('C09 isolates historical coverage deficit; 45 candidates supplement 105 exact admitted items',()=>{
 const old=reconcileOperationsStudyRole(actual);
 assert.equal(old.semantic_pass,150);
 assert.equal(native.length,150);
 assert.ok(native.every(q=>q.objective==='OP-01'));
 const retained=native.filter(q=>Number(q.id.split('-').at(-1))<7);
 const held=native.filter(q=>!retained.includes(q));
 assert.equal(retained.length,105);assert.equal(held.length,45);
 assert.equal(candidates.length,45);
 const audit=auditIdentities([...actual,...sim,...candidates]);
 const candidateIds=new Set(candidates.map(q=>q.id));
 assert.ok(audit.duplicateIds.every(g=>g.ids.every(id=>!candidateIds.has(id))));
 assert.ok(audit.stimulusCollisions.every(g=>g.ids.every(id=>!candidateIds.has(id))));
 const prior=new Set([...actual,...sim].map(stimulusKey));
 assert.ok(candidates.every(q=>!prior.has(stimulusKey(q))));
 assert.equal(new Set(candidates.map(stimulusKey)).size,45);
 const projected=[...retained,...candidates],coverage=[];
 for(const level of levels){
  const scope={area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level};
  const pool=projected.filter(q=>q.level===level);
  const byObjective=Object.fromEntries(objectives.map(o=>[o,pool.filter(q=>q.objective===o).length]));
  assert.deepEqual(byObjective,{'OP-01':35,'OP-02':5,'OP-03':5,'OP-04':5});
  assert.equal(new Set(pool.map(stimulusKey)).size,50);
  const m=measureFiveSessions(pool,(b,h)=>assembleFreshStudy(b,scope,h,()=>0.5));
  assert.equal(m.complete,true);assert.equal(m.distinct,50);
  coverage.push({level,byObjective,distinct:m.distinct,forms:m.forms.length});
 }
 console.log('ADM_STUDY_C09_CANDIDATE '+JSON.stringify({authority:'CANDIDATE_COVERAGE_NO_PASS',historical:150,retained:105,proposed_replacements:45,coverage,new_pass:0,c09:'OPEN'}));
});
test('C09 independent visible oracle verifies every key and three error paths; mutants rejected',()=>{
 const results=candidates.map(verifyStudyCoverageCandidate);
 assert.equal(results.length,45);assert.equal(results.reduce((n,r)=>n+r.correct_and_errors,0),180);
 assert.ok(results.every(r=>r.semantic_status==='REVIEW'&&r.new_pass===0));
 for(const q of candidates){
  assert.throws(()=>verifyStudyCoverageCandidate({...q,correct:(q.correct+1)%4}),/independent option mismatch/);
  const options=[...q.options];options[(q.correct+1)%4]='0/0';
  assert.throws(()=>verifyStudyCoverageCandidate({...q,options}),/independent option mismatch/);
  assert.throws(()=>verifyStudyCoverageCandidate({...q,objective:'OP-01'}),/scope or bridge mismatch/);
 }
 console.log('ADM_STUDY_C09_ORACLE '+JSON.stringify({ids:45,decisions:180,mutants_rejected:135,new_pass:0}));
});
