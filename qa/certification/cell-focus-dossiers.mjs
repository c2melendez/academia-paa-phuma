import assert from 'node:assert/strict';
import {digest,fingerprint} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';
import {verifyFocus} from './cell-focus-transfer.mjs';
import {balancedStudy} from './cell-family-reconciliation.mjs';
import {measureFiveSessions} from '../../src/certification/freshExam.js';
import {auditIdentities} from '../../src/certification/identity.js';

const reviews={
 'basico-010':[
 'CE-01. El ejemplo de músculo, tejido y órgano permite ordenar las partes de una glándula.',
 'Una célula integra la capa y esta forma parte del órgano. Es el único orden ascendente.',
 'Las otras secuencias invierten la inclusión local, la dirección completa o la relación tejido-órgano.',
 'Básico. Reconocer una jerarquía ya enseñada en una descripción breve.',
 'El organismo unicelular de Juegos no permite resolver el orden interno de tres niveles de un órgano.'],
 'basico-031':[
 'CE-03. El mapa de organelos conecta cloroplasto, pigmentos y fotosíntesis.',
 'Fotosíntesis es la única actividad entre las cuatro propuestas. Las otras designan sustancias o materiales.',
 'Se separan captación por pigmento, producto y material de pared del proceso.',
 'Básico. Asociar una estructura dada con una actividad, sin exigir su mecanismo.',
 'Se proporciona el organelo que en Juegos se debía identificar. Ahora se completa la otra columna de una ficha.'],
 'basico-032':[
 'CE-03. El recorrido de la proteína define el ATP como molécula de transferencia energética.',
 'El trabajo muscular requiere energía. El ATP la transfiere y no constituye una cubierta, ribosoma o genoma.',
 'Las opciones incorrectas asignan al ATP funciones de información, soporte y ensamblaje.',
 'Básico. Leer la relación entre dos elementos ya nombrados.',
 'Se identifica el papel del intermediario energético. Reconocer la mitocondria a partir del músculo ya no resuelve la decisión.'],
 'intermedio-022':[
 'CE-03. La ruta diferencia fabricación en ribosomas y desplazamiento de la carga en vesículas.',
 'La identidad de la cadena marcada une las dos observaciones. Solo ese dato sigue la misma molécula.',
 'La presencia de membranas, otros ribosomas o proximidad no establece continuidad de la carga.',
 'Intermedio. Confrontar una explicación de doble fabricación con indicios alternativos.',
 'La ruta funciona con normalidad. La cuestión es qué dato refuta una afirmación, no dónde se bloquea la entrada.'],
 'intermedio-023':[
 'CE-03. El puente explica adición de azúcares a una cadena formada y clasificación por destino.',
 'Primero cambia la composición y después se escoge el recorrido. La respuesta debe acertar ambos pasos en orden.',
 'Se prueban confusiones con ensamblaje, inversión de etapas y salida prematura.',
 'Intermedio. Reconocer dos acciones en un solo organelo y conservar su orden.',
 'A diferencia del destino erróneo de Juegos y del caso básico de modificación, se distinguen dos funciones sucesivas normales.'],
 'avanzado-012':[
 'CE-02. La localización cromosómica es diagnóstica. Tamaño y ribosomas no excluyen el modelo eucariota.',
 'La envoltura nuclear confirmada exige corregir la clasificación. No hay razón para eliminar ninguno de los otros dos datos.',
 'Se distinguen descarte de evidencia directa, exclusividad falsa y corrección excesiva.',
 'Avanzado. Resolver un conflicto entre registros y preservar observaciones compatibles al corregirlo.',
 'La subdecisión bacteriana de Juegos usa ausencia de envoltura. Esta revisión exige decidir qué conservar incluso después de identificar el tipo.'],
 'avanzado-022':[
 'CE-03. El esquema del retículo, Golgi y vesícula distingue transporte y fusión final.',
 'P se libera y Q ya llegó. Recuperar la liberación interviniendo solo en la unión identifica el paso final de Q.',
 'Se descartan síntesis ausente, transporte incompleto y defecto general de liberación mediante datos diferentes.',
 'Avanzado. Integrar dos cargas, su posición y el resultado de una recuperación selectiva.',
 'El fallo ocurre después del Golgi y se usa una segunda observación de rescate. El caso de entrada al retículo no contiene esa evidencia.'],
 'avanzado-032':[
 'CE-03. Soporte de pared y paso selectivo se interpretan con medidas independientes y control.',
 '10 vuelve a 10 y 3 queda por debajo de 8. El estado de una proteína concreta no fue observado.',
 'Los errores generalizan una recuperación, atribuyen una destrucción molecular o ignoran la resistencia restaurada.',
 'Avanzado. Reconstruir la trayectoria de dos funciones respecto a dos referencias y acotar la inferencia.',
 'En Juegos se mantiene la selectividad. Aquí ambas medidas cambian inicialmente y solo una se recupera.']
};

