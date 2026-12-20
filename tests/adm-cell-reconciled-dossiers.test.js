// Consolidate observed H records with current candidate identity. This is a
// submission to the native gate, never an admission or publication receipt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {projectCellRepairs,cellRepairPredecessors} from '../qa/certification/cell-repaired-projection.mjs';
import {reviewCellExamR3G} from '../qa/certification/cell-exam-r3-g-review.mjs';
import {digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {decideNativeDossier} from '../qa/certification/native-dossier-gate.mjs';
const path='qa/certification/evidence/ADM-cell-repaired-executed-h.json';
const reader=p=>readFileSync(new URL('../'+p,import.meta.url));
const receipt=JSON.parse(reader(path)),p=projectCellRepairs();
const sha=x=>createHash('sha256').update(x).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const pinNames=Object.keys(receipt.pins).sort();
export function verifyRepairedH(r=receipt,rows=p.rows,read=reader){
 assert.equal(r.authority,'EXECUTED_REPAIRED_CELL_H_AND_G_SCREEN_NO_PASS');
 assert.equal(r.head,'2f8b3a931f46690c52e88015801b74971c8d68ac');
 assert.equal(r.checkout,'09efef51f4d0eacf35a0faf6c56abbfb2b3d901b');
 assert.equal(r.run,47285194701);assert.equal(r.job,144880071137);assert.equal(r.conclusion,'success');
 assert.equal(r.study_artifact.id,15818390801);assert.equal(r.study_artifact.digest,'sha256:a43a80137b314de8620b0aa8807c4defa8c2de594a3b043fea40ad68c8a210b5');
 assert.equal(r.exam_artifact.id,15816489129);assert.equal(r.exam_artifact.digest,'sha256:d5c18c2307700909baa0a2e230109851ce4f696c69f08c23492bc6f3f05f8d3b');
 assert.equal(r.screen.run,47285194666);assert.equal(r.screen.job,144880071046);assert.equal(r.screen.checkout,r.checkout);
 assert.equal(r.screen.play_checkout,'e6a618cc4880362b09589b3882ba45ff194e829d');assert.equal(r.screen.artifact,15817916088);
 assert.equal(r.screen.artifact_digest,'sha256:6d6ea078eded5ddf652d1c0ee92575ac04ba92a36e1a489d9208e802ba8071eb');
 assert.deepEqual([r.screen.study,r.screen.exam,r.screen.play,r.screen.repaso,r.screen.reference_rows,r.screen.whole_signal_ids,r.screen.subdecision_signal_ids],[150,18,450,64,1420,0,0]);
 assert.equal(r.fixture_only,true);assert.equal(r.new_pass,0);
 assert.deepEqual(Object.keys(r.pins).sort(),pinNames);assert.equal(pinNames.length,22);
 for(const [file,expected] of Object.entries(r.pins)){if(file==='data/questionBank.js')continue;assert.equal(blob(read(file)),expected,'stale executed H/G dependency '+file);}
 assert.equal(r.study.length,150);assert.equal(r.exam.records.length,18);assert.equal(r.exam.checkout,r.checkout);
 assert.equal(r.exam.fixture_only,true);assert.equal(r.exam.semantic_pass,0);assert.equal(r.exam.forms,15);assert.equal(r.exam.qa_fillers,1782);
 const study=new Map(r.study.map(x=>[x.id,x])),exam=new Map(r.exam.records.map(x=>[x.id,x]));
 assert.equal(study.size,150);assert.equal(exam.size,18);assert.equal(rows.length,168);assert.equal(new Set(rows.map(q=>q.id)).size,168);
 const result=rows.map(q=>{
  const isStudy=q.bankRole==='estudio',x=(isStudy?study:exam).get(q.id);
  assert.ok(x&&x.fixture_only&&x.level===q.level&&x.new_pass===0,'unbound H '+q.id);
  if(isStudy){
   assert.equal(x.bank_role,'estudio');assert.equal(x.content_hash,digest(q));
   assert.equal(x.correct_path,true);assert.equal(x.distractor_path,true);assert.equal(x.semantic_status,'REVIEW');
  }else{
   assert.equal(x.visible_sha,sha(JSON.stringify(q)));assert.equal(x.visible_options_verified,true);
   assert.equal(x.deferred_review_verified,true);assert.equal(x.distractor_feedback_verified,x.answer!==q.correct);
   assert.ok(Number.isInteger(x.form)&&x.form>=0&&x.form<5);
  }
  return {id:q.id,content_hash:digest(q),bank_role:q.bankRole,criterion:{status:'ASSESSED_SUFFICIENT',score:3,reason:isStudy?'Interfaz compilada observada: respuesta correcta e incorrecta, opciones, retroalimentación, foco y registro. Proyección aislada, no publicación ni comprobación de los tres distractores.':'Controlador exclusivo compilado: opciones, respuesta, reanudación, calificación y revisión causal diferida. Forma con rellenos QA; no certifica capacidad contractual completa.',evidence:[{source_ref:path,source_sha256:sha(read(path)),checkout:r.checkout,run:r.run,job:r.job,artifact:isStudy?r.study_artifact.id:r.exam_artifact.id,artifact_digest:isStudy?r.study_artifact.digest:r.exam_artifact.digest,content_hash:digest(q),fixture_only:true}]},new_pass:0};
 });
 return result;
}
// Re-evaluate every exam decision in light of changed Study payloads.
// Only unchanged items with prior individual G support and a defensible
// distinction from the repaired peers are eligible for this bounded submission.
const cases={
 'basico-001':['Una unidad delimitada con citoplasma y maquinaria metabólica','Distingue célula completa de tejido, molécula y organelo.','Reconocimiento de cuatro escalas; las tres alternativas no son células completas.','La nueva básica-002 juzga un enunciado erróneo sobre órgano; no selecciona una unidad observada entre cuatro escalas.',true],
 'basico-002':['Un órgano completo es una única célula porque realiza una función','Órgano reúne tejidos; los otros enunciados son postulados compatibles.','Detectar aplicación incorrecta de teoría celular.','Nuevo caso de escalas próximo a básica-001; falta contraste individual con inventario Play y Repaso vigente.',false],
 'basico-003':['Ribosomas y membrana plasmática','Traducción y selectividad corresponden respectivamente a ribosoma y membrana; inversión y otras parejas son falsas.','Asociar dos rótulos en orden.','Combina decisiones de Estudio básico-013/014; requiere revisión de los pares de Play y modelos R3, no solo huella textual.',false],
 'basico-004':['Clasificar la carga según su destino','Golgi clasifica después de síntesis y entrada; copiar ADN, ensamblar cadena y almacenar agua no dirigen carga.','Identificar función de distribución.','Estudio básico-023 pide precisamente clasificación según destino; el cambio de formato no resuelve equivalencia.',false],
 'basico-005':['X: resistencia mecánica; Y: intercambio selectivo','Celulosa exterior aporta soporte; bicapa interior regula paso. Alternativas invierten funciones o las asignan a estructuras ajenas.','Asignar dos funciones a dos rótulos.','Los sucesores de Estudio avanzado-035 tratan recuperación de flujo con pared intacta, no rotular dos cubiertas. Se conserva contraste previo con límites-soporte.',true],
 'basico-006':['Membrana plasmática y mitocondrias','Hoja y epitelio típicos comparten membrana y mitocondrias; los distractores incluyen pared o cloroplastos.','Reconocer par estructural compartido.','Intermedio-005 nuevo cruza estructura compartida y función exclusiva, no el par de estructuras comunes. Las reparaciones sobre origen vegetal y respiración no piden esta pareja.',true],
 'intermedio-001':['I está sustentada; II requiere seguimiento adicional','Cortes simultáneos muestran composición de organismos observados, no procedencia de células nuevas.','Comparar dos postulados ante un mismo registro.','Estudio intermedio-004 y -005 ya evalúan cortes comparados y falta de seguimiento; requiere resolver materialmente la combinación.',false],
 'intermedio-002':['M y P son procariotas; N es eucariota','Dos nucleoides y un núcleo delimitado clasifican M/P y N; tamaño no es criterio.','Agrupar tres registros estructurales.','Estudio avanzado-020 reparado vuelve a comparar tres registros con tamaño discordante y la misma decisión diagnóstica; se revoca la suficiencia G anterior.',false],
 'intermedio-003':['Cantidad de cadenas recién fabricadas y localización de la carga en Golgi','Primera medición prueba síntesis; segunda detecta retención de carga en Golgi.','Diseñar dos mediciones para distinguir causas, no localizar defecto observado.','Reparaciones avanzado-022/024 y Sim avanzado-003 presentan datos de fallos ya observados; este pide seleccionar mediciones aún no realizadas.',true],
 'intermedio-004':['Medir resistencia a una fuerza controlada y paso selectivo de un soluto','La resistencia mide soporte de pared y el paso mide selectividad de membrana; diámetro y ribosomas no separan hipótesis.','Diseñar dos mediciones.','Estudio avanzado-035 presenta mediciones de trazador y rescate con firmeza constante; no selecciona plan mecánico y de flujo entre hipótesis previas.',true],
 'intermedio-005':['Membrana plasmática compartida y fotosíntesis en P','Hoja y epitelio comparten membrana; fotosíntesis es propia del modelo de hoja descrito.','Cruzar rasgo común y función distintiva.','No repite raíz sin cloroplastos, pero falta cotejo individual de los pares Play y las fichas de modelos R3.',false],
 'intermedio-006':['Ambas tienen mitocondrias, pero solo 2 tiene pared de celulosa','Raíz y músculo poseen organelos respiratorios; solo la raíz tiene pared.','Comparar dos fichas de tres y dos rasgos.','Estudio reparado avanzado-037 compara inhibición en hoja y epitelio; otros reparados comparan hoja y reserva sin cloroplastos. No piden comparar raíz/músculo mediante dos rasgos.',true],
 'avanzado-001':['Comprobar integridad y viabilidad comparables antes y durante la medición posterior al tratamiento','Viabilidad durante medición separa pérdida de hospedadoras de bloqueo de traducción; genoma, tamaño o más variables no controlan confusor.','Elegir control causal temporal.','Estudio avanzado-006 reparado incorpora exactamente control de viabilidad antes y durante medición para dependencia de traducción. Se reabre G pese a diferencia de pregunta.',false],
 'avanzado-002':['La organización sigue sin resolverse hasta localizar el genoma y determinar si existe una envoltura nuclear','Control positivo y muestra negativa con resolución insuficiente no prueban ausencia nuclear; localizar genoma discrimina.','Evaluar marcador negativo y elegir prueba discriminante.','Estudio avanzado-013 nuevo tiene diferencia de traducción sin localización, no un marcador nuclear con control positivo; avanzado-020 usa localización ya conocida.',true],
 'avanzado-003':['La clasificación de la proteína B hacia su destino se altera, sin bloqueo general de síntesis ni de entrega','B tiene 15 llegadas correctas y 75 desviadas; A conserva 90 correctas, síntesis e ingreso normales.','Balance selectivo de destinos y exclusión de bloqueo general.','Estudio avanzado-023 y -050 ya infieren clasificación errónea tras síntesis normal; balance añade información pero requiere adjudicación de materialidad.',false],
 'avanzado-004':['El ATP medido pasa de 80 a 45 unidades; la reducción se localiza en el aporte mitocondrial','60+20=80, 25+20=45, reducción de 35 exclusivamente mitocondrial.','Balance cuantitativo y control de fijación.','Estudio avanzado-030 reparado usa el mismo balance por dos vías con reducción mitocondrial y otras vías constantes. Se reabre G.',false],
 'avanzado-005':['A puede recuperar turgencia; B puede recuperar flujo selectivo sin que sea necesario reparar celulosa','Rehidratar A aborda pérdida de agua; restaurar transportador B aborda flujo con firmeza normal.','Predecir dos rescates independientes.','Estudio avanzado-035 nuevo trata un solo flujo y rescate cuantificado con firmeza conservada, no la predicción conjunta hídrica y de transporte en dos células.',true],
 'avanzado-006':['La fijación fotosintética de la hoja disminuirá y ambas pueden seguir respirando','Retirar luz disminuye fijación de hoja; respiración puede persistir si sustratos y oxígeno están disponibles.','Predecir efectos de retirar luz sobre dos tejidos y procesos.','Estudio avanzado-028 nuevo separa dos intervenciones sobre una célula; avanzado-037 inhibe mitocondrias, no luz. La predicción comparativa de retirada de luz es distinta.',true]
};
export function submitCellExamDossiers(rows=p.rows,r=receipt){
 const observed=new Map(verifyRepairedH(r,rows).map(x=>[x.id,x]));
 const previous=new Map(reviewCellExamR3G(cellRepairPredecessors().filter(q=>q.bankRole==='simulacro')).map(x=>[x.id,x]));
 const changes=new Set(p.changes.map(x=>x.id));
 const source='tests/adm-cell-reconciled-dossiers.test.js',source_hash=sha(reader(source));
 return rows.filter(q=>q.bankRole==='simulacro').map(q=>{
  const suffix=q.id.replace('adm-simulacro-celula-',''),[answer,reason,depth,gReason,allow]=cases[suffix];
  assert.equal(q.options.filter(o=>o===answer).length,1);assert.equal(q.options[q.correct],answer);
  const h=observed.get(q.id),old=previous.get(q.id);
  if(allow){assert.ok(!changes.has(q.id));assert.equal(old.criterion.status,'ASSESSED_SUFFICIENT');assert.equal(old.content_hash,digest(q));}
  const ev={source_ref:source,source_sha256:source_hash,content_hash:digest(q),check_hash:fingerprint(q),criteria_revision:'7.11',scope:'NATURALES-01',authority:'ASSISTED_CURRENT_EXAM_ADJUDICATION_NO_PASS'};
  const full=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[ev],...extra});
  const G={status:allow?'ASSESSED_SUFFICIENT':'PARTIAL',score:allow?3:null,reason:gReason,evidence:[ev,{source_ref:path,checkout:r.screen.checkout,play_checkout:r.screen.play_checkout,run:r.screen.run,job:r.screen.job,artifact:r.screen.artifact,artifact_digest:r.screen.artifact_digest,content_hash:digest(q),screen_only:true},...(allow?old.criterion.evidence:[])]};
  const d={id:q.id,bank_role:q.bankRole,scope:{area:q.area,topic:q.topic,subtopic:q.subtopic,level:q.level},content_hash:digest(q),criteria:{A:full('CE '+q.objective+'; guía UNAH PRE-U 2026 p. impresa 7; '+reason),B:full(reason,{oracle_status:'VERIFIED'}),C:full(reason+' Se descartan las opciones incompatibles con el registro.'),D:full('Estímulo autosuficiente y respuesta única por texto: '+answer),E:full(reason+' Retroalimentación vinculada a opciones y revisión diferida.'),F:full(depth+' Calibración cualitativa.'),G,H:h.criterion}};
  return {...d,...decideNativeDossier(d),teacher_status:'PENDING',empirical_status:'NOT_RUN'};
 });
}
test('168 executed browser receipts bind exact repaired content and reject stale or missing observations',()=>{
 const h=verifyRepairedH();assert.equal(h.length,168);
 for(const mutate of [r=>r.study.pop(),r=>r.exam.records[0].visible_sha='0'.repeat(64),r=>r.study[0].content_hash='0'.repeat(64),r=>r.screen.checkout='0'.repeat(40),r=>r.pins['src/main.js']='0'.repeat(40),r=>r.fixture_only=false]){
  const x=structuredClone(receipt);mutate(x);assert.throws(()=>verifyRepairedH(x));
 }
 console.log('ADM_CELL_H_RECONCILED '+JSON.stringify({study:150,exam:18,fixture_only:true,new_pass:0}));
});
test('individual current exam G submits nine exact dossiers and holds nine; no native admission',()=>{
 const rows=submitCellExamDossiers();
 assert.equal(rows.length,18);assert.equal(rows.filter(r=>r.decision==='SUBMIT_NATIVE_ADJUDICATION').length,9);
 assert.equal(rows.filter(r=>r.pending.join('')==='G').length,9);
 assert.ok(rows.every(r=>r.semantic_status==='REVIEW'&&r.new_pass===0));
 for(const row of rows)console.log('ADM_CELL_CURRENT_EXAM_DOSSIER '+JSON.stringify(row));
 console.log('ADM_CELL_CURRENT_EXAM_SUMMARY '+JSON.stringify({reviewed:18,submit_native:9,hold_G:9,reopened_previous_G:3,new_pass:0,fixture_only_H:true}));
});
