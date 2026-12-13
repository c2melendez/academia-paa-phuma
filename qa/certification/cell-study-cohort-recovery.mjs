// Reconcile the whole current cohort without transferring an old judgement to
// a changed payload. Reuse the native R245 observation and six adjudications.
import assert from 'node:assert/strict';
import {digest,fingerprint} from './incremental-index.mjs';
import {observeCurrentCellStudyEvidence} from './cell-study-reserved-evidence.mjs';
import {prepareCellStudyNativeAdjudication} from './cell-uni-current-study-dossiers.mjs';
import {projectCellReservedCompositionEvidence} from './cell-reserved-composition-evidence.mjs';
import {reviewCellV111RepairedDossiers} from './cell-v111-distractor-oracle.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

// R249 was executed independently. Bind its observations to both the test
// and the reviewed successor. A changed reserved peer still requires G.
export function recoverCompositionAF(q){
 const source_ref='tests/adm-cell-study-composition-repair.test.js';
 const source_sha256=createHash('sha256').update(readFileSync(new URL('../../'+source_ref,import.meta.url))).digest('hex');
 const content_hash=digest(q);
 if(q.id!=='adm-estudio-celula-intermedio-004'||content_hash!=='2fc8c4f78fea270fcc10a446a57d2fb2dd3cee46ed23568e600928d16a9e4933'||source_sha256!=='6a36fb038b8b6b43de70c394ef63543bb3f6d512cc655b09a6cfa41c92830095')return null;
 const ev={source_ref,source_sha256,content_hash,check_hash:fingerprint(q),predecessor_hash:'9acf0643ae10ae29bcd1bdd49b82e3867a00bb53ff84d651d3dcd164cb82498a',criteria_revision:'7.11'};
 const reasons={
  "A": "CE-01: alcance de teoría celular en un tejido observado.",
  "B": "La matriz extracelular no constituye una unidad celular; la teoría celular no excluye componentes extracelulares.",
  "C": "Distractores confunden componente, tejido vivo y organismo.",
  "D": "El registro distingue explícitamente células delimitadas y material extracelular.",
  "E": "Explicación causal por cada alternativa y límite de teoría celular.",
  "F": "Intermedio: corregir una inferencia universal mediante observación, no solo nombrar una estructura."
};
 const criteria=Object.fromEntries(Object.entries(reasons).map(([k,reason])=>[k,{status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[ev]}]));
 criteria.B.oracle_status='VERIFIED';
 const d={id:q.id,bank_role:q.bankRole,content_hash,criteria};
 return {...d,...decideNativeDossier(d)};
}

export function recoverCurrentCellStudyCohort({projection}={}){
 const canonical=projectCellReservedCompositionEvidence();
 const successors=projectCellTransferSuccessors({projection:canonical});
 const successorHashes=new Map(successors.changes.map(q=>[q.id,q.content_hash]));
 projection??=successors;
 const by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(projection.rows.length,168);assert.equal(by.size,168);
 let changed=0;
 for(const q of canonical.rows){
  const item=by.get(q.id);
  assert.ok(item,'stale current cohort '+q.id);
  const hash=digest(item);
  if(hash===digest(q))continue;
  assert.equal(hash,successorHashes.get(q.id),'stale current cohort '+q.id);
  changed++;
 }
 assert.ok(changed===0||changed===successorHashes.size,'incomplete transfer cohort');
 const historic=observeCurrentCellStudyEvidence();
 const historical=new Map(historic.records.map(q=>[q.id,q]));
 const admitted=new Map(prepareCellStudyNativeAdjudication().records.map(q=>[q.id,q]));
 const partial=new Map(reviewCellV111RepairedDossiers({projection}).records.map(q=>[q.id,q]));
 assert.equal(historical.size,150);assert.equal(admitted.size,6);assert.equal(partial.size,2);
 if(changed)for(const d of reviewTransferSuccessors(projection).records)partial.set(d.id,d);
 const records=projection.rows.filter(q=>q.bankRole==='estudio').map(q=>{
  const content_hash=digest(q),h=historical.get(q.id),a=admitted.get(q.id),p=partial.get(q.id)??(q.id.endsWith('intermedio-004')?recoverCompositionAF(q):null);
  assert.ok(h?.afh_observed);
  const record={id:q.id,content_hash,level:q.level,objective:q.objective,family:q.familyId,semantic_status:'REVIEW',new_pass:0};
  if(a?.reviewed_content_hash===content_hash){
   assert.equal(a.oracle_status,'VERIFIED');
   return {...record,source:'EXACT_NATIVE_ADJUDICATION',pending:[],next:'RECONCILE_PUBLICATION',criteria:a.criteria};
  }
  if(p?.content_hash===content_hash){
   assert.equal(p.criteria.B.oracle_status,'VERIFIED');
   return {...record,source:'EXACT_REPAIRED_DOSSIER',...(changed&&successorHashes.has(q.id)?{previous_hash:h.content_hash}:{}),pending:p.pending,next:'COMPLETE_CRITERIA',criteria:p.criteria};
  }
  if(h.content_hash===content_hash){
   assert.deepEqual(h.pending,['G']);
   return {...record,source:h.evidence_source,pending:['G'],next:'REVIEW_BILATERAL_G',historical_afh_observed:true};
  }
  return {...record,source:'CHANGED_IDENTITY_NO_TRANSFER',previous_hash:h.content_hash,pending:[...'ABCDEFGH'],next:'COMPLETE_CRITERIA'};
 });
 assert.equal(records.length,150);assert.equal(new Set(records.map(q=>q.id)).size,150);
 const counts={study:150,publication_reconcile:records.filter(q=>q.next==='RECONCILE_PUBLICATION').length,g_only:records.filter(q=>q.next==='REVIEW_BILATERAL_G').length,partial:records.filter(q=>q.source==='EXACT_REPAIRED_DOSSIER').length,changed_unreviewed:records.filter(q=>q.source==='CHANGED_IDENTITY_NO_TRANSFER').length};
 assert.deepEqual(counts,{study:150,publication_reconcile:4,g_only:143-changed,partial:3+changed,changed_unreviewed:0});
 return {authority:'CELL_CURRENT_COHORT_RECOVERY_NO_PASS',counts,records,new_pass:0,publication_authorized:false};
}

