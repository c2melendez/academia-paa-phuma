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

test('MC · variar la posición numérica, no solo la letra',()=>{
 const all=preflightMC();
 for(const level of levels)for(const bankRole of ['estudio','simulacro']){
  const ranks=all.filter(q=>q.level===level&&q.bankRole===bankRole).map(q=>
   q.options.map(Number).sort((a,b)=>a-b).indexOf(Number(inspectMC(q))));
  assert.ok(new Set(ranks).size>=2,level+' '+bankRole);
 }
});
