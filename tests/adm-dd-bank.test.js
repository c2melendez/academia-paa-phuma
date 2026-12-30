import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preflightDD,inspectDD,levels} from '../qa/certification/dd-bank.mjs';

test('DD · enumeración de los 174 conjuntos y rechazo de cada distractor',()=>{
 const rows=preflightDD();
 for(const level of levels){
  const group=rows.filter(r=>r.level===level);
  assert.equal(group.filter(r=>r.bankRole==='estudio').length,50);
  assert.equal(group.filter(r=>r.bankRole==='simulacro').length,8);
 }
 for(const q of rows){
  for(let j=1;j<=3;j++)assert.throws(()=>inspectDD({...q,correct:(q.correct+j)%4}));
  assert.throws(()=>inspectDD({...q,options:q.options.map(()=>q.options[q.correct])}));
 }
});
