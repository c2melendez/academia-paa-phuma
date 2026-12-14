import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {auditIdentities} from '../../src/certification/identity.js';
import {digest} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';
import {focusTransfer} from './cell-focus-transfer.mjs';
import {inferReservedAnswer, reservedSix} from './cell-six-reserved.mjs';

export const receiptPath='qa/certification/evidence/ADM-NATURALES-01-c09-adjudication.json';
const receiptUrl=new URL('../../'+receiptPath,import.meta.url);
const source={
 run:49200995543, artifact:16711894549, checkout:'cf52454609fd11f8f4b8f272d16f831411199758',
 report_sha256:'1428441f46a72ae2fe9f889ea2ad0428a9aa8493047c229954d090cff7316f98',
 play_checkout:'5566cdf1a7d753e06b17ffa113208b034b092af0', play_pages_run:49201252116,
};
const criteriaKeys=[...'ABCDEFGH'];
const levels=['basico','intermedio','avanzado'];
const examReviews={
 'basico-002':[
  'CE-01: aplicar la jerarquía célula–tejido–órgano a una afirmación.',
  'Las opciones contrastan composición tisular, metabolismo y linaje con la confusión de órgano y célula.',
  'Básico: reconocer una incompatibilidad directa de niveles de organización.', 27,
 ],
 'basico-003':[
  'CE-02: vincular funciones de dos componentes compartidos por modelos celulares.',
  'La inversión de orden prueba la correspondencia; los otros pares atribuyen síntesis o intercambio a estructuras que no cumplen esas funciones.',
  'Básico: identificar dos funciones explícitas y conservar su orden.', 74,
 ],
 'basico-004':[
  'CE-03: distinguir clasificación de proteínas de etapas o funciones ajenas a su destino.',
  'Las alternativas contrastan distribución, síntesis de la cadena, duplicación genética y almacenamiento vacuolar.',
  'Básico: identificar por su función una etapa de la ruta secretora.', 27,
 ],
 'intermedio-001':[
  'CE-01: distinguir composición celular observada de continuidad de linaje.',
  'Cada alternativa cambia qué proposición se sostiene, con errores de extrapolación a partir de cortes o exigencia de medir metabolismo.',
  'Intermedio: evaluar dos proposiciones con la misma observación y distinguir la evidencia temporal faltante.',71,
 ],
 'intermedio-005':[
  'CE-04: separar un rasgo compartido de una actividad diferencial entre los modelos observados.',
  'Se contrasta la membrana común con la universalización de pared o cloroplastos y la asignación exclusiva de actividades compartidas.',
  'Intermedio: combinar una estructura común y una función diferencial sin generalizar a toda célula vegetal.',74,
 ],
 'avanzado-003':[
  'CE-03: localizar un desvío selectivo en clasificación proteica con controles de síntesis, ingreso y entrega.',
  'Los distractores sitúan el fallo en etapas que el enunciado conserva o atribuyen un bloqueo general incompatible con A.',
  'Avanzado: reconciliar el balance de dos cargas y descartar hipótesis mediante controles conservados.',28,
 ],
};

function candidates(){
 const base=focusTransfer();
 const exam=reservedSix(base);
 const study=base.rows.filter(q=>q.bankRole==='estudio');
 const examMap=new Map(exam.map(q=>[q.id,q]));
 const all=base.rows.map(q=>examMap.get(q.id)??q);
 const identity=auditIdentities(all);
 assert.deepEqual(identity.duplicateIds,[]);
 assert.deepEqual(identity.stimulusCollisions,[]);
 assert.equal(identity.distinctStimuli,168);
 for(const level of levels){
  assert.equal(study.filter(q=>q.level===level).length,50);
  assert.equal(all.filter(q=>q.bankRole==='simulacro'&&q.level===level).length,6);
 }
 return {study,exam};
}

function nativeRow(q,dossier){
 assert.equal(dossier.id,q.id);
 assert.equal(dossier.content_hash,digest(q));
 assert.equal(dossier.bank_role,q.bankRole);
 assert.equal(dossier.level,q.level);
 assert.equal(dossier.objective,q.objective);
 assert.equal(dossier.teacher_status,'PENDING');
 assert.equal(dossier.empirical_status,'NOT_RUN');
 assert.equal(decideNativeDossier(dossier).decision,'SUBMIT_NATIVE_ADJUDICATION');
 return {id:q.id,reviewed_content_hash:dossier.content_hash,bank_role:q.bankRole,level:q.level,
  objective:q.objective,oracle_status:'VERIFIED',criteria_scores:criteriaKeys.map(k=>dossier.criteria[k].score).join(''),
  dossier_sha256:digest(dossier.criteria),decision:'ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION'};
}

