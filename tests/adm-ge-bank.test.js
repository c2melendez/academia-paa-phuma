import test from 'node:test';
import assert from 'node:assert/strict';
import {preflightGE,inspectGE,levels} from '../qa/certification/ge-bank.mjs';
import {allocateExclusiveSubtopic} from '../src/certification/exclusiveSubtopic.js';
test('GE · 150 prácticas, 18 reservas sin admisión implícita',()=>{
 const all=preflightGE();
 assert.equal(new Set(all.map(q=>q.id)).size,168);
 for(const q of all){
  assert.throws(()=>inspectGE({...q,correct:(q.correct+1)%4}));
  assert.throws(()=>inspectGE({...q,prompt:'sin contexto'}));
 }
 for(const level of levels){
  const scope={area:'naturales',topic:'Biología',subtopic:'Genética',level,per_level:6,reference_forms:[1,2,1,1,1]};
  const pool=all.filter(q=>q.level===level&&q.bankRole==='simulacro');
  assert.equal(pool.length,6);
  assert.equal(all.filter(q=>q.level===level&&q.bankRole==='estudio').length,50);
  assert.deepEqual(allocateExclusiveSubtopic(pool,scope,{candidatePreview:true}).forms.map(f=>f.length),scope.reference_forms);
  assert.throws(()=>allocateExclusiveSubtopic(pool,scope),/Déficit/);
 }
});
