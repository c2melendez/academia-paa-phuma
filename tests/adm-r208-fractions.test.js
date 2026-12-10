import test from 'node:test';
import assert from 'node:assert/strict';
import {fractionsR208Candidates as cohort} from '../data/fractionsR208Candidates.js';
import {BANK} from '../data/questionBank.js';
import {candidateBank} from '../scripts/phuma-pair-preventive-screen.mjs';
import {proportionsR169Candidates} from '../data/proportionsR169Candidates.js';
import {stimulusKey} from '../src/certification/identity.js';
import {checkFraction,reconstructFraction} from '../qa/certification/fractions-r208-oracle.mjs';
test('R208 exact visible rational keys, unique identities, quotas and candidate isolation',()=>{
 assert.equal(cohort.length,150);
 const other=[...BANK,...candidateBank(),...proportionsR169Candidates],ids=new Set(other.map(q=>q.id)),keys=new Set(other.map(stimulusKey));
 for(const level of ['basico','intermedio','avanzado']){
  const rows=cohort.filter(q=>q.level===level);assert.equal(rows.length,50);assert.equal(new Set(rows.map(q=>q.familyId)).size,5);
  for(const family of new Set(rows.map(q=>q.familyId)))assert.equal(rows.filter(q=>q.familyId===family).length,10);
 }
 for(const q of cohort){
  assert.ok(q.candidateOnly&&q.reviewStatus==='REVIEW'&&!ids.has(q.id)&&!keys.has(stimulusKey(q)),q.id);
  ids.add(q.id);keys.add(stimulusKey(q));assert.equal(checkFraction(q).key,q.options[q.correct]);
  assert.equal(Object.keys(q.optionExplanations).length,4);
  assert.ok(Object.values(q.optionExplanations).every(x=>x.includes('Resultado: '+q.options[q.correct]+'.')));
 }
 console.log('ADM_R208 '+JSON.stringify({candidates:150,rational_key_subchecks:150,semantic_pass:0,activated:0}));
});
test('R208 parser respects precedence, rejects invalid expressions and equivalent options',()=>{
 assert.equal(reconstructFraction('Calcula (1/2 + 1/3) × 2/3.'),'5/9');
 assert.equal(reconstructFraction('Calcula 1/2 + 1/3 × 2/3.'),'13/18');
 assert.throws(()=>reconstructFraction('Calcula 1/0 + 1/2.'),/zero denominator/);
 assert.throws(()=>reconstructFraction('Calcula 1/2 ? 1/3.'),/unsupported expression/);
 const q=cohort[0],a=q.options[q.correct].split('/'),options=[...q.options];
 options[(q.correct+1)%4]=String(2*Number(a[0]))+'/'+String(2*Number(a[1]??1));
 assert.throws(()=>checkFraction({...q,options}),/equivalent/);
 assert.throws(()=>checkFraction({...q,correct:(q.correct+1)%4}),/incorrect/);
});

test('STEM-02: contextual fractions reject impossible parts, preserve legitimate rational arithmetic',()=>{
 assert.equal(reconstructFraction('Calcula 5/3 + 1/3.'),'2');
 assert.equal(reconstructFraction('Una caja contiene 7 fichas y 7 son azules. ¿Qué fracción del total es azul?'),'1');
 assert.equal(reconstructFraction('Hay 80 litros de agua. Se consume 1/4 del total y después 1/2 de lo que queda. ¿Cuántos litros quedan al final?'),'30');
 for(const prompt of [
  'Una caja contiene 4 fichas y 5 son azules. ¿Qué fracción del total es azul?',
  'Una bodega contiene 12 sacos. Se despachan 5/4 del total. ¿Cuántos sacos se despachan?',
  'Hay 80 litros de agua. Se consume 5/4 del total y después 1/2 de lo que queda. ¿Cuántos litros quedan al final?',
  'Hay 80 litros de agua. Se consume 1/4 del total y después 3/2 de lo que queda. ¿Cuántos litros quedan al final?',
  'De un fondo se usa 3/2 del total y después 3/2 del saldo. Quedan L 20. ¿Cuántos lempiras había inicialmente?'
 ])assert.throws(()=>reconstructFraction(prompt),/part exceeds whole/);
});

test('R208 rejects incomplete visible alternatives before rational reconstruction of options',()=>{
 for(const q of cohort){
  assert.equal(checkFraction(q).key,q.options[q.correct]);
  for(let i=0;i<4;i++){
   const sparse=[...q.options];delete sparse[i];
   assert.throws(()=>checkFraction({...q,options:sparse}),/invalid options/,q.id+' missing '+i);
   const wrapped=[...q.options];wrapped[i]=Object(q.options[i]);
   assert.throws(()=>checkFraction({...q,options:wrapped}),/invalid options/,q.id+' non-text '+i);
  }
 }
 console.log('ADM_FRACTIONS_VISIBLE_ALTERNATIVES '+JSON.stringify({candidates:cohort.length,positive:cohort.length,negative:cohort.length*8,new_pass:0}));
});
