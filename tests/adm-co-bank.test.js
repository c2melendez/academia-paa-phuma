import test from 'node:test';
import assert from 'node:assert/strict';
import {preflightCO,levels,inspectCO} from '../qa/certification/co-bank.mjs';
test('Corrección · 150 prácticas, 27 exclusivas, claves por evidencia y mutantes',()=>{
 const all=preflightCO();
 assert.equal(new Set(all.map(q=>q.id)).size,177);
 for(const level of levels){
  for(const [role,n] of [['estudio',50],['simulacro',9]]){
   const batch=all.filter(q=>q.level===level&&q.bankRole===role);
   assert.equal(batch.length,n);
   for(const q of batch){
    inspectCO({...q,correct:3-q.correct,options:[...q.options].reverse(),optionExplanations:[...q.optionExplanations].reverse()});
    assert.throws(()=>inspectCO({...q,correct:(q.correct+1)%4}));
   }
  }
 }
});
