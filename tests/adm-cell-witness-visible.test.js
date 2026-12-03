import test from 'node:test';
import assert from 'node:assert/strict';
import {cellStudyCandidates,cellExamCandidates} from '../data/cellCandidates.js';
import {verifyCellProposedWitness} from '../qa/certification/cell-proposed-witness.mjs';
const all=[...cellStudyCandidates,...cellExamCandidates];
function mutate(index,change){return all.map((q,i)=>i===index?{...q,...change(q)}:q);}
test('all 168 witnesses bind stimulus, scope, and visible alternatives while remaining REVIEW',()=>{
 const rows=verifyCellProposedWitness(all);
 assert.equal(rows.length,168);
 assert.ok(rows.every(r=>r.status==='PROPOSED_WITNESS_AGREES'&&r.semantic_status==='REVIEW'));
});
for(const [name,change,pattern] of [
 ['stimulus',q=>({prompt:q.prompt+' No se sabe si la observación ocurrió.'}),/visible stimulus differs/],
 ['distractor',q=>({options:q.options.map((o,i)=>i===(q.correct+1)%4?'Alternativa alterada':o)}),/visible options differ/],
 ['objective',q=>({objective:q.objective==='CE-01'?'CE-02':'CE-01'}),/objective differs/],
 ['destination',q=>({bankRole:q.bankRole==='estudio'?'simulacro':'estudio'}),/bank role differs/],
 ['level',q=>({level:q.level==='basico'?'avanzado':'basico'}),/level differs/],
 ['subtopic',()=>({subtopic:'Genética'}),/subtopic differs/]
]){
 test('reject altered '+name+' independently in Study and Simulacro',()=>{
  for(const index of [0,150])assert.throws(()=>verifyCellProposedWitness(mutate(index,change)),pattern);
 });
}
test('a legitimate permutation preserves answer identity, a wrong key does not',()=>{
 const reordered=mutate(150,q=>({options:[...q.options].reverse(),correct:3-q.correct}));
 assert.equal(verifyCellProposedWitness(reordered).length,168);
 assert.throws(()=>verifyCellProposedWitness(mutate(150,q=>({correct:(q.correct+1)%4}))),/proposed key differs/);
});
