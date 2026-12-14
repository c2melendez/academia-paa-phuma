// Independent assisted review of the two visible v1.11 Cell Study decisions.
// Scope is deliberately exact: a new stimulus or alternative must be reviewed, not inferred.
// This returns a reasoning observation, never an admission or semantic PASS.
export function reviewVisibleCellV111({prompt,options}){
 const require=(ok,msg)=>{if(!ok)throw new Error(msg)};
 require(typeof prompt==='string'&&Array.isArray(options)&&options.length===4
  &&Array.from(options).every(option=>typeof option==='string')&&new Set(options).size===4,'invalid visible alternatives');
 // Deliberately no item ID, generator key, expected answer or explanation as input.
 const fraction=/^En un modelo experimental se separa una preparación celular en una fracción de citosol y otra con mitocondrias intactas\. Ambas producen ATP con los sustratos apropiados\. Un inhibidor específico de la cadena respiratoria detiene la producción medida en la fracción mitocondrial, pero la fracción citosólica sigue produciendo ATP\. ¿Qué conclusión está respaldada directamente por estos resultados\?$/.test(prompt);
 const measurement=/^En un cultivo aerobio, después de un tratamiento disminuye el ATP total\. Se proponen dos explicaciones: menor aporte de la respiración mitocondrial o menor aporte de la glucólisis\. ¿Qué diseño de medición permite distinguir si cambia uno de los aportes o ambos\?$/.test(prompt);
 require(fraction!==measurement,'unreviewed stimulus or requested decision');
 const decisions=options.map((o,index)=>{
  let supported,reason;
  if(fraction){
   // Observations are from fractions only: inhibitor arrests the mitochondrial
   // measurement, cytosolic production persists, no intact-cell amounts given.
   if(/^El citosol produce ATP sin la cadena respiratoria; falta cuantificar los aportes en células intactas\.$/.test(o)){supported=true;reason='La producción citosólica persiste con la cadena respiratoria inhibida; no hay medición cuantitativa de una célula intacta.';}
   else if(/^El citosol produce ATP sin la cadena respiratoria; su aporte en células intactas supera al mitocondrial\.$/.test(o)){supported=false;reason='No se midió la magnitud relativa de los aportes en células intactas.';}
   else if(/^El ATP mitocondrial disminuye por el inhibidor; el aporte citosólico aumenta en células intactas\.$/.test(o)){supported=false;reason='Persistencia de producción en una fracción no demuestra aumento compensatorio en una célula intacta.';}
   else if(/^Ambas fracciones producen ATP antes del inhibidor; sus aportes son equivalentes en células intactas\.$/.test(o)){supported=false;reason='La presencia de producción en ambas fracciones no permite deducir igualdad cuantitativa.';}
  }else{
   // Distinguishing two changes requires paired observations of each
   // contribution, not a comparison between different pathways or a confound.
   if(/^Medir ambos aportes antes y después del tratamiento, manteniendo comparables las condiciones\.$/.test(o)){supported=true;reason='Dos mediciones temporales de cada vía, en condiciones comparables, permiten distinguir el cambio de cada aporte.';}
   else if(/^Medir ambos aportes después del tratamiento y comparar sus valores entre sí\.$/.test(o)){supported=false;reason='Sin mediciones iniciales no se puede determinar el cambio de cada vía.';}
   else if(/^Medir el aporte mitocondrial antes y el glucolítico después, en las mismas condiciones\.$/.test(o)){supported=false;reason='Faltan observaciones inicial y final de cada vía por separado.';}
   else if(/^Medir ambos aportes antes y después, variando también la temperatura entre las mediciones\.$/.test(o)){supported=false;reason='Cambiar temperatura introduce una explicación alternativa para las diferencias.';}
  }
  require(typeof supported==='boolean','unreviewed alternative at '+index);
  return {index,supported,reason};
 });
 const valid=decisions.filter(d=>d.supported);
 require(valid.length===1,'nonunique supported decision');
 return {operation:fraction?'DISTINGUIR_PROCESOS_Y_LIMITE_EXTRAPOLACION':'SELECCIONAR_MEDICIONES_DISCRIMINANTES',answer_index:valid[0].index,decisions,oracle_kind:'INDEPENDENT_ASSISTED_DISCIPLINARY_REASONING',authority:'VISIBLE_REVIEW_ONLY_NO_PASS'};
}


// Reuse the native decision gate, preserving the exact repaired identities.
// A new prompt/option hash requires fresh review; historical G/H are not inherited.
import {digest,fingerprint} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';
import {projectCellV111DistractorRepairs} from './cell-v111-distractor-repairs.mjs';
import assert from 'node:assert/strict';
import {createHash} from "node:crypto";