function examDossier(q, row){
 const [alignment,distractors,difficulty,page]=examReviews[q.id.slice('adm-simulacro-celula-'.length)];
 const visible=inferReservedAnswer(q.prompt,q.options);
 assert.equal(visible.index,q.correct);
 assert.equal(row.paths,4);
 assert.equal(row.next,'REVIEW_NATIVE_EXAM');
 assert.deepEqual(row.signals,[]);
 const reasons={
  A:alignment, B:visible.reason, C:distractors,
  D:'El texto ofrece los datos y restricciones de la decisión; las cuatro alternativas son distintas.',
  E:q.explanation, F:difficulty, G:row.contrast,
  H:'Selección única con cuatro alternativas. Se verificaron cuatro trayectorias y el feedback diferido en el navegador aislado.',
 };
 const evidence={...source,content_hash:digest(q)};
 const criteria=Object.fromEntries(criteriaKeys.map(k=>[k,{status:'ASSESSED_SUFFICIENT',score:3,reason:reasons[k],evidence:[evidence]}]));
 criteria.B.oracle_status='VERIFIED';
 criteria.H.evidence.push({source_ref:'GUIA-PRE-U-UNAH-2026.pdf',printed_page:page,scope:'comparación cualitativa de forma',browser_cases:row.paths});
 return {id:q.id,bank_role:q.bankRole,level:q.level,objective:q.objective,content_hash:digest(q),criteria,
  teacher_status:'PENDING',empirical_status:'NOT_RUN'};
}

export function adjudicateCellC09(reportBytes){
 assert.equal(createHash('sha256').update(reportBytes).digest('hex'),source.report_sha256,'informe ajeno a la revisión');
 const report=JSON.parse(reportBytes);
 assert.equal(report.checkout,source.checkout);
 assert.equal(report.current_route.route_checkout,source.play_checkout);
 assert.equal(report.current_route.status,'C09_REVIEW');
 assert.equal(report.current_route.game_count,450);
 assert.equal(report.current_route.forward.length,168);
 assert.deepEqual(report.final_study.counts,{SUBMIT_NATIVE_ADJUDICATION:146,PUBLICATION_OBSERVED:4});
 const {study,exam}=candidates();
 const queue=new Map(report.final_study.records.map(x=>[x.id,x]));
 const reserved=new Map(report.reserved.records.map(x=>[x.id,x]));
 assert.equal(queue.size,150);
 assert.equal(reserved.size,6);
 const measured=[...report.cross_mode,...report.material.records,...report.energy.dossiers,...report.final_study.records];
 const published=[];
 const decisions=study.flatMap(q=>{
  const position=queue.get(q.id);
  assert.equal(position.content_hash,digest(q));
  if(position.decision==='PUBLICATION_OBSERVED'){published.push({id:q.id,hash:digest(q)});return [];}
  assert.equal(position.decision,'SUBMIT_NATIVE_ADJUDICATION');
  const dossier=measured.findLast(d=>d.id===q.id&&d.content_hash===position.content_hash&&d.criteria&&d.decision==='SUBMIT_NATIVE_ADJUDICATION');
  assert.ok(dossier,'falta expediente completo '+q.id);
  return [nativeRow(q,dossier)];
 });
 for(const q of exam){
  const observed=reserved.get(q.id);
  assert.equal(observed.content_hash,digest(q));
  decisions.push(nativeRow(q,examDossier(q,observed)));
 }
 assert.equal(decisions.length,152);
 return {schema:1,scope:'NATURALES-01',authority:'NATIVE_CELL_ADJUDICATION_PENDING_PAGES',source,
  published,decisions,full_exam_enabled:false,publication_pending:true,new_pass:0};
}

export function prepareCellC09Pages(receipt=JSON.parse(readFileSync(receiptUrl))){
 assert.equal(digest(receipt),'1aaed57e1a30ce4ce2b1075bcc5bc0dd2969e41cf6d4de85452dc82f14a29219','cambió la adjudicación registrada');
 assert.equal(receipt.schema,1);
 assert.equal(receipt.scope,'NATURALES-01');
 assert.equal(receipt.authority,'NATIVE_CELL_ADJUDICATION_PENDING_PAGES');
 assert.deepEqual(receipt.source,source);
 assert.equal(receipt.publication_pending,true);
 assert.equal(receipt.full_exam_enabled,false);
 assert.equal(receipt.new_pass,0);
 const {study,exam}=candidates();
 const byId=new Map(receipt.decisions.map(row=>[row.id,row]));
 const previous=new Map(receipt.published.map(q=>[q.id,q.hash]));
 assert.equal(byId.size,152);
 assert.equal(receipt.decisions.length,152);
 assert.equal(previous.size,4);
 assert.equal(receipt.published.length,4);
 for(const q of [...study,...exam]){
  const decision=byId.get(q.id);
  if(previous.has(q.id)){assert.equal(q.bankRole,'estudio');assert.equal(previous.get(q.id),digest(q));assert.ok(!decision);continue;}
  assert.ok(decision,'sin decisión nativa '+q.id);
  assert.equal(decision.reviewed_content_hash,digest(q));
  assert.equal(decision.bank_role,q.bankRole);
  assert.equal(decision.level,q.level);
  assert.equal(decision.objective,q.objective);
  assert.match(decision.criteria_scores,/^[34]{8}$/);
  assert.match(decision.dossier_sha256,/^[a-f0-9]{64}$/);
  assert.equal(decision.oracle_status,'VERIFIED');
  assert.equal(decision.decision,'ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION');
 }
 return {study,exam,receipt};
}
