import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';
import {focusTransfer} from './cell-focus-transfer.mjs';
import {distinctOptionFeedback} from '../../src/feedback.js';

// Keep the admitted 12 and the other three pending stimuli untouched.
const edits={
 'basico-002':[
  ['Un tejido se compone de células organizadas','Un órgano es una célula con una función propia','Una célula realiza funciones metabólicas','Las células nuevas proceden de otras células'],
  ['El tejido reúne varias células organizadas. Esta afirmación respeta la jerarquía.',
   'El error consiste en tratar como una sola célula una estructura formada por tejidos.',
   'Realizar metabolismo es una propiedad de la célula. La afirmación no cambia su nivel.',
   'El origen de nuevas células en otras anteriores corresponde al principio de continuidad.']],
 'basico-004':[
  ['Duplicar el ADN antes de la división','Clasificar la carga según su destino','Ensamblar la cadena de aminoácidos','Almacenar agua en una vacuola central'],
  ['Duplicar ADN copia información genética. No determina a dónde se envía una proteína ya formada.',
   'La clasificación separa los productos que deben seguir rutas diferentes.',
   'El ensamblaje forma la proteína. Las dos cargas descritas ya superaron esa etapa.',
   'El almacenamiento vacuolar de agua contribuye a la turgencia. No separa proteínas por destino.']],
 'avanzado-003':[
  ['Se altera la clasificación de B y parte de la carga se dirige a otro destino.',
   'Se reduce la síntesis de B y por eso se forman menos moléculas para enviar.',
   'Se frena el transporte de ambas cargas después de su salida del retículo.',
   'Se reduce la entrada de B al retículo antes de comenzar la clasificación.'],
  ['La diferencia de 90 a 15 coincide con las 75 moléculas de B desviadas. A conserva la tasa de control.',
   'El enunciado mantiene el ritmo de fabricación y localiza las moléculas faltantes en otro destino.',
   'A mantiene 90 entregas correctas y las 75 moléculas desviadas de B también se desplazaron. No hay evidencia de un freno general.',
   'Las dos proteínas entran al retículo con normalidad. El desvío se manifiesta después de esa etapa.']]
};
function inferReservedAnswer(prompt, options) {
 const cases = [
  [/ficha de teoría celular.*confunde un nivel de organización con otro/, /^Un órgano es una célula/, 'Un órgano está compuesto por tejidos; los tejidos contienen células.'],
  [/complejo que fabrica polipéptidos.*límite que regula intercambio.*en ese orden/, /^Ribosomas y membrana plasmática$/, 'La traducción corresponde a ribosomas y el límite selectivo es la membrana.'],
  [/fabrica proteínas.*una permanece en un compartimento interno y otra debe ser exportada.*después del procesamiento inicial/, /^Clasificar la carga/, 'Las proteínas ya se fabricaron; queda distinguir sus destinos.'],
  [/cortes.*tomados al mismo tiempo, sin seguimiento de descendientes.*unidades delimitadas por membrana y con citoplasma propio/, /^I está sustentada.*II requiere/, 'La evidencia muestra composición en el corte; no hay observación temporal del linaje.'],
  [/ficha P describe célula de hoja con pared y cloroplastos; Q describe epitelio animal con núcleo y mitocondrias.*estructura compartida y una función exclusiva del modelo P/, /^Membrana plasmática compartida y fotosíntesis en P$/, 'Ambas células tienen membrana; la fotosíntesis corresponde al modelo de hoja.'],
 ];
 const matched=cases.filter(([visible])=>visible.test(prompt));
 const traffic=/se fabrican al mismo ritmo y entran normalmente al retículo\. En el control, (\d+) de cada (\d+) moléculas de cada proteína llegan a su destino correcto\. Tras un tratamiento, (\d+) de cada (\d+) de la proteína A llegan a su destino y solo (\d+) de la B lo hacen; se comprueba que (\d+) moléculas de B fueron enviadas a otro destino\./.exec(prompt);
 assert.equal(matched.length+Number(Boolean(traffic)),1,'observaciones requeridas ausentes o ambiguas');
 let [,answer,reason]=matched[0]??[];
 if(traffic){
  const [control,total,a,treatedTotal,b,diverted]=traffic.slice(1).map(Number);
  assert.ok(total===treatedTotal&&control<=total&&a===control&&b<a&&a-b===diverted,'el desvío no explica la diferencia manteniendo A estable');
  answer=/^Se altera la clasificación de B y parte de la carga se dirige a otro destino/;
  reason='A mantiene '+a+' entregas; las '+diverted+' desviadas explican la diferencia '+control+' − '+b+' de B con fabricación y entrada conservadas.';
 }
 const answers=options.flatMap((option,index)=>answer.test(option)?[index]:[]);
 assert.equal(answers.length,1,'la evidencia debe corresponder a una sola alternativa');
 return {index:answers[0],reason};
}