const reviewedCellDecisions=new Map([
 ['adm-estudio-celula-intermedio-034',{
  hash:'f7e4ce1594423c052e80069440f4ab045b714b7ebaca6870dcf511a86e4b5d29',
  clarity:'El estímulo delimita dos fracciones y un inhibidor específico; solicita una conclusión directamente respaldada, no el aporte cuantitativo de células intactas.',
  feedback:'La explicación distingue glucólisis y respiración y limita la extrapolación a células intactas. Los tres distractores explican por separado la falta de medición relativa, el aumento no demostrado y la igualdad no demostrada.',
  wrongPatterns:[/cuánto aporta respecto/,/no un aumento compensatorio/,/no demuestra igualdad cuantitativa/],
  correctPattern:/no cuantifican sus aportes/
 }],
 ['adm-estudio-celula-intermedio-048',{
  hash:'c9452e8d9703254845d4c6e88fdab9bd8a406f1089a50fa45334e25fd90dc4f6',
  clarity:'El problema presenta dos hipótesis y solicita un solo diseño de medición capaz de distinguir cambios en cada aporte; las condiciones de comparación están explícitas.',
  feedback:'Explica mediciones iniciales y finales de cada vía en condiciones comparables; los distractores diagnostican ausencia de línea base, comparación entre vías distintas y confusión por temperatura.',
  wrongPatterns:[/respecto de su valor inicial/,/falta una medición inicial y final/,/introduce otro factor/],
  correctPattern:/cada aporte antes y después/
 }]
]);

export function reviewCellV111RepairedDossiers({projection=projectCellV111DistractorRepairs()}={}){
 const by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(projection.rows.length,168);assert.equal(by.size,168);
 const records=[...reviewedCellDecisions].map(([id,s])=>{
  const q=by.get(id);assert.ok(q);assert.equal(digest(q),s.hash,'stale repaired Cell dossier '+id);
  assert.equal(q.bankRole,'estudio');assert.equal(q.level,'intermedio');assert.equal(q.objective,'CE-03');
  const review=reviewVisibleCellV111({prompt:q.prompt,options:q.options});
  assert.equal(review.answer_index,q.correct);assert.equal(review.decisions.length,4);
  assert.equal(Object.keys(q.optionExplanations).length,4);
  const wrong=review.decisions.filter(d=>!d.supported);
  assert.equal(wrong.length,3);
  // Check the distinct causal clause in each wrong option, not just the common explanation.
  assert.ok(s.correctPattern.test(q.explanation));
  assert.ok(s.correctPattern.test(q.optionExplanations[q.correct]));
  assert.ok(s.wrongPatterns.every(pattern=>wrong.filter(d=>pattern.test(q.optionExplanations[d.index])).length===1));
  const ev={authority:'ASSISTED_VISIBLE_REVIEW_NO_PASS',source_ref:'qa/certification/cell-v111-distractor-repairs.mjs',content_hash:s.hash,check_hash:fingerprint(q)};
  const assessed=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[ev],...extra});
  const criteria={
   B:assessed(review.decisions[review.answer_index].reason,{oracle_status:'VERIFIED',oracle_kind:review.oracle_kind,distractors:wrong.map(d=>({index:d.index,reason:d.reason}))}),
   C:assessed(wrong.map(d=>d.reason).join(' ')),
   D:assessed(s.clarity),
   E:assessed(s.feedback)
  };
  const dossier={id,bank_role:q.bankRole,scope:{area:q.area,topic:q.topic,subtopic:q.subtopic,level:q.level},content_hash:s.hash,criteria,teacher_status:'PENDING',empirical_status:'NOT_RUN'};
  return {...dossier,...decideNativeDossier(dossier)};
 });
 return {authority:'CELL_V111_REPAIRED_PARTIAL_DOSSIERS_NO_PASS',records,publication_authorized:false,new_pass:0};
}

const currentATPRoute='b3b54c6bc3a244b3f37bd5fecef1994b471c589832d1f7bd4ffd696510b39da7';
const atpReviews=new Map([
 ['adm-estudio-celula-intermedio-034',{
  A:'CE-03. Distinguir actividad citosólica y mitocondrial exige interpretar el efecto de un inhibidor en las dos fracciones sin extrapolar a la célula intacta.',
  F:'Intermedio. Se contrastan dos observaciones cualitativas y se acota una inferencia. No se calcula la contribución relativa ni se exige conocer un inhibidor concreto.'
 }],
 ['adm-estudio-celula-intermedio-048',{
  A:'CE-03. Una caída del ATP total admite cambios en ambas fuentes. Se transfiere la comparación de aportes a la elección de mediciones que distingan esas explicaciones.',
  F:'Intermedio. Las dos hipótesis ya están dadas. Hay que combinar una línea base por vía con condiciones comparables, sin diseñar una técnica de laboratorio.'
 }]
]);