// Successors are isolated until re-adjudication. Retain the historical cohort
// for the original bilateral run and invalidate only the two changed rows.
const transferCases=[
 {
  suffix:'028',pin:'6294f44a14e98ceda9453db0a3ee471057557f9d3394e1339af7fc8943e669e7',
  overlap:'una célula pierde agua y se vuelve flácida con pared intacta',
  prompt:'Dos grupos de células vegetales iguales tienen la misma presión de turgencia inicial. El grupo P permanece en un medio isotónico. El grupo Q pasa a un medio hipertónico con solutos que no atraviesan la membrana. Las paredes se conservan y no hay ajuste celular durante el ensayo. ¿Qué cambio se espera al inicio?',
  options:['En P disminuye la presión y en Q se mantiene.','En P se mantiene la presión y en Q disminuye.','En ambos grupos aumenta la presión.','En ambos grupos se mantiene la presión.'],
  feedback:[
   'Esta predicción invierte los medios. En P no hay una salida neta de agua que explique una caída de presión.',
   'La diferencia entre los medios permite predecir un cambio de presión solo en Q.',
   'Para que aumentara la presión por entrada de agua tendría que haber flujo neto hacia el interior. Ningún medio lo favorece.',
   'Una pared intacta proporciona soporte, pero no impide que el agua salga de Q a través de la membrana.'
  ],
  rule:'En P no hay flujo neto de agua. En Q el agua sale por ósmosis, disminuye el volumen de la vacuola y baja la presión contra la pared.',
  operation:'Predecir dos cambios a partir de la tonicidad en vez de reconocer una pérdida de turgencia observada.'
 },
 {
  suffix:'049',pin:'66d0d4c2f9bd8becf1281db59f62d1c6ac729f433d69b21f6c3f2ee41f7bbb94',
  overlap:'Un canal deja de conducir un ion sin afectar la rigidez externa',
  prompt:'En intervalos iguales se mide la entrada de dos solutos en células bajo condiciones comparables. Antes de un tratamiento entran 12 unidades de R y 8 de S. Después entran 3 de R y 8 de S. ¿Qué conclusión se sostiene únicamente con estas mediciones?',
  options:['Se detuvo por completo la entrada de ambos solutos.','La entrada de S aumentó al disminuir la de R.','La entrada de R disminuyó y la de S se mantuvo.','El tratamiento destruyó una proteína concreta de la membrana.'],
  feedback:[
   'Ambos valores finales son positivos. Una interrupción total daría cero en las dos mediciones.',
   'S supera a R al final, pero para establecer un aumento hay que comparar S consigo mismo antes y después.',
   'Comparar cada soluto con su propia medición inicial distingue el cambio selectivo.',
   'Los flujos muestran un efecto, pero identificar una proteína destruida exigiría evidencia directa sobre esa proteína.'
  ],
  rule:'En el mismo tiempo R pasa de 12 a 3 y S permanece en 8. El efecto observado es selectivo y estos datos no identifican su mecanismo molecular.',
  operation:'Comparar dos series y limitar la conclusión al flujo medido, sin dar por conocido un canal bloqueado.'
 }
];
export function projectCellTransferSuccessors({projection=projectCellReservedCompositionEvidence()}={}){
 const by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(by.size,168);assert.equal(projection.rows.length,168);
 const changes=transferCases.map(c=>{
  const id='adm-estudio-celula-intermedio-'+c.suffix,q=by.get(id);
  assert.ok(q&&digest(q)===c.pin,'stale transfer predecessor '+id);
  const item={...q,prompt:c.prompt,options:[...c.options],explanation:c.rule,wrongExplanation:c.rule,
   optionExplanations:Object.fromEntries(c.feedback.map((f,i)=>[i,f+' '+c.rule])),
   bankVersion:q.bankVersion+1,variationClass:'REPAIRED_CANDIDATE'};
  assert.ok(item.candidateOnly&&item.semantic_status==='REVIEW');
  by.set(id,item);
  return {id,predecessor_hash:c.pin,content_hash:digest(item),operation:c.operation,
   peer_stimulus:c.overlap,invalidated:[...'ABCDEFGH'],decision:'REVIEW'};
 });
 return {rows:[...by.values()],changes,new_pass:0,publication_authorized:false};
}