export {inferReservedAnswer};

export function reservedSix(base=focusTransfer()){
 assert.equal(digest(base.rows.map(q=>[q.id,digest(q)]).sort()),'596895d95305c6b6fe46b21c1e3d645189807450ca7df6a9c0801aac8d8096a3');
 return ['basico-002','basico-003','basico-004','intermedio-001','intermedio-005','avanzado-003'].map(suffix=>{
  const q=base.rows.find(x=>x.id==='adm-simulacro-celula-'+suffix);
  const edit=edits[suffix];
  const next=edit?{...q,options:[...edit[0]],bankVersion:q.bankVersion+1,variationClass:'REPAIRED_CANDIDATE',
   optionExplanations:Object.fromEntries(edit[1].map((text,i)=>[i,text+' '+q.explanation]))}:structuredClone(q);
  assert.ok(next.candidateOnly&&next.bankRole==='simulacro'&&next.semantic_status==='REVIEW');
  assert.equal(inferReservedAnswer(next.prompt,next.options).index,next.correct);
  assert.equal(inferReservedAnswer(next.prompt,next.options.toReversed()).index,3-next.correct);
  assert.equal(new Set(next.options.map((_,i)=>distinctOptionFeedback(next,i)).filter(x=>x.trim())).size,3);
  if(edit){
   const lengths=next.options.map(x=>x.length);
   assert.ok(Math.max(...lengths)/Math.min(...lengths)<1.25);
  }
  return next;
 });
}

const contrasts={
 'basico-002':['CE-01','La escala del tejido distingue función y nivel. El orden de elementos de Estudio contrasta con la corrección de una afirmación de teoría celular.'],
 'basico-003':['CE-02','La comparación de modelos enseña componentes comunes. Dos rótulos ordenados exigen relacionar síntesis e intercambio y evitar la inversión.'],
 'basico-004':['CE-03','La secuencia secretora distingue síntesis, modificación y clasificación. Dos cargas con destinos dados exigen identificar la función que las separa.'],
 'intermedio-001':['CE-01','Los cortes simultáneos muestran composición. Frente al seguimiento de divisiones de Estudio hay que distinguir qué afirmación exige evidencia temporal.'],
 'intermedio-005':['CE-04','La comparación de hoja y epitelio distingue membrana común de fotosíntesis en la hoja. Se combinan estructura y función en una respuesta.'],
 'avanzado-003':['CE-03','La ruta secretora separa fabricación y distribución. Las 75 unidades desviadas explican la caída de 90 a 15, mientras que en Estudio se recupera la liberación de una vesícula ya situada.']
};
export function reviewReserved({base,cohort,h,checkout,hits,comparisons}){
 assert.equal(h.checkout,checkout);assert.equal(h.run_id,process.env.GITHUB_RUN_ID);
 assert.ok(h.summary.fixture_only&&!h.full_exam_enabled&&!h.publication_authorized);
 assert.equal(comparisons,6*(2*639-5));
 assert.deepEqual(cohort,reservedSix(base));
 const records=cohort.map(q=>{
  const oracle=inferReservedAnswer(q.prompt,q.options);
  assert.equal(oracle.index,q.correct);
  const [objective,contrast]=contrasts[q.id.slice('adm-simulacro-celula-'.length)];
  assert.equal(q.objective,objective);
  const previous=base.rows.find(x=>x.id===q.id);
  const observed=h.records.find(x=>x.id===q.id);
  assert.equal(observed.content_hash,digest(q));assert.equal(observed.paths,4);
  assert.equal(observed.browser_subcheck,'VERIFIED');
  const affected=hits.filter(hit=>hit.id===q.id||hit.peer===q.id);
  return {id:q.id,objective,level:q.level,contrast,content_hash:digest(q),previous_hash:digest(previous),
   changed:digest(previous)!==digest(q),paths:observed.paths,signals:affected,
   oracle:{status:'VISIBLE_DECISION_VERIFIED',reason:oracle.reason},
   next:affected.length?'REVIEW_IDENTITY':'REVIEW_NATIVE_EXAM',semantic_status:'REVIEW',new_pass:0};
 });
 return {records,comparisons,new_pass:0,full_exam_enabled:false,publication_authorized:false};
}
