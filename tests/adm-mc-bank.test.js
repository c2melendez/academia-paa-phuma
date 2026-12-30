import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preflightMC,inspectMC,levels} from '../qa/certification/mc-bank.mjs';

test('MC · enumeración de los 165 problemas y rechazo de cada distractor',()=>{
 const rows=preflightMC();
 for(const level of levels){
  const group=rows.filter(r=>r.level===level);
  assert.equal(group.filter(r=>r.bankRole==='estudio').length,50);
  assert.equal(group.filter(r=>r.bankRole==='simulacro').length,5);
 }
 for(const q of rows){
  for(let j=1;j<=3;j++)assert.throws(()=>inspectMC({...q,correct:(q.correct+j)%4}));
  assert.throws(()=>inspectMC({...q,options:q.options.map(()=>q.options[q.correct])}));
 }
});