// CE-03 scoped reassessment. The previous cohort is historical and keeps its
// original totals. Never transfer its G decision to the new stimuli.
const transferReview={
 '028':{
  hash:'1c0e905582b2fbf327c0a283e24f25ea78d72b89af0ba78b9b3a01d22340863a',
  bridge:'Ósmosis y turgencia',
  A:'Aplicar la relación entre agua vacuolar y presión a dos condiciones externas.',
  B:'Sin flujo neto inicial en P la presión se conserva. En Q la salida de agua reduce la presión.',
  C:'Las alternativas invierten los medios, presuponen entrada en ambos o atribuyen presión constante a una pared intacta.',
  D:'Se fijan la presión inicial, la impermeabilidad del soluto y la ausencia de ajuste durante la comparación.',
  E:'Cada error se vincula al sentido del flujo o a la diferencia entre pared y presión.'
 },
 '049':{
  hash:'12798bb7c73b93f51b47b0ee8e90513858dd29520789dcf6db7b3e91b2d0cd6b',
  bridge:'Transporte selectivo',
  A:'Comparar cambios de dos flujos y delimitar qué se deduce sobre la membrana.',
  B:'R pierde nueve unidades por intervalo y S no cambia. Los datos no identifican la proteína responsable.',
  C:'Las alternativas confunden reducción con cese, posición relativa con aumento y efecto con mecanismo.',
  D:'Los intervalos iguales y las medidas iniciales y finales permiten comparar cada soluto consigo mismo.',
  E:'Se confrontan los dos valores finales con cero, la línea base de S y el límite de la inferencia molecular.'
 }
};
export function reviewTransferSuccessors(projection){
 const by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(by.size,168);assert.equal(projection.rows.length,168);
 const records=Object.entries(transferReview).map(([suffix,r])=>{
  const id='adm-estudio-celula-intermedio-'+suffix,q=by.get(id);
  assert.equal(digest(q),r.hash,'stale CE-03 review '+id);
  const ev={content_hash:r.hash,check_hash:fingerprint(q),source_ref:'tests/adm-cell-study-cohort-recovery.test.js',
   guide:'GUIA-PRE-U-UNAH-2026.pdf',physical_page:8,guide_sha256:'cd248afe2a90605b1037f3b2fa6d32f070a6a457a6c4830d24b6c6784eaeabf0',
   play_checkout:'d16b15b6dd895999cc5804f5a45fdf879c99d509',path:'src/components/review/CellReviewR4.tsx',
   route_sha256:'b3b54c6bc3a244b3f37bd5fecef1994b471c589832d1f7bd4ffd696510b39da7',bridge:r.bridge};
  const criteria=Object.fromEntries([...'ABCDE'].map(k=>[k,{status:'ASSESSED_SUFFICIENT',score:3,reason:r[k],evidence:[ev]}]));
  criteria.B.oracle_status='VERIFIED';
  const d={id,bank_role:q.bankRole,content_hash:r.hash,objective:q.objective,criteria};
  return {...d,...decideNativeDossier(d)};
 });
 return {records,new_pass:0,publication_authorized:false};
}
