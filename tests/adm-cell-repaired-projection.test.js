// Isolated revision of the 26 held Cell candidates. Prior sources and receipts
// remain immutable. Use only this projection for the next candidate review;
// never merge it into the public bank or reuse the predecessor's A-H decisions.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cellStudyCandidates,cellExamCandidates} from '../data/cellCandidates.js';
import {cellBasic} from '../data/cellStudyBasicDesigns.js';
import {cellIntermediate} from '../data/cellStudyIntermediateDesigns.js';
import {cellAdvanced} from '../data/cellStudyAdvancedDesigns.js';
import {digest} from '../qa/certification/incremental-index.mjs';
import {auditIdentities,stimulusKey} from '../src/certification/identity.js';
import {assembleFreshStudy,measureFiveSessions} from '../src/certification/freshExam.js';
import {allocateExclusiveSubtopic} from '../src/certification/exclusiveSubtopic.js';
import {readFileSync} from 'node:fs';

// [level and position, replacement stimulus, answer text, new rationale,
// explicit correction]. Each study alternative retains its disciplinary principle,
// not the old case-dependent feedback; all case-specific text is rebuilt.
const studyRepairs=[
 ['basico-045','En una célula de reserva de un órgano subterráneo se confirma pared de celulosa y núcleo; una inspección completa de sus plastidios confirma que ninguno es cloroplasto. ¿Qué modelo describe esta célula?','Vegetal no fotosintética','La pared de celulosa y el origen vegetal concuerdan con una célula vegetal; se confirma ausencia de cloroplastos, no solo falta de señal visible.','Distingue ausencia confirmada de una observación negativa.'],
 ['intermedio-008','En una cámara se siguen dos unidades: P duplica su contenido y origina dos unidades con medio interno propio; Q conserva su tamaño y no produce descendientes. ¿Qué mecanismo se documentó en P, pero no en Q?','División celular','Solo P origina unidades hijas organizadas por separación de la progenitora; la persistencia de Q no demuestra multiplicación.','Contrastar dos trayectorias y localizar evidencia de reproducción.'],
 ['intermedio-017','En dos preparaciones con ADN se mide incorporación de aminoácidos a polipéptidos; la señal desaparece cuando se retiran pequeños complejos de ARN y proteínas, aunque el ADN permanece. ¿Qué estructura debe buscarse para explicar la pérdida común?','Buscar ribosomas','Los complejos de ARN y proteínas responsables de traducción son ribosomas; conservar ADN no basta para ensamblar cadenas.','Inferir estructura mediante intervención y variable conservada.'],
 ['intermedio-021','En un seguimiento de proteína de exportación, a los 2 minutos se detecta marca de aminoácidos en cadenas nuevas y a los 8 minutos la carga aparece en sacos de clasificación. ¿Qué etapa corresponde al primer registro, no al segundo?','Ensamblaje del polipéptido','La incorporación de aminoácidos a nuevas cadenas a los 2 minutos corresponde a traducción; la clasificación ocurre después.','Interpretar dos etapas a partir de seguimiento temporal.'],
 ['intermedio-035','Un tejido vegetal de reserva sin fotosíntesis recibe glucosa y oxígeno. Al inhibir sus organelos respiratorios disminuye el consumo de oxígeno y el aporte de ATP asociado; la glucólisis sigue activa. ¿Qué aporte se investiga?','Respiración aerobia mitocondrial','La disminución conjunta del consumo de oxígeno y ATP de organelos respiratorios, con glucólisis conservada, señala el aporte respiratorio mitocondrial.','Discriminar vía energética mediante condición y control.'],
 ['intermedio-045','En células de un tejido vegetal de reserva se verifica mediante microscopía estructural que hay plastidios de almacenamiento y no cloroplastos; en células de hoja de la misma planta sí hay cloroplastos. ¿Qué generalización corrige la comparación?','No toda célula vegetal posee cloroplastos','Los dos tejidos son vegetales, pero solo uno tiene cloroplastos comprobados; la presencia de estos organelos no es universal.','Sustituye ausencia de pigmento por identificación estructural explícita.'],
 ['avanzado-006','En dos cultivos infectados idénticos se aplica un inhibidor selectivo de traducción a uno. Durante toda la medición se verifica igual viabilidad e integridad, igual cantidad de genoma viral inicial y menor síntesis de proteínas celulares en el tratado. Solo este produce menos cápsides nuevas. ¿Qué relación respaldan los controles?','Dependencia de traducción hospedera','El tratamiento altera traducción sin diferencias de viabilidad ni genoma inicial; la caída de cápsides nuevas respalda dependencia de la maquinaria hospedera.','Elimina el confusor de muerte inducida durante la medición.'],
 ['avanzado-008','Se añaden 120 cápsides a un medio sin células. Tras 4 horas se recuperan 80 intactas y 40 genomas libres; un marcador que solo identifica cápsides recién ensambladas da cero, con control positivo válido. ¿Qué interpretación respeta todos los registros?','Persistencia de partículas iniciales','Las 80 cápsides intactas proceden de la muestra inicial según el registro de marcador; los genomas libres no son nuevas cápsides. No se demuestra multiplicación.','Integra balance, marcador de producción y control.'],
 ['avanzado-009','Se marcan membranas de unidades X y se sigue su descendencia. Cada X duplica su masa y da dos unidades con membrana marcada, ribosomas y metabolismo; un agente Y aumenta su número solo dentro de X. ¿Qué mecanismo explica exclusivamente la descendencia observada de X?','División de unidades celulares','El linaje de membrana y la organización funcional de las hijas identifican división celular de X; Y depende de hospedero, no se observa que se divida.','Distingue dos mecanismos mediante linaje y organización.'],
 ['avanzado-013','Dos muestras presentan incorporación de aminoácidos de 30 y 45 unidades, ADN detectable y flujo selectivo. Un informe atribuye la mayor síntesis a un núcleo delimitado, pero el estudio no localiza el genoma. ¿Qué conclusión permite realmente la comparación?','Rasgos compartidos sin decisión','La diferencia cuantitativa de síntesis y los demás rasgos no demuestran una envoltura nuclear; ambas organizaciones pueden traducir y tener ADN y membrana.','Evalúa una inferencia causal no sustentada por mediciones cuantitativas.'],
 ['avanzado-020','Una matriz de tres modelos muestra: P, diámetro 8 y ADN en nucleoide; Q, diámetro 2 y ADN rodeado de envoltura; R, diámetro 8 y ADN rodeado de envoltura. Se propone agrupar P con R por diámetro. ¿Qué regla de clasificación refuta esa propuesta?','El dato nuclear separa los modelos','Q y R comparten envoltura nuclear pese a distinto diámetro; P y R tienen igual diámetro pero diferente organización del genoma.','Contrasta dos agrupaciones incompatibles en tres registros.'],
 ['avanzado-022','Se rastrean exclusivamente cadenas nuevas destinadas a secreción. Se sintetizan normalmente, pero quedan fuera del retículo rugoso y no alcanzan los compartimentos posteriores; las cadenas citosólicas no secretoras también son normales. ¿Dónde se localiza el primer fallo?','Entrada al retículo rugoso','La síntesis de la carga secretora está comprobada y su ingreso al retículo no ocurre; el defecto de entrada antecede a la ausencia de carga posterior.','Precisa la identidad de la carga rastreada.'],
 ['avanzado-024','Dos cargas secretoras ya clasificadas se siguen por separado. La primera alcanza la superficie; la segunda permanece en vesículas sin llegar a su destino. Ambas tienen síntesis y procesamiento normales. Si se conserva clasificación y se restaura solo el movimiento de los transportadores de la segunda, ¿qué función se está recuperando?','Transporte vesicular posterior','La diferencia aparece tras clasificación; restaurar desplazamiento de las vesículas recupera la entrega de la carga segunda, no su síntesis o procesamiento.','Compara dos rutas y una intervención de recuperación.'],
 ['avanzado-028','En una célula de hoja se miden dos señales: fijación de carbono bajo luz y consumo respiratorio de oxígeno. Una intervención suprime solo la primera; otra suprime solo el aporte respiratorio, manteniendo la fijación inicial. ¿Qué modelo de funciones explica ambos controles?','Funciones coexistentes','La disociación de las señales demuestra que fotosíntesis y respiración pueden coexistir en la célula y responder por separado a perturbaciones.','Integra dos intervenciones selectivas en vez de repetir luz/oscuridad.'],
 ['avanzado-030','Dos muestras vegetales sin fotosíntesis tienen ATP medido de 50 unidades: 35 respiratorias y 15 de otras vías. Tras una intervención, A registra 15 respiratorias y 15 restantes; B mantiene ambas cifras iniciales. ¿Qué interpretación explica la diferencia sin atribuirla a cloroplastos?','Alteración del aporte mitocondrial','En A disminuye en 20 unidades exclusivamente la contribución respiratoria; las otras vías permanecen en 15 y B sirve de comparación.','Balance cuantitativo y comparación de dos muestras.'],
 ['avanzado-035','Tres grupos vegetales con igual pared reciben un trazador iónico: P acumula 12 unidades, Q acumula 2 tras bloquear un transportador, R acumula 11 tras restaurar ese transportador. En todos se conserva firmeza. ¿Qué mecanismo explica tanto la pérdida como la recuperación del flujo?','Membrana selectiva','Bloqueo y restauración del transportador cambian acumulación con firmeza y pared constantes; el control funcional es selectividad de membrana.','Integra pérdida, rescate y variable mecánica conservada.'],
 ['avanzado-037','En hoja y epitelio se mide consumo de oxígeno y producción de ATP respiratorio. Al inhibir selectivamente mitocondrias ambos reducen ese aporte; solo la hoja conserva fijación de carbono bajo luz. ¿Qué conclusión común resiste las dos mediciones y la intervención?','Ambos modelos pueden respirar','Ambos presentaban respiración mitocondrial, como indica el descenso de su aporte tras inhibición; la fijación conservada distingue una función adicional de la hoja.','Relaciona respuesta al tratamiento y función distintiva.'],
 ['avanzado-043','Un informe propone que las mitocondrias identifican exclusivamente células animales. En una célula de hoja de procedencia confirmada se localizan organelos respiratorios; un inhibidor mitocondrial reduce su ATP respiratorio mientras la fijación de carbono permanece inicialmente. ¿Qué distinción exige el control?','Separar respiración y origen animal','El tejido vegetal confirmado posee aporte mitocondrial funcional; la respiración no identifica por sí sola procedencia animal.','Contrasta hipótesis taxonómica con evidencia funcional controlada.'],
 ['avanzado-044','Un clasificador asigna a animales cualquier muestra con núcleo y a plantas cualquier muestra con cloroplastos. X es una raíz confirmada con núcleo y pared pero sin cloroplastos; Y es epitelio con núcleo y sin pared. ¿Qué distinción corrige la asignación animal errónea de X?','Separar eucariota y tipo de tejido','X y Y son eucariotas por su núcleo, pero la procedencia y pared de X establecen un tejido vegetal; el núcleo no implica origen animal.','Evalúa una regla de clasificación frente a dos casos.'],
 ['avanzado-045','Se rotulan dos células de la misma planta: H, de hoja, con cloroplastos funcionales; R, de tejido de reserva, con pared de celulosa y sin cloroplastos comprobados. Se afirma que R dejó de ser vegetal por no realizar fotosíntesis. ¿Qué relación se debe distinguir?','Separar fotosíntesis y origen vegetal','R conserva origen vegetal y pared de celulosa; no necesita cloroplastos funcionales para pertenecer al tejido de la planta.','Elimina el referente ambiguo y fija identidad H/R.']
];
// Reserved examination replacements: different decision, not just paraphrase.
// [position, prompt, answer, explanation, three [wrong, reason], distinction]
const examRepairs=[
 ['basico-002','Una ficha de teoría celular contiene cuatro afirmaciones. ¿Cuál confunde un nivel de organización con otro y debe corregirse?','Un órgano completo es una única célula porque realiza una función','Un órgano está formado por tejidos que reúnen muchas células; realizar una función no lo convierte en una sola unidad celular.',[['Los tejidos están constituidos por células','Es compatible con la composición celular de los tejidos.'],['Una célula puede realizar funciones metabólicas','Es compatible con la unidad funcional.'],['Las células nuevas derivan de otras células','Es un postulado de procedencia celular.']],'Detectar una aplicación errónea de la teoría a un órgano, no contrastar virus con bacteria.'],
 ['basico-003','Se prepara una leyenda para dos esquemas celulares. En los dos se señala un complejo que fabrica polipéptidos y en ambos se señala el límite que regula intercambio. ¿Qué pareja de rótulos corresponde, en ese orden, a las dos señales?','Ribosomas y membrana plasmática','La traducción corresponde a ribosomas y la regulación del intercambio a la membrana plasmática; ambos componentes se encuentran en modelos celulares típicos.',[['Núcleo y pared de celulosa','El núcleo no fabrica polipéptidos y la pared de celulosa no es el límite selectivo común.'],['Membrana plasmática y ribosomas','Invierte las funciones señaladas.'],['Golgi y cloroplasto','Estos organelos no son los responsables de las dos funciones comunes.']],'Asignar una pareja funcional compartida, no identificar ausencia de envoltura nuclear.'],
 ['basico-004','Una célula fabrica proteínas destinadas a dos lugares distintos: una permanece en un compartimento interno y otra debe ser exportada. ¿Qué función permite dirigirlas hacia destinos diferentes después del procesamiento inicial?','Clasificar la carga según su destino','El aparato de Golgi participa en la clasificación y distribución de proteínas de la vía secretora hacia destinos distintos.',[['Copiar el ADN nuclear','La copia del ADN no clasifica productos de la vía secretora.'],['Unir aminoácidos por primera vez','La traducción fabrica cadenas, no decide su destino posterior.'],['Almacenar agua en la vacuola','El almacenamiento acuoso no determina el destino de proteínas.']],'Seleccionar función de distribución de dos cargas; no reproducir la secuencia completa del ejemplo de Repaso.'],
 ['intermedio-001','Se comparan dos conclusiones de un informe: I, todos los organismos observados contienen unidades celulares; II, cada unidad nueva procede de una anterior. Solo se dispone de cortes de tres organismos tomados al mismo tiempo, sin seguimiento de descendientes. ¿Qué conclusión está sustentada directamente?','I está sustentada; II requiere seguimiento adicional','Los cortes comparados muestran composición celular de los organismos observados, pero una observación simultánea no establece el linaje de nuevas células.',[['I y II están sustentadas por los cortes','La composición observada no demuestra procedencia.'],['Solo II está sustentada porque hay unidades delimitadas','La delimitación no muestra el origen de las unidades.'],['Ninguna está sustentada porque no se midió metabolismo','La composición se puede observar estructuralmente sin medir metabolismo.']],'Evaluar dos proposiciones frente a un único tipo de evidencia, no inferir linaje de divisiones marcadas.'],
 ['intermedio-005','Una ficha P describe célula de hoja con pared y cloroplastos; Q describe epitelio animal con núcleo y mitocondrias. Un técnico quiere añadir una estructura compartida y una función exclusiva del modelo P. ¿Qué pareja es coherente?','Membrana plasmática compartida y fotosíntesis en P','Los dos modelos tienen membrana plasmática; la fotosíntesis corresponde al modelo de hoja con cloroplastos funcionales, no al epitelio animal.',[['Pared de celulosa compartida y respiración exclusiva de P','El epitelio carece de pared de celulosa y ambos pueden respirar.'],['Cloroplastos compartidos y traducción exclusiva de P','El epitelio no posee cloroplastos y ambos tienen ribosomas.'],['Núcleo exclusivo de P y regulación del intercambio exclusiva de Q','Ambos modelos tienen organización nuclear y membrana selectiva.']],'Cruzar una estructura compartida con una función distintiva; no diagnosticar una raíz sin pigmento.'],
 ['avanzado-003','Dos proteínas de una misma célula se fabrican al mismo ritmo y entran normalmente al retículo. En el control, 90 de cada 100 moléculas de cada proteína llegan a su destino correcto. Tras un tratamiento, 90 de cada 100 de la proteína A llegan a su destino y solo 15 de la B lo hacen; se comprueba que 75 moléculas de B fueron enviadas a otro destino. ¿Qué hipótesis explica específicamente la diferencia?','La clasificación de la proteína B hacia su destino se altera, sin bloqueo general de síntesis ni de entrega','La fabricación y entrada se conservan; A llega normalmente y 75 moléculas de B alcanzan otro destino. El resultado señala clasificación incorrecta de B, no incapacidad general de desplazamiento.',[['Toda traducción está bloqueada porque disminuye la llegada de B','La síntesis de ambas proteínas se conserva.'],['Todas las vesículas son incapaces de desplazarse','A llega normalmente y B alcanza un destino alternativo.'],['El retículo no recibe ninguna de las dos proteínas','El ingreso al retículo se observó normal para ambas.']],'Inferencia selectiva de destino incorrecto con balance de dos cargas, no acumulación vesicular sin llegada a superficie.']
];
const original=[...cellStudyCandidates,...cellExamCandidates];
const originalById=new Map(original.map(q=>[q.id,q]));
const principles=new Map();
for(const [level,groups] of Object.entries({basico:cellBasic,intermedio:cellIntermediate,avanzado:cellAdvanced}))for(const [family,,options] of groups)principles.set(level+'/cell-study-'+family,new Map(options));
const study=new Map(studyRepairs.map(([suffix,prompt,answer,explanation,reason])=>['adm-estudio-celula-'+suffix,{prompt,answer,explanation,reason}]));
const exam=new Map(examRepairs.map(([suffix,prompt,answer,explanation,wrong,reason])=>['adm-simulacro-celula-'+suffix,{prompt,answer,explanation,wrong,reason}]));
export function projectCellRepairs(bank=original){
 assert.equal(bank.length,168);assert.equal(new Set(bank.map(q=>q.id)).size,168);
 const changes=[];
 const rows=bank.map(q=>{
  const old=originalById.get(q.id);
  assert.ok(old&&digest(q)===digest(old),'stale predecessor '+q.id);
  const patch=study.get(q.id)||exam.get(q.id);
  if(!patch)return q;
  const {prompt,answer,explanation,reason}=patch;
  let options,feedback;
  if(study.has(q.id)){
   options=[...q.options];const rules=principles.get(q.level+'/'+q.familyId);
   assert.ok(rules&&options.includes(answer));
   feedback=options.map(o=>o===answer?explanation:rules.get(o)+' En este caso: '+explanation);
  }else{
   options=patch.wrong.map(x=>x[0]);options.splice(q.correct,0,answer);
   const details=new Map(patch.wrong);
   feedback=options.map(o=>o===answer?explanation:details.get(o)+' '+explanation);
  }
  const correct=options.indexOf(answer);
  assert.equal(correct,q.correct,'preserve balanced answer position');
  const next={...q,prompt,options,correct,explanation,wrongExplanation:explanation,optionExplanations:Object.fromEntries(feedback.map((s,i)=>[i,s])),bankVersion:q.bankVersion+1,variationClass:'REPAIRED_CANDIDATE',candidateOnly:true,reviewStatus:'REVIEW',semantic_status:'REVIEW'};
  assert.notEqual(stimulusKey(next),stimulusKey(q));
  changes.push({id:q.id,bank_role:q.bankRole,level:q.level,objective:q.objective,predecessor_hash:digest(q),content_hash:digest(next),reason,invalidated:[...'ABCDEFGH'],decision:'REVIEW',new_pass:0});
  return next;
 });
 assert.equal(changes.length,26);
 return {authority:'CELL_REPAIR_PROJECTION_NO_PASS',rows,changes,new_pass:0};
}
test('26 real Cell successor contents preserve 142 untouched identities and isolate all candidates',()=>{
 const p=projectCellRepairs(),changed=new Map(p.changes.map(x=>[x.id,x]));
 assert.equal(study.size,20);assert.equal(exam.size,6);
 assert.equal(p.rows.filter(q=>!changed.has(q.id)&&digest(q)===digest(originalById.get(q.id))).length,142);
 assert.equal(new Set(p.rows.map(q=>q.id)).size,168);
 const a=auditIdentities(p.rows);assert.equal(a.distinctStimuli,168);assert.equal(a.duplicateIds.length,0);
 for(const q of p.rows){
  assert.ok(q.candidateOnly&&q.reviewStatus==='REVIEW'&&q.semantic_status==='REVIEW');
  assert.equal(new Set(q.options).size,4);assert.equal(q.optionExplanations[q.correct],q.explanation);
  assert.ok(q.options.every((_,i)=>typeof q.optionExplanations[i]==='string'&&q.optionExplanations[i].length>20));
  const patch=study.get(q.id)||exam.get(q.id);
  if(patch){assert.equal(q.options[q.correct],patch.answer);assert.equal(changed.get(q.id).content_hash,digest(q));assert.equal(changed.get(q.id).invalidated.join(''),'ABCDEFGH');}
 }
 for(const row of p.changes)console.log('ADM_CELL_REPAIR_ID '+JSON.stringify(row));
 console.log('ADM_CELL_REPAIR_SUMMARY '+JSON.stringify({study:20,simulacro:6,unchanged:142,distinct:a.distinctStimuli,new_pass:0}));
});
test('repaired candidate projection retains 5x10 Study sessions and exact reserved Cell quota; not contractual admission',()=>{
 const {rows}=projectCellRepairs(),studyBank=rows.filter(q=>q.bankRole==='estudio'),examBank=rows.filter(q=>q.bankRole==='simulacro');
 const c=JSON.parse(readFileSync(new URL('../qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json',import.meta.url)));
 const scope=c.areas.find(a=>a.id==='naturales').subtopics.find(s=>s.subtopic==='Célula');
 for(const level of ['basico','intermedio','avanzado']){
  const s={area:'naturales',topic:'Biología',subtopic:'Célula',level};
  const m=measureFiveSessions(studyBank,(b,h)=>assembleFreshStudy(b,s,h,()=>.41));
  assert.equal(m.distinct,50);assert.equal(m.complete,true);assert.ok(m.forms.every(f=>f.length===10));
  const pool=examBank.filter(q=>q.level===level);
  const preview=allocateExclusiveSubtopic(pool,{...scope,area:'naturales',level},{candidatePreview:true});
  assert.equal(preview.distinct,6);assert.equal(preview.contractual,false);
  assert.throws(()=>allocateExclusiveSubtopic(pool,{...scope,area:'naturales',level}),/Déficit/);
 }
});
test('projection refuses predecessor mutation and duplicate ID; no historical proof transfer',()=>{
 for(const patch of [q=>({prompt:q.prompt+' alterado'}),q=>({correct:(q.correct+1)%4}),q=>({optionExplanations:{...q.optionExplanations,[q.correct]:'incorrecto'}})]){
  assert.throws(()=>projectCellRepairs(original.map((q,i)=>i===44?{...q,...patch(q)}:q)),/stale predecessor/);
 }
 assert.throws(()=>projectCellRepairs([original[0],...original.slice(0,167)]));
 assert.equal(original.filter(q=>q.bankVersion===5).length,168);
});
