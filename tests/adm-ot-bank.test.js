import test from 'node:test';
import assert from 'node:assert/strict';
import {preflightOT,inspectOT,levels} from '../qa/certification/ot-bank.mjs';
test('Organización textual · unicidad, cuota y rechazo de cada distractor',()=>{
 const all=preflightOT();
 for(const l of levels){
  const group=all.filter(q=>q.level===l);
  assert.deepEqual(['estudio','simulacro'].map(r=>group.filter(q=>q.bankRole===r).length),[50,9]);
  assert.equal(new Set(group.map(q=>q.correct)).size,4);
  for(const q of group){
   assert.equal(q.optionExplanations[q.correct],q.explanation);
   for(let i=1;i<4;i++)assert.throws(()=>inspectOT({...q,correct:(q.correct+i)%4}));
  }
 }
});