export function reconcileFinalStudy({final,report,h,checkout,hits,comparisons,routeHash}){
 verifyFocus(final);
 assert.equal(routeHash,'e50617eaa09092b7c13a463252be2ca36b688bf120dad7a2dcadf1105f1b5785');
 assert.equal(h.checkout,checkout);
 assert.equal(h.authority,'CELL_FOCUS_EIGHT_BROWSER_SUBCHECK_NO_PASS');
 assert.equal(h.fixture_only,true);
 assert.deepEqual(h.summary,{ids:8,response_paths:32,correct:8,distractor:24,new_pass:0});
 assert.equal(comparisons,8*(2*639-7));
 assert.equal(auditIdentities(final.rows).distinctStimuli,168);
 const bank=final.rows.filter(q=>q.bankRole==='estudio');
 const sessions=[];
 for(const level of ['basico','intermedio','avanzado']){
  const scope={area:'naturales',topic:'Biología',subtopic:'Célula',level};
  const m=measureFiveSessions(bank,(items,history)=>balancedStudy(items,scope,history,()=>.41));
  assert.ok(m.complete&&m.distinct===50);
  for(const ids of m.forms){
   assert.equal(new Set(ids.map(id=>bank.find(q=>q.id===id).familyId)).size,10);
   sessions.push({ids,level,fixture_only:true});
  }
 }
 const pool=digest(final.rows.map(q=>[q.id,digest(q)]).sort());
 const affected=new Set(hits.flatMap(pair=>[pair.id,pair.peer]));
 const prior=new Map([...report.cross_mode,...report.material.records,...report.energy.dossiers].map(d=>[d.id,d]));
 const records=bank.map(q=>{
  const {id}=q,content_hash=digest(q);
  const local=report.energy.records.find(r=>r.id===id);
  const original=prior.get(id);
  const change=final.repairs.find(r=>r.id===id);
  const session=sessions.find(s=>s.ids.includes(id));
  const peers=bank.filter(r=>r.id!==id&&r.level===q.level&&r.familyId===q.familyId).map(r=>({id:r.id,content_hash:digest(r)}));
  const evidence={source_ref:'qa/certification/cell-focus-dossiers.mjs',checkout,content_hash,pool,session,peers,comparisons,
   play_checkout:report.play_checkout,play_fingerprints_sha256:report.play_fingerprints_sha256};
  const hold=affected.has(id);
  if(!change){
   assert.equal(content_hash,local.content_hash);
   if(local.next==='RECONCILE_PUBLICATION'){
    assert.equal(local.source,'EXACT_NATIVE_ADJUDICATION');
    return {id,content_hash,decision:hold?'ADJUDICATE_IDENTITY_SIGNAL':'REVIEW',
     next:local.next,publication_authorized:false,new_pass:0};
   }
   if(local.next==='PUBLICATION_OBSERVED')return {id,content_hash,decision:hold?'ADJUDICATE_IDENTITY_SIGNAL':'PUBLICATION_OBSERVED',new_pass:0};
   assert.equal(original.content_hash,content_hash);
   assert.ok(!original.warning);
   return {id,content_hash,prior_scope:original.decision,delta:evidence,
    decision:hold?'ADJUDICATE_IDENTITY_SIGNAL':original.decision,new_pass:0};
  }
  assert.ok(original.warning&&original.content_hash===change.predecessor_hash);
  const obs=h.records.find(r=>r.id===id);
  assert.equal(obs.content_hash,content_hash);
  assert.ok(obs.fixture_only&&obs.correct_path&&obs.distractor_path);
  assert.deepEqual(obs.all_option_paths,[q.correct,...[0,1,2,3].filter(i=>i!==q.correct)]);
  const [A,B,C,F,G]=reviews[id.slice('adm-estudio-celula-'.length)];
  const reasons={A,B,C,D:change.operation,E:q.explanation,F,G,
   H:'Guía 2026, páginas físicas 8 y 72. Caso breve con cuatro alternativas, contexto verbal y una decisión. Se comprobó cada opción en navegador aislado.'};
  const criteria=Object.fromEntries(Object.entries(reasons).map(([key,reason])=>[key,{
   status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[evidence]}]));
  criteria.B.oracle_status='VERIFIED';
  criteria.B.evidence.push({source_ref:'qa/certification/cell-focus-transfer.mjs',check_hash:fingerprint(q)});
  criteria.H.evidence.push({source_ref:'reports/adm-cell-focus-study-browser.json',checkout,run_id:h.run_id,fixture_only:true});
  if(hold)delete criteria.G;
  const d={id,content_hash,level:q.level,family:q.familyId,objective:q.objective,bank_role:q.bankRole,
   predecessor:change.predecessor_hash,criteria,teacher_status:'PENDING',empirical_status:'NOT_RUN'};
  return {...d,...decideNativeDossier(d,{identityHold:hold})};
 });
 assert.equal(new Set(records.map(q=>q.id)).size,150);
 const counts={};
 for(const row of records)counts[row.decision]=(counts[row.decision]??0)+1;
 return {records,counts,sessions,comparisons,hits,publication_authorized:false,new_pass:0};
}
