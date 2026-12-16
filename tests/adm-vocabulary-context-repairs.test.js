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
  assert.equal(after.spread,0,id);
  assert.deepEqual(q.options.map(s=>s.trim().length),Array(4).fill(original.options[original.correct].length));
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

// Contraste editorial independiente del índice de respuesta y de designs.
// No concede B ni sustituye la revisión pedagógica.
test('Vocabulario: alcance del pasaje y ausencia de extremos exclusivos por palabras',()=>{
 const readings=new Map([
  ['espanol-intermedio-14',['contrariaban sus preferencias','Basado en criterios verificables']],
  ['espanol-intermedio-15',['presupuesto para mantenerla','Que puede llevarse a cabo']],
  ['espanol-avanzado-12',['pese a ellas','Significa improductiva']],
  ['espanol-avanzado-13',['aún no concluyente','ofrece una pista']],
  ['espanol-avanzado-14',['decidir cuáles variables medir','controlable por evidencias']],
  ['espanol-avanzado-15',['no hay presupuesto','desde el punto de vista técnico']]
 ]);
 for(const {id,candidate:q} of projectVocabulary()){
  const [cue,sense]=readings.get(id);
  assert.ok(q.prompt.includes(cue),id);
  const matches=q.options.filter(s=>s.includes(sense));
  assert.equal(matches.length,1,id);
  assert.equal(matches[0],q.options[q.correct],id);
  const counts=q.options.map(s=>s.trim().split(/\s+/u).length);
  const n=counts[q.correct];
  assert.ok(counts.filter(k=>k===n).length>1 || (Math.min(...counts)<n && n<Math.max(...counts)),id);
  readings.delete(id);
 }
 assert.equal(readings.size,0);
});
