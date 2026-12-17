import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {digest} from '../qa/certification/incremental-index.mjs';
import {stimulusKey} from '../src/certification/identity.js';
import {projectMainIdeas,verifyMainIdea} from '../qa/certification/main-idea-repairs.mjs';

// Testigos desde el texto, independientes de la posición del proveedor.
// No adjudican B. El primer caso conserva la diferencia entre fin y resultado.
const witnesses=[
 ['para recuperar un parque',/sembraron árboles para recuperar/],
 ['reducir los desechos de plástico',/iniciativa para reducir residuos/],
 ['para abrir una pequeña biblioteca comunal',/colaboraron para crear/],
 ['favorece la atención',/descanso adecuado puede beneficiar/],
 ['la biblioteca abrió cinco tardes',/amplió la disponibilidad/],
 ['registraron la altura de los tallos',/experimento escolar/],
 ['talleres de música',/actividades culturales/],
 ['permanecían sujetos a investigación',/Contrastar fuentes/]
];

test('Idea principal · recuperar ocho identidades sin activar ni invertir la pista de longitud',()=>{
 const prior=digest(BANK),rows=projectMainIdeas();
 assert.equal(rows.length,8);
 assert.equal(new Set(rows.map(x=>x.id)).size,8);
 assert.equal(new Set(rows.map(x=>stimulusKey(x.candidate))).size,8);
 for(const {id,candidate:q,before,after,candidate_digest,private_hash} of rows){
  const source=BANK.find(x=>x.id===id);
  assert.equal(source.level,q.level);
  assert.equal(source.passage,q.passage);
  assert.notEqual(candidate_digest,private_hash);
  const found=witnesses.filter(([anchor])=>(q.passage||q.prompt).includes(anchor));
  assert.equal(found.length,1,id);
  const [[,pattern]]=found;
  const answers=q.options.filter(x=>pattern.test(x));
  assert.equal(answers.length,1,id);
  assert.equal(answers[0],q.options[q.correct],id);
  assert.equal(before.longest,true,id);
  assert.deepEqual(after,{longest:false,shortest:false},id);
  const words=q.options.map(s=>s.trim().split(/\s+/u).length);
  for(const extreme of [Math.min(...words),Math.max(...words)]){
   assert.ok(words[q.correct]!==extreme||words.filter(n=>n===extreme).length>1,id);
  }
  assert.equal(new Set(Object.values(q.optionExplanations)).size,4);
  assert.throws(()=>verifyMainIdea({...q,candidateOnly:false}),/scope drift/);
  assert.throws(()=>verifyMainIdea({...q,correct:(q.correct+1)%4}),/distractor drift/);
  assert.throws(()=>verifyMainIdea({...q,options:Array(4).fill(answers[0])}),/duplicate option/);
  assert.throws(()=>verifyMainIdea({...q,optionExplanations:Array(4).fill(q.explanation)}),/feedback drift/);
  assert.throws(()=>projectMainIdeas(BANK.map(x=>x.id===id?q:x)),/predecessor drift/);
 }
 assert.equal(digest(BANK),prior);
});
