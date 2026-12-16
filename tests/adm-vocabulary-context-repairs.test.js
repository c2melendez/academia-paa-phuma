import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BANK} from '../data/questionBank.js';
import {digest} from '../qa/certification/incremental-index.mjs';
import {projectVocabulary,verifyVocabulary} from '../qa/certification/vocabulary-context-repairs.mjs';
import {stimulusKey} from '../src/certification/identity.js';

test('Vocabulario: seis reparaciones privadas sin transferir estado o cambiar el banco',()=>{
 const snapshot=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-vocabulary-context-review.json',import.meta.url)));
 const prior=digest(BANK),rows=projectVocabulary();
 assert.equal(rows.length,6);
 assert.equal(new Set(rows.map(x=>x.id)).size,6);
 assert.equal(snapshot.active,false);
 assert.equal(snapshot.new_pass,0);
 assert.deepEqual(rows.map(({candidate,...r})=>r),snapshot.records);
 for(const {candidate:q,id,before,after} of rows){
  const original=BANK.find(x=>x.id===id);
  assert.equal(before.longest,true);
  assert.equal(after.longest,false);
  assert.equal(after.shortest,false);
  assert.equal(q.options[q.correct],original.options[original.correct]);
  assert.equal(q.correct,original.correct);
  assert.equal(q.reviewStatus,'REVIEW');
  assert.equal(stimulusKey(q),stimulusKey(original));
  assert.equal(BANK.filter(x=>stimulusKey(x)===stimulusKey(q)).length,1);
  assert.equal(new Set(Object.values(q.optionExplanations)).size,4);
  assert.throws(()=>verifyVocabulary({...q,correct:(q.correct+1)%4}),/key drift/);
  assert.throws(()=>verifyVocabulary({...q,prompt:''}),/context drift/);
  assert.throws(()=>verifyVocabulary({...q,options:Array(4).fill(q.options[q.correct])}),/ambiguous/);
  assert.throws(()=>verifyVocabulary({...q,optionExplanations:Array(4).fill(q.explanation)}),/feedback drift/);
  assert.throws(()=>projectVocabulary(BANK.map(x=>x.id===id?q:x)),/predecessor drift/);
 }
 assert.equal(digest(BANK),prior);
});
