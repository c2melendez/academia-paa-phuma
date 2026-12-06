import test from 'node:test';
import assert from 'node:assert/strict';
import {percentagesR207Candidates as cohort} from '../data/percentagesR207Candidates.js';
import {BANK} from '../data/questionBank.js';
import {proportionsR169Candidates} from '../data/proportionsR169Candidates.js';
import {candidateBank} from '../scripts/phuma-pair-preventive-screen.mjs';
import {stimulusKey} from '../src/certification/identity.js';
import {checkPercentage,reconstructPercentage} from '../qa/certification/percentages-r207-oracle.mjs';
test('R207: 150 isolated original percentage candidates; independently reconstruct each visible key',()=>{
 assert.equal(cohort.length,150);
 assert.equal(new Set(cohort.map(q=>q.id)).size,150);
 const others=[...BANK,...candidateBank(),...proportionsR169Candidates];
 const ids=new Set(others.map(q=>q.id)),seen=new Set(others.map(stimulusKey));
 for(const level of ['basico','intermedio','avanzado']){
  const rows=cohort.filter(q=>q.level===level);assert.equal(rows.length,50);
  assert.equal(new Set(rows.map(q=>q.familyId)).size,5);
  for(const family of new Set(rows.map(q=>q.familyId)))assert.equal(rows.filter(q=>q.familyId===family).length,10);
 }
 const records=[];
 for(const q of cohort){
  assert.ok(q.candidateOnly&&q.reviewStatus==='REVIEW'&&!ids.has(q.id)&&!seen.has(stimulusKey(q)),q.id);
  ids.add(q.id);seen.add(stimulusKey(q));
  const b=checkPercentage(q);records.push(b);
  assert.equal(Object.keys(q.optionExplanations).length,4);
  assert.ok(Object.values(q.optionExplanations).every(x=>x.includes('Resultado: '+q.options[q.correct]+'.')));
 }
 assert.equal(records.length,150);
 console.log('ADM_R207 '+JSON.stringify({candidates:records.length,numeric_key_subchecks:records.length,semantic_pass:0,activated:0}));
});
test('R207 rejects key, equivalent option and visible-stimulus mutations',()=>{
 const q=cohort[0];
 assert.throws(()=>checkPercentage({...q,correct:(q.correct+1)%4}),/incorrect/);
 const options=[...q.options];options[(q.correct+1)%4]=options[q.correct]+'.0';
 assert.throws(()=>checkPercentage({...q,options}),/equivalent/);
 assert.throws(()=>reconstructPercentage('Sin datos suficientes'),/unsupported/);
 assert.throws(()=>reconstructPercentage('Una reserva de 500 unidades disminuye 20% y queda en 401. ¿Qué porcentaje del valor reducido debe aumentarse para recuperar el inicial?'),/contradictory/);
 assert.equal(reconstructPercentage('Una bicicleta cuesta L 1000. Recibe primero un descuento de 10% y luego otro de 20% sobre el precio rebajado. ¿Cuál es el precio final en lempiras?'),720);
});
