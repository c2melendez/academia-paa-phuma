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

test('all 168 visible answer identities survive every cyclic option permutation',()=>{
 for(let shift=1;shift<4;shift++){
  const rotated=all.map(q=>({...q,options:q.options.slice(shift).concat(q.options.slice(0,shift)),correct:(q.correct-shift+4)%4}));
  const observed=verifyCellProposedWitness(rotated);
  assert.equal(observed.length,168);
  assert.ok(observed.every((w,i)=>rotated[i].options[rotated[i].correct]===w.expected_answer&&w.semantic_status==='REVIEW'));
 }
});
test('duplicate alternative and substitution of a visible case fail closed',()=>{
 for(const i of [49,99,149,155,161,167]){
  assert.throws(()=>verifyCellProposedWitness(mutate(i,q=>({options:q.options.map((o,j)=>j===(q.correct+1)%4?q.options[q.correct]:o)}))),/visible options differ/);
  assert.throws(()=>verifyCellProposedWitness(mutate(i,q=>({prompt:all[(i+1)%all.length].prompt}))),/visible stimulus differs/);
 }
});

test('advanced Cell causal control excludes treatment-induced cell death, not merely unequal baseline viability',()=>{
 const index=all.findIndex(q=>q.id==='adm-simulacro-celula-avanzado-001');
 assert.ok(index>=0);
 const q=all[index],w=verifyCellProposedWitness(all)[index];
 assert.equal(w.expected_answer,'Comprobar integridad y viabilidad comparables antes y durante la medición posterior al tratamiento');
 assert.match(q.explanation,/viabilidad inicial por sí sola no descarta/);
 assert.throws(()=>verifyCellProposedWitness(mutate(index,q=>({options:q.options.map((s,i)=>i===q.correct?'Comprobar integridad y viabilidad inicial comparables de las células en ambos cultivos':s)}))),/visible options differ/);
});
