import {readFileSync} from 'node:fs';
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

test('R207: el margen de colisión no autoriza una clave decimal inexacta',()=>{
 for(const q of cohort){
  const value=q.options[q.correct],options=[...q.options];
  const prefix=value.includes('.')?value:value+'.';
  options[q.correct]=prefix+'000';
  assert.equal(checkPercentage({...q,options}).option_index,q.correct);
  for(const suffix of ['000000001','00000000000000000001']){
   options[q.correct]=prefix+suffix;
   assert.throws(()=>checkPercentage({...q,options}),/incorrect/,q.id);
  }
 }
 const q=cohort[0],options=[...q.options];
 options[(q.correct+1)%4]=options[q.correct]+'.000000001';
 assert.throws(()=>checkPercentage({...q,options}),/nonunique/);
});

test('R207/R208: vincular las huellas docentes a las referencias de Repaso sin transferir PASS',()=>{
 const evidence=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-arithmetic-review-anchors.json',import.meta.url)));
 assert.equal(evidence.authority,'REVIEW_ONLY_NO_ADMISSION');
 assert.equal(evidence.new_pass,0);
 const records=[],all=[...cohort,...fractionsR208Candidates];
 // R208-FV1: una familia reparada solo se acepta por linaje explícito desde la huella anclada.
 const lineage=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-R208-FV1-fractions-visible-form-successors.json',import.meta.url)));
 assert.equal(lineage.new_pass,0);
 const verify=(rows,expected)=>{
  assert.equal(rows.length,10);
  const got=digest(rows.map(q=>[q.id,digest(q)]));
  const succ=Object.values(lineage.families).find(f=>f.predecessor_review_hash===expected);
  assert.ok(got===expected||(succ&&got===succ.successor_review_hash),'review content drift');
 };
 for(const [topic,plan] of Object.entries(evidence.plans)){
  for(const {objective,guided,transfer,families,review_hashes} of plan.groups){
   const [prefix,n]=objective.split('-');
   assert.equal(guided,prefix+'-A'+Number(n));assert.equal(transfer,prefix+'-T'+Number(n));
   for(const family of families){
    const rows=all.filter(q=>q.subtopic===topic&&q.familyId===family);
    verify(rows,review_hashes[family]);
    const changed=structuredClone(rows);changed[0].prompt+=' alterado';
    assert.throws(()=>verify(changed,review_hashes[family]),/review content drift/);
    for(const q of rows){
     const direct=family==='r207-parte';
     if(direct){
      const m=/^En un vivero hay (\d+) plantas\. El (\d+)% son aromáticas\. ¿Cuántas son aromáticas\?$/.exec(q.prompt);
      assert.ok(m);assert.equal(q.level,'basico');
      assert.equal(q.options.length,4);
      assert.ok(q.options.every(s=>/^\d+$/.test(s)));
      assert.equal(BigInt(q.options[checkPercentage(q).option_index])*100n,BigInt(m[1])*BigInt(m[2]));
     }
     records.push({id:q.id,content_hash:digest(q),family,level:q.level,objective,guided,transfer,
      direct_part_example:direct?'PHUMA 2026 p. 56, 36':null,semantic_status:'REVIEW'});
    }
   }
  }
 }
 assert.equal(records.length,300);assert.equal(new Set(records.map(r=>r.id)).size,300);
 assert.equal(records.filter(r=>r.direct_part_example).length,10);
 assert.equal(new Set(records.map(r=>r.objective)).size,14);
 console.log('ADM_ARITHMETIC_REVIEW_LINKS '+JSON.stringify({records,new_pass:0}));
});

test('R207: rechaza razonamiento falso aunque todas las ramas coincidan y el resultado sea exacto',()=>{
 for(const q of cohort){
  const changed=structuredClone(q);
  const falseStep='Suma todos los números.'+q.explanation.slice(q.explanation.lastIndexOf(' Resultado:'));
  changed.explanation=changed.wrongExplanation=falseStep;
  for(let j=0;j<4;j++)changed.optionExplanations[j]=q.optionExplanations[j].replace(q.explanation,falseStep);
  assert.equal(checkPercentage(changed).option_index,q.correct);
  assert.throws(()=>inspectPercentageCausal(changed),/unverified reasoning/,q.id);
  assert.throws(()=>inspectPercentageCausal({...q,wrongExplanation:falseStep}),/unverified reasoning/,q.id);
 }
});
