import test from 'node:test';
import assert from 'node:assert/strict';
import {digest} from '../qa/certification/incremental-index.mjs';
import {fractionsR208Candidates as cohort} from '../data/fractionsR208Candidates.js';
import {BANK} from '../data/questionBank.js';
import {candidateBank} from '../scripts/phuma-pair-preventive-screen.mjs';
import {proportionsR169Candidates} from '../data/proportionsR169Candidates.js';
import {stimulusKey} from '../src/certification/identity.js';
import {checkFraction,reconstructFraction,inspectFractionCausal} from '../qa/certification/fractions-r208-oracle.mjs';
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

test('R208: la mínima expresión debe estar visible en la opción elegida',()=>{
 const reductions=cohort.filter(q=>q.prompt.startsWith('Reduce '));
 assert.equal(reductions.length,10);
 for(const q of reductions){
  const input=q.prompt.split(' ')[1];
  const key=checkFraction(q).key;
  const [n,d]=key.split('/').map(BigInt);
  for(const value of [input,(2n*n)+'/'+(2n*d)]){
   const options=q.options.with(q.correct,value);
   assert.throws(()=>checkFraction({...q,options}),/lowest terms/,q.id);
   // La misma representación sigue siendo válida si solo se pide calcular.
   assert.equal(checkFraction({...q,options,prompt:'Calcula '+input+'.'}).key,key);
  }
 }
});

test('R208: el denominador de destino debe existir incluso si el numerador es cero',()=>{
 assert.equal(reconstructFraction('Completa 0/7 = ?/21. ¿Qué numerador falta?'),'0');
 for(const q of cohort.filter(q=>q.prompt.startsWith('Completa '))){
  for(const d of ['0','00']){
   const prompt=q.prompt.replace(/\?\/\d+/, '?/'+d);
   assert.throws(()=>reconstructFraction(prompt),/zero denominator/,q.id);
  }
 }
});
test('R208 exact C/E witness for 150 existing IDs and 450 reconstructed misconceptions',()=>{
 const records=[],families=new Map();let negatives=0;
 for(const q of cohort){
  const reversed={...q,id:"probe",familyId:"probe",options:q.options.toReversed(),correct:3-q.correct,
   optionExplanations:[3,2,1,0].map(i=>q.optionExplanations[i])};
  assert.deepEqual(inspectFractionCausal(reversed).wrong,inspectFractionCausal(q).wrong);
  const r=inspectFractionCausal(q);families.set(q.familyId,(families.get(q.familyId)||0)+1);
  assert.equal(r.wrong.length,3);
  for(let i=0;i<4;i++){
   if(i===q.correct)continue;
   const other=[0,1,2,3].find(j=>j!==i&&j!==q.correct);
   let changed=structuredClone(q);changed.optionExplanations[i]=q.optionExplanations[other];
   assert.throws(()=>inspectFractionCausal(changed),/wrong feedback not causal/,q.id);negatives++;
   changed=structuredClone(q);changed.options[i]='999999999';
   assert.throws(()=>inspectFractionCausal(changed),q.familyId==='r208-comparacion'?/unsupported relation claim/:/wrong feedback not causal/,q.id);negatives++;
  }
  records.push({id:q.id,content_hash:digest(q),family:q.familyId,paths:3,subcheck:r.subcheck,semantic_status:'REVIEW'});
 }
 assert.equal(records.length,150);assert.equal(families.size,15);
 assert.ok([...families.values()].every(n=>n===10));assert.equal(negatives,900);
 console.log('ADM_R208_CAUSAL '+JSON.stringify({authority:'INDIVIDUAL_VISIBLE_CE_SUBCHECK_NO_PASS',records,wrong_paths:450,negative_controls:negatives,new_pass:0}));
});

test('R208-FV1: la forma visible del error y de la comparación no se canoniza',()=>{
 const g=(a,b)=>b?g(b,a%b):a,red=s=>{const [n,d]=s.split('/').map(Number),k=g(n,d);return n/k+'/'+d/k;};
 let reduced=0;
 for(const q of cohort.filter(q=>q.familyId==='r208-simplificacion')){
  for(const [i,t] of q.options.entries()){
   if(i===q.correct||red(t)===t)continue;
   assert.throws(()=>inspectFractionCausal({...q,options:q.options.with(i,red(t))}),/wrong feedback not causal|wrong option not reconstructed/,q.id);reduced++;
  }
 }
 assert.equal(reduced,6);
 const cmp=cohort.filter(q=>q.familyId==='r208-comparacion');assert.equal(cmp.length,10);
 for(const q of cmp){
  const [,a,b]=/: (\d+\/\d+) y (\d+\/\d+)\./.exec(q.prompt);
  assert.equal(q.options[q.correct],b+' es mayor que '+a);
  assert.ok(q.options.filter(t=>t.includes(a)&&t.includes(b)).length===3);
  const w=[0,1,2,3].find(i=>i!==q.correct);
  assert.throws(()=>checkFraction({...q,options:q.options.with(w,a+' es menor que '+b)}),/second true claim/,q.id);
  assert.throws(()=>checkFraction({...q,options:q.options.with(w,red(a)+' y '+red(b)+' son iguales')}),/relation outside stimulus|equivalent options/,q.id);
 }
 console.log('ADM_R208_FV1 '+JSON.stringify({successors:16,reduced_negatives:reduced,comparison_negatives:20,new_pass:0}));
});

test('FV1 rejects unparsed claims and semantic aliases in all ten comparisons',()=>{
 for(const q of cohort.filter(r=>r.familyId==='r208-comparacion')){
  const [b,a]=q.options[q.correct].split(' es mayor que ');
  const i=q.options.findIndex(t=>t.startsWith('No se'));
  for(const text of ['Ambas respuestas anteriores',b+' supera a '+a,b+' > '+a,b+' es menor que '+a]){
   assert.throws(()=>checkFraction({...q,options:q.options.with(i,text)}),/unsupported relation claim|equivalent options/,q.id);
  }
 }
});
test('R54 checks actual growth without tolerating loss, replacement or duplicates',async()=>{
 const {assertBilateralInventory:check}=await import('../scripts/adm-bilateral-inventory.mjs');
 const {activateReviewedR128,readActivation}=await import('../qa/certification/r128-admission.mjs');
 const rows=[...BANK,...activateReviewedR128(readActivation()).map(r=>r.live)];
 check(rows,150);
 assert.throws(()=>check(rows.slice(1),150),/incomplete/);
 assert.throws(()=>check(rows.with(0,rows[1]),150),/duplicate/);
 for(const i of [0,rows.findIndex(q=>q.id.startsWith('idea-principal-study-'))]){
  assert.ok(i>=0);
  assert.throws(()=>check(rows.with(i,{...rows[i],prompt:'alterado'}),150),/missing or changed/);
 }
});
