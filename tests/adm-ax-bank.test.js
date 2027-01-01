import test from 'node:test';
import assert from 'node:assert/strict';
import {preflightAX,inspectAX,levels} from '../qa/certification/ax-bank.mjs';
test('Análisis de textos · unicidad, cuota y rechazo de cada distractor',()=>{
 const all=preflightAX();
 for(const l of levels){
  const group=all.filter(q=>q.level===l);
  assert.deepEqual(['estudio','simulacro'].map(r=>group.filter(q=>q.bankRole===r).length),[50,9]);
  assert.equal(new Set(group.map(q=>q.correct)).size,4);
  for(const q of group){
   assert.equal(q.optionExplanations[q.correct],q.explanation);
   for(let i=1;i<4;i++)assert.throws(()=>inspectAX({...q,correct:(q.correct+i)%4}));
  }
 }
});
