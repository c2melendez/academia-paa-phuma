import test from 'node:test';
import assert from 'node:assert/strict';
import {preflightCG,inspectCG,levels} from '../qa/certification/cg-bank.mjs';
test('Categorías gramaticales · unicidad, cuota y rechazo de cada distractor',()=>{
 const all=preflightCG();
 for(const l of levels){
  const group=all.filter(q=>q.level===l);
  assert.deepEqual(['estudio','simulacro'].map(r=>group.filter(q=>q.bankRole===r).length),[50,6]);
  assert.equal(new Set(group.map(q=>q.correct)).size,4);
  for(const q of group){
   assert.equal(q.optionExplanations[q.correct],q.explanation);
   for(let i=1;i<4;i++)assert.throws(()=>inspectCG({...q,correct:(q.correct+i)%4}));
  }
 }
});
