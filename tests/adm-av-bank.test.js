import test from 'node:test';
import assert from 'node:assert/strict';
import {levels,assessLegacy,preflightAV,inspectAV} from '../qa/certification/av-bank.mjs';
test('Promedios · separar legado y recalcular cada plaza desde datos visibles',()=>{
 const old=assessLegacy();
 assert.equal(old.length,54);
 assert.equal(old.filter(q=>q.reason.startsWith('Media')).length,18);
 const rows=preflightAV();assert.equal(new Set(rows.map(q=>q.id)).size,162);
 for(const level of levels)for(const [role,size] of [['estudio',50],['simulacro',4]]){
  const group=rows.filter(q=>q.level===level&&q.bankRole===role);
  assert.equal(group.length,size);
  for(const q of group){
   assert.equal(inspectAV(q),q.options[q.correct]);
   assert.throws(()=>inspectAV({...q,correct:(q.correct+1)%4}),assert.AssertionError);
   assert.throws(()=>inspectAV({...q,prompt:q.prompt.replace(/\d+/,s=>String(Number(s)+1))}),assert.AssertionError);
  }
 }
});
