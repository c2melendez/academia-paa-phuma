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

test('AV-G-01 · la permutación de dos grupos no cambia la muestra',()=>{
 const key=([a,x,b,y])=>[a+':'+x,b+':'+y].sort().join('|');
 const prior=[[3,33,4,40],[5,37,8,50],[3,48,5,56],[5,55,6,66],[4,41,5,50],[2,49,5,56],[3,29,4,36],[5,33,8,46],[3,44,5,52]];
 const held=new Set(prior.map(key));
 assert(held.has(key([4,40,3,33])));
 const rows=preflightAV().filter(q=>q.level==='avanzado');
 for(const q of rows){
  const h=key(q.prompt.match(/\d+/g).map(Number));
  assert(!held.has(h),q.id);held.add(h);
 }
});
