import test from 'node:test';
import assert from 'node:assert/strict';
import {preflightBM,levels,inspectBM} from '../qa/certification/bm-bank.mjs';
test('Biomoléculas · 150 prácticas, 18 exclusivas, claves por evidencia y mutantes',()=>{
 const all=preflightBM();
 assert.equal(new Set(all.map(q=>q.id)).size,168);
 for(const level of levels){
  for(const [role,n] of [['estudio',50],['simulacro',6]]){
   const batch=all.filter(q=>q.level===level&&q.bankRole===role);
   assert.equal(batch.length,n);
   for(const q of batch){
    if(level==='basico')assert.throws(()=>inspectBM({...q,prompt:q.prompt.replace(/mayor|menor/,m=>m==='mayor'?'menor':'mayor')}));
    inspectBM({...q,correct:3-q.correct,options:[...q.options].reverse(),optionExplanations:[...q.optionExplanations].reverse()});
    assert.throws(()=>inspectBM({...q,correct:(q.correct+1)%4}));
   }
  }
 }
});
