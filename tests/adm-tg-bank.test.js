import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preflightTG,inspectTG,levels} from '../qa/certification/tg-bank.mjs';

test('TG · enumeración de los 171 conjuntos y rechazo de cada distractor',()=>{
 const rows=preflightTG();
 for(const level of levels){
  const group=rows.filter(r=>r.level===level);
  assert.equal(group.filter(r=>r.bankRole==='estudio').length,50);
  assert.equal(group.filter(r=>r.bankRole==='simulacro').length,7);
 }
 for(const q of rows){
  for(let j=1;j<=3;j++)assert.throws(()=>inspectTG({...q,correct:(q.correct+j)%4}));
  assert.throws(()=>inspectTG({...q,options:q.options.map(()=>q.options[q.correct])}));
 }
});
