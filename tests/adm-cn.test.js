import test from 'node:test';
import assert from 'node:assert/strict';
import {preflightCN,inspectCN,levels} from '../qa/certification/cn-bank.mjs';
test('Conectores · 50+6 por nivel y rechazo de las 504 claves falsas',()=>{
 const all=preflightCN();
 for(const level of levels){
  const rows=all.filter(q=>q.level===level);
  assert.equal(rows.filter(q=>q.bankRole==='estudio').length,50);
  assert.equal(rows.filter(q=>q.bankRole==='simulacro').length,6);
 }
 for(const q of all){
  assert.equal(inspectCN(q),q.options[q.correct]);
  for(let i=0;i<4;i++)if(i!==q.correct)assert.throws(()=>inspectCN({...q,correct:i}));
  const options=q.options.slice();options[q.correct]='El texto omite ambos hechos.';
  assert.throws(()=>inspectCN({...q,options}));
 }
});
