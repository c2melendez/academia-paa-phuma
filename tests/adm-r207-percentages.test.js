import test from 'node:test';
import assert from 'node:assert/strict';
import {percentagesR207Candidates as cohort} from '../data/percentagesR207Candidates.js';
import {BANK} from '../data/questionBank.js';
import {proportionsR169Candidates} from '../data/proportionsR169Candidates.js';
import {fractionsR208Candidates} from '../data/fractionsR208Candidates.js';
import {candidateBank} from '../scripts/phuma-pair-preventive-screen.mjs';
import {stimulusKey} from '../src/certification/identity.js';
import {checkPercentage,reconstructPercentage,inspectPercentageCausal} from '../qa/certification/percentages-r207-oracle.mjs';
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

test('STEM-02 R207: bounded contextual percentages, exact reserve consistency and finite inputs',()=>{
 const cases=[
 ['En un vivero hay 100 plantas. El 101% son aromáticas. ¿Cuántas son aromáticas?',/domain/],
 ['De 10 formularios, 11 se enviaron por internet. ¿Qué porcentaje del total se envió por internet?',/part exceeds/],
 ['De 0 formularios, 0 se enviaron por internet. ¿Qué porcentaje del total se envió por internet?',/denominator/],
 ['Un depósito contiene 100 litros. Se utiliza el 101% del contenido. ¿Cuántos litros quedan?',/domain/],
 ['Una mochila tiene precio de L 100 y un descuento de 101%. ¿Cuánto se paga en lempiras?',/domain/],
 ['En una biblioteca, 10 libros representan el 0% de la colección. ¿Cuántos libros contiene la colección?',/denominator/],
 ['Tras un descuento de 100%, se pagan L 10 por una silla. ¿Cuál era su precio antes del descuento?',/denominator/],
 ['La participación de un curso pasó de 80% a 70%. ¿En cuántos puntos porcentuales aumentó?',/contradictory/],
 ['Un grupo tiene 100 integrantes. El 60% practica teatro y el 50% practica música; nadie participa en ambos. ¿Cuántos no practican ninguna de esas actividades?',/domain/],
 ['Una bicicleta cuesta L 1000. Recibe primero un descuento de 101% y luego otro de 20% sobre el precio rebajado. ¿Cuál es el precio final en lempiras?',/domain/],
 ['Un taller tenía 100 piezas. El inventario aumentó 10% y luego se vendió el 101% del inventario actualizado. ¿Cuántas piezas quedaron?',/domain/],
 ['En dos sedes de una campaña, 10 personas tienen una participación del 101% y 20 personas tienen una participación del 10%. ¿Qué porcentaje del conjunto participa?',/domain/],
 ['Una beca dispone de L 100. Se destina 10% a materiales y después 101% del saldo a transporte. ¿Cuántos lempiras quedan sin asignar?',/domain/],
 ['En un vivero hay 9007199254740993 plantas. El 10% son aromáticas. ¿Cuántas son aromáticas?',/unsafe/]
 ];
 for(const [prompt,error] of cases)assert.throws(()=>reconstructPercentage(prompt),error);
 assert.equal(reconstructPercentage('Un servicio cuesta L 100. Su precio aumenta 150%. ¿Cuál es el precio nuevo en lempiras?'),250);
 assert.equal(reconstructPercentage('Una reserva de 100 unidades disminuye 20% y queda en 80. ¿Qué porcentaje del valor reducido debe aumentarse para recuperar el inicial?'),25);
 assert.equal(reconstructPercentage('Una mochila tiene precio de L 100 y un descuento de 100%. ¿Cuánto se paga en lempiras?'),0);
 assert.throws(()=>reconstructPercentage([cohort[0].prompt]),/type/);
 const q=cohort[0],options=[...q.options];options[(q.correct+1)%4]='9'.repeat(400);
 assert.throws(()=>checkPercentage({...q,options}),/finite/);
});

// A four-slot sparse array is not four visible alternatives; each false option must exist.
test('R207 rejects missing or non-text alternatives at every position for all 150 candidates',()=>{
 for(const q of cohort){
  assert.equal(checkPercentage(q).option_index,q.correct);
  for(let i=0;i<4;i++){
   const sparse=[...q.options];delete sparse[i];
   assert.throws(()=>checkPercentage({...q,options:sparse}),/invalid numeric options/,q.id+' missing '+i);
   const wrapped=[...q.options];wrapped[i]=Object(q.options[i]);
   assert.throws(()=>checkPercentage({...q,options:wrapped}),/invalid numeric options/,q.id+' non-text '+i);
  }
 }
});

// R207/R208 cross-candidate: each independent cohort has its own numeric oracle,
// but isolation also requires comparing candidate stimuli across sibling topics.
test('R207/R208 cross-candidate IDs and visible stimuli remain disjoint',()=>{
 const a=cohort,b=fractionsR208Candidates;
 assert.equal(a.length,150);assert.equal(b.length,150);
 const ids=new Set(),stimuli=new Set();
 const register=q=>{
  assert.ok(!ids.has(q.id),'cross-topic candidate ID: '+q.id);
  assert.ok(!stimuli.has(stimulusKey(q)),'cross-topic material stimulus: '+q.id);
  ids.add(q.id);stimuli.add(stimulusKey(q));
 };
 for(const q of [...a,...b])register(q);
 assert.equal(ids.size,300);
 assert.equal(stimuli.size,300);
 // A renamed stimulus and an aliased ID are separate material defects.
 assert.throws(()=>register({...b[0],id:a[0].id}),/cross-topic candidate ID/);
 assert.throws(()=>register({...b[0],id:'cross-negative-new-id'}),/cross-topic material stimulus/);
 assert.throws(()=>register({...b[0],id:'cross-negative-new-id',prompt:a[0].prompt}),/cross-topic material stimulus/);
});

// Supersedes the previous partial 10/70-case C/E tests. All 15 exact
// families and all wrong alternatives, with visible data independent of generator.
import {digest} from '../qa/certification/incremental-index.mjs';
test('R207 exact C/E witness for 150 existing IDs and 450 reconstructed misconceptions',()=>{
 const records=[],families=new Map();let negatives=0;
 for(const q of cohort){
  const r=inspectPercentageCausal(q);families.set(r.family,(families.get(r.family)||0)+1);
  assert.equal(r.wrong.length,3);
  for(let i=0;i<4;i++){
   if(i===q.correct)continue;
   const other=[0,1,2,3].find(j=>j!==i&&j!==q.correct);
   let changed=structuredClone(q);changed.optionExplanations[i]=q.optionExplanations[other];
   assert.throws(()=>inspectPercentageCausal(changed),/wrong feedback not causal/,q.id);negatives++;
   changed=structuredClone(q);changed.options[i]='999999999';
   assert.throws(()=>inspectPercentageCausal(changed),/wrong feedback not causal/,q.id);negatives++;
  }
  records.push({id:q.id,content_hash:digest(q),family:q.familyId,paths:3,subcheck:r.subcheck,semantic_status:'REVIEW'});
 }
 assert.equal(records.length,150);assert.equal(families.size,15);
 assert.ok([...families.values()].every(n=>n===10));assert.equal(negatives,900);
 console.log('ADM_R207_CAUSAL '+JSON.stringify({authority:'INDIVIDUAL_VISIBLE_CE_SUBCHECK_NO_PASS',records,wrong_paths:450,negative_controls:negatives,new_pass:0}));
});
