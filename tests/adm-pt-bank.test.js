import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preflightPT,inspectPT,levels} from '../qa/certification/pt-bank.mjs';

test('PT · enumeración de los 165 problemas y rechazo de cada distractor',()=>{
 const rows=preflightPT();
 for(const level of levels){
  const group=rows.filter(r=>r.level===level);
  assert.equal(group.filter(r=>r.bankRole==='estudio').length,50);
  assert.equal(group.filter(r=>r.bankRole==='simulacro').length,5);
 }
 for(const q of rows){
  for(let j=1;j<=3;j++)assert.throws(()=>inspectPT({...q,correct:(q.correct+j)%4}));
  assert.throws(()=>inspectPT({...q,options:q.options.map(()=>q.options[q.correct])}));
 }
});