export function recoverATPAlignment(q){
 const review=atpReviews.get(q.id);
 if(!review||digest(q)!==reviewedCellDecisions.get(q.id).hash)return null;
 const evidence={source_ref:'src/components/review/LearningBridge.tsx',
  repository:'c2melendez/desafio-gramatical',play_checkout:'012450e94a4c5893da130d65866907fec3151854',
  source_sha256:'a6ac132fd0fac95ed61bcecdb6630170c5cd9987696fd2733bceb5d57f2c3476',
  route_sha256:currentATPRoute,content_hash:digest(q),check_hash:fingerprint(q)};
 return Object.fromEntries(Object.entries(review).map(([key,reason])=>[key,{status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[evidence]}]));
}

// Match the repaired decisions to the taught procedure and the closest
// inspected PHUMA form. This records candidate support, not an admission.
export function reviewCellV111StudyAlignment({readPlay,dossiers}){
 const pins={
  'src/components/review/LearningBridge.tsx':'a6ac132fd0fac95ed61bcecdb6630170c5cd9987696fd2733bceb5d57f2c3476',
  'src/components/review/CellReviewR4.tsx':['35aac7d1c9c1d09b21aed422a62efad240a791b2c89a920484cac7866aba2d34','a2e9bd0650702884afc6380a5f317de991b95154cd52978249f78a7c17566970',currentATPRoute],
  'qa/certification/PDF/GUIA-PRE-U-UNAH-2026.pdf':'cd248afe2a90605b1037f3b2fa6d32f070a6a457a6c4830d24b6c6784eaeabf0',
 };
 const dependencies={};
 const files=Object.fromEntries(Object.entries(pins).map(([path,pin])=>{
  const bytes=readPlay(path);
  const digest=createHash('sha256').update(bytes).digest('hex');
  assert.ok([pin].flat().includes(digest),'stale Cell alignment dependency '+path);
  dependencies[path]=digest;
  return [path,bytes];
 }));
 const bridge=files['src/components/review/LearningBridge.tsx'].toString();
 const route=files['src/components/review/CellReviewR4.tsx'].toString();
 assert.ok(route.includes('<LearningBridge objectiveIds={[chapter.id]}/>'));
 assert.ok(route.includes('visual&&!transfer&&<LearningBridge objectiveIds={task.objectiveIds}/>'));
 assert.ok(bridge.includes('Compara cada aporte antes y después en condiciones equivalentes.'));
 assert.ok(bridge.includes('La actividad de una fracción aislada muestra qué proceso puede ocurrir allí, pero no cuantifica su contribución en la célula intacta.'));
 const observations=new Map([
  ['adm-estudio-celula-intermedio-034',{
   support:'En CE-03, Interpretar fracciones celulares distingue actividad aislada y aporte en la célula intacta. El reactivo exige aplicar ese límite a una intervención distinta.',
   form:{status:'FORM_ANALOGUE_REVIEW',printed_pages:[27,71],physical_pages:[28,72],
    reason:'Un caso biológico breve presenta una observación y pide escoger la inferencia apoyada entre cuatro opciones. El reactivo discrimina extrapolaciones de las fracciones a la célula completa.'}
  }],
  ['adm-estudio-celula-intermedio-048',{
   support:'CE-03 enseña a comparar cada aporte antes y después en condiciones equivalentes. CE-01 modela el control de las demás condiciones. El reactivo pide escoger las mediciones que separan dos hipótesis.',
   form:{status:'FORM_ANALOGUE_REVIEW',printed_pages:[28,73,74],physical_pages:[29,74,75],
    reason:'El ejemplo de Biología selecciona la variable medida. Las prácticas 92 y 97 piden reconocer un dato faltante y un ejemplo de medición indirecta, respectivamente. El reactivo de Estudio combina selección de medidas y control de condiciones en un caso con hipótesis ya dadas. Exige elegir los datos discriminantes, con más carga que una identificación aislada, sin nombrar técnicas, formular hipótesis ni ejecutar un protocolo.'}
  }]
 ]);
 const reviewedDossiers=dossiers??reviewCellV111RepairedDossiers();
 assert.equal(reviewedDossiers.records.length,observations.size);
 const records=reviewedDossiers.records.map(d=>{
  const reviewed=reviewedCellDecisions.get(d.id);
  const observation=observations.get(d.id);
  assert.ok(reviewed&&observation&&d.content_hash===reviewed.hash,'stale Cell alignment dossier '+d.id);
  assert.equal(d.criteria.B.oracle_status,'VERIFIED');
  return {id:d.id,content_hash:d.content_hash,objective:'CE-03',pc:{
   status:'CANDIDATE_SUPPORT_REVIEW',support:observation.support
  },pf:observation.form,semantic_status:'REVIEW',new_pass:0};
 });
 return {authority:'CURRENT_CELL_STUDY_PC_PF_DIAGNOSTIC_NO_PASS',dependencies,records,c09:'REVIEW',new_pass:0};
}
