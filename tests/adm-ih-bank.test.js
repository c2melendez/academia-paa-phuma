import test from 'node:test';
import assert from 'node:assert/strict';
import {preflightIH,levels,inspectIH} from '../qa/certification/ih-bank.mjs';
test('Independencia · 150 prácticas, 12 exclusivas, claves por evidencia y mutantes',()=>{
 const all=preflightIH();
 assert.equal(new Set(all.map(q=>q.id)).size,162);
 for(const level of levels){
  for(const [role,n] of [['estudio',50],['simulacro',4]]){
   const batch=all.filter(q=>q.level===level&&q.bankRole===role);
   assert.equal(batch.length,n);
   for(const q of batch){
    inspectIH({...q,correct:3-q.correct,options:[...q.options].reverse(),optionExplanations:[...q.optionExplanations].reverse()});
    assert.throws(()=>inspectIH({...q,correct:(q.correct+1)%4}));
   }
  }
 }
});
