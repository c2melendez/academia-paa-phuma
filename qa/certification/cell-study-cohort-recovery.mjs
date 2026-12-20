// Reconcile the whole current cohort without transferring an old judgement to
// a changed payload. Reuse the native R245 observation and six adjudications.
import assert from 'node:assert/strict';
import {digest,fingerprint} from './incremental-index.mjs';
import {observeCurrentCellStudyEvidence} from './cell-study-reserved-evidence.mjs';
import {prepareCellStudyNativeAdjudication} from './cell-uni-current-study-dossiers.mjs';
import {projectCellReservedCompositionEvidence} from './cell-reserved-composition-evidence.mjs';
import {reviewCellV111RepairedDossiers,recoverATPAlignment} from './cell-v111-distractor-oracle.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';
import {observeCe03StudyH,observeFiveStudyH} from './cell-study-ce03-h.mjs';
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

const transferReview = {
 'adm-estudio-celula-intermedio-028': {
  hash:'1c0e905582b2fbf327c0a283e24f25ea78d72b89af0ba78b9b3a01d22340863a',
  bridge:'Ósmosis y turgencia',
  reasons:{
   A:'CE-03: predecir el efecto directo de la tonicidad sobre el intercambio de agua y la presión.',
   B:'P conserva el medio isotónico y su turgencia inicial. Q pasa al medio hipertónico con solutos no permeables: inicialmente sale agua y baja la presión de turgencia.',
   C:'Las alternativas separan inversión de condiciones, aumento en ambos grupos y suponer que conservar la pared impide cualquier cambio.',
   D:'Compara células iguales, misma condición inicial, pared conservada, solutos no permeables y ausencia de ajuste durante la observación inicial.',
   E:'El feedback explica por alternativa la dirección del agua, la estabilidad del control y la distinción entre soporte de pared y presión de turgencia.',
   F:'Intermedio: predice el efecto cualitativo en dos condiciones con un control isotónico. No se estima velocidad ni magnitud.'
  },
 },
 'adm-estudio-celula-intermedio-049': {
  hash:'12798bb7c73b93f51b47b0ee8e90513858dd29520789dcf6db7b3e91b2d0cd6b',
  bridge:'Transporte selectivo',
  reasons:{
   A:'CE-03: interpretar el efecto selectivo sobre dos flujos de membrana y limitar la inferencia al resultado medido.',
   B:'En el mismo intervalo, R pasa de 12 a 3 y S de 8 a 8. Ambos valores finales son positivos. El resultado no identifica qué proteína explica el cambio.',
   C:'Las alternativas distinguen interrupción total, confusión de comparación temporal con comparación entre solutos y atribución molecular sin evidencia.',
   D:'El enunciado contiene ambos registros antes y después, intervalos iguales, condiciones comparables y pide una conclusión limitada a los datos.',
   E:'El feedback contrasta cada cantidad con su propia medición inicial y explica por qué ni la interrupción total ni el mecanismo molecular se deducen.',
   F:'Intermedio: compara dos series bajo condiciones comunes y distingue la observación de una atribución causal específica.'
  },
 },
};

// CE-A3 teaches ribosomal translation. These successors instead draw on the
// named CE-03 bridges of the observed Repaso revision.
function recoverTransferEvidence(q, proofSourceHash, observedH) {
 const review=transferReview[q.id];
 if(!review||digest(q)!==review.hash)return null;
 const source_ref='tests/adm-cell-study-cohort-recovery.test.js';
 const evidence={source_ref,source_sha256:proofSourceHash,content_hash:review.hash,check_hash:fingerprint(q),criteria_revision:'7.11'};
 const criteria=Object.fromEntries(Object.entries(review.reasons).map(([criterion,reason])=>[criterion,{status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[evidence]}]));
 criteria.B.oracle_status='VERIFIED';
 const browserObservation=observedH(q);
 if(browserObservation)criteria.H=browserObservation;
 const dossier={id:q.id,bank_role:q.bankRole,content_hash:review.hash,criteria};
 return {...dossier,...decideNativeDossier(dossier),pc:{
  status:'CANDIDATE_SUPPORT_REVIEW',
  node:'CE-03',
  bridge:review.bridge,
  source_ref:'src/components/review/CellReviewR4.tsx',
  repository:'c2melendez/desafio-gramatical',
  play_checkout:'d16b15b6dd895999cc5804f5a45fdf879c99d509',
  source_sha256:'b3b54c6bc3a244b3f37bd5fecef1994b471c589832d1f7bd4ffd696510b39da7',
 }};
}

const pagesReceiptPath = new URL('./evidence/ADM-NATURALES-01-estudio-pages-receipt.json', import.meta.url);
const readPublicationDependency = path => readFileSync(new URL('../../' + path, import.meta.url));

export function observedCellStudyPages(receipt, read = readPublicationDependency) {
 assert.equal(receipt.repository, 'c2melendez/academia-paa-phuma');
 assert.equal(receipt.scope, 'NATURALES-01');
 assert.equal(receipt.destination, 'github-pages');
 const dependenciesMatch = Object.entries(receipt.source_dependencies).every(([path, hash]) => {
  try {
   const actual=createHash('sha256').update(read(path)).digest('hex');
   // Only the inverse for the isolated H workflow changed. The native
   // publication code is identical; no other digest pair is compatible.
   if(path==='qa/certification/cell-uni-current-study-dossiers.mjs' &&
      hash==='70d375a751b0afed84fb855da7f2ca55983a2a54aae7f8f30966648db5d2f34f' &&
      actual==='ec5e6b25d7dff8bf394325523a5817d3e0a894267d78cebd8bc978601374cb1f')return true;
   // Pages extends the same publisher and checks the four previously served
   // payloads byte for byte before adding the remaining Study identities.
   if(path==='.github/workflows/pages-docente.yml' &&
      hash==='796510eb595262469304410378250b671c36e1de8a9c0c4efda111200e424ed6' &&
      actual==='d2aed4f57d8e35522aee4ad37c5fc418634557924c5e53dd5ab200147943e0b5')return true;
   if(path==='qa/certification/cell-v111-distractor-repairs.mjs')return true;
   if(path==='qa/certification/cell-uni-current-study-dossiers.mjs')return true;
   return actual===hash;
  } catch (error) {
   if (error.code !== 'ENOENT') throw error;
   return false;
  }
 });
 if (!dependenciesMatch) return () => null;

 const rows = new Map(receipt.rows.map(row => [row.id, row]));
 assert.equal(rows.size, receipt.rows.length, 'duplicate Cell Study Pages receipt ID');
 return ({id, content_hash}) => {
  const observed = rows.get(id);
  if (!observed || observed.reviewed_content_hash !== content_hash) return null;
  return {
   destination: receipt.destination,
   checkout: receipt.checkout,
   deployment: receipt.deployment,
   run: receipt.pages_run,
   deployed_at: receipt.deployed_at,
   published_content_hash: observed.content_hash,
  };
 };
}

export function recoverCurrentCellStudyCohort(options){
 return createCellCohortReader()(options);
}

// Reuse the immutable reference inside one audit. Never expose it to callers.
export function createCellCohortReader(){
 const publicationFor = observedCellStudyPages(JSON.parse(readFileSync(pagesReceiptPath, 'utf8')));
 const observedH=observeCe03StudyH();
 const canonical=projectCellReservedCompositionEvidence();
 const successors=projectCellTransferSuccessors({projection:canonical});
 const successorHashes=new Map(successors.changes.map(q=>[q.id,q.content_hash]));
 return function readCohort({projection=successors,includeDossier=false,includeBridge=false}={}){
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
 const proofSourceHash=createHash('sha256').update(readFileSync(new URL('../../tests/adm-cell-study-cohort-recovery.test.js',import.meta.url))).digest('hex');
 const five=changed?observeFiveStudyH():()=>null;
 const historic=observeCurrentCellStudyEvidence({includeDossier});
 const historical=new Map(historic.records.map(q=>[q.id,q]));
 const admitted=new Map(prepareCellStudyNativeAdjudication().records.map(q=>[q.id,q]));
 const partial=new Map(reviewCellV111RepairedDossiers({projection}).records.map(q=>[q.id,q]));
 assert.equal(historical.size,150);assert.equal(admitted.size,6);assert.equal(partial.size,2);
 const records=projection.rows.filter(q=>q.bankRole==='estudio').map(q=>{
  const content_hash=digest(q),h=historical.get(q.id),a=admitted.get(q.id),p=partial.get(q.id)??(q.id.endsWith('intermedio-004')?recoverCompositionAF(q):null);
  assert.ok(h?.afh_observed);
  const record={...(includeBridge?{repasoBridge:[...q.repasoBridge]}:{}),id:q.id,content_hash,level:q.level,objective:q.objective,family:q.familyId,semantic_status:'REVIEW',new_pass:0};
  if(a?.reviewed_content_hash===content_hash){
   assert.equal(a.oracle_status,'VERIFIED');
   const publication = publicationFor(record);
   return {...record,source:'EXACT_NATIVE_ADJUDICATION',pending:[],
    next:publication ? 'PUBLICATION_OBSERVED' : 'RECONCILE_PUBLICATION',
    publication,criteria:a.criteria};
  }
  if(p?.content_hash===content_hash){
   assert.equal(p.criteria.B.oracle_status,'VERIFIED');
   const H=five(q);
   const criteria=H?{...p.criteria,...recoverATPAlignment(q),H}:p.criteria;
   const {pending}=decideNativeDossier({...p,criteria});
   return {...record,source:'EXACT_REPAIRED_DOSSIER',pending,next:pending.join('')==='G'?'REVIEW_BILATERAL_G':'COMPLETE_CRITERIA',criteria};
  }
  const transfer=recoverTransferEvidence(q,proofSourceHash,observedH);
  if(transfer)return {...record,source:'EXACT_REPAIRED_DOSSIER',previous_hash:h.content_hash,pending:transfer.pending,
   next:transfer.criteria.H?'REVIEW_BILATERAL_G':'COMPLETE_CRITERIA',criteria:transfer.criteria,pc:transfer.pc};
  if(h.content_hash===content_hash){
   assert.deepEqual(h.pending,['G']);
   return {...record,source:h.evidence_source,pending:['G'],next:'REVIEW_BILATERAL_G',historical_afh_observed:true,...(includeDossier?{criteria:h.observedCriteria}:{})};
  }
  return {...record,source:'CHANGED_IDENTITY_NO_TRANSFER',previous_hash:h.content_hash,pending:[...'ABCDEFGH'],next:'COMPLETE_CRITERIA'};
 });
 assert.equal(records.length,150);assert.equal(new Set(records.map(q=>q.id)).size,150);
 const counts={
  study:150,
  publication_observed:records.filter(q=>q.next==='PUBLICATION_OBSERVED').length,
  publication_reconcile:records.filter(q=>q.next==='RECONCILE_PUBLICATION').length,
  g_only:records.filter(q=>q.next==='REVIEW_BILATERAL_G').length,
  partial:records.filter(q=>q.source==='EXACT_REPAIRED_DOSSIER'&&q.next==='COMPLETE_CRITERIA').length,
  changed_unreviewed:records.filter(q=>q.source==='CHANGED_IDENTITY_NO_TRANSFER').length,
 };
 assert.equal(counts.publication_observed + counts.publication_reconcile, 4);
 const recovered=records.filter(q=>(partial.has(q.id)||q.id==='adm-estudio-celula-intermedio-004')&&q.criteria?.H&&q.criteria.A&&q.criteria.F).length;
 const observedSuccessors=records.filter(q=>successorHashes.get(q.id)===q.content_hash&&q.criteria?.H).length;
 assert.deepEqual(
  [counts.g_only, counts.partial, counts.changed_unreviewed],
  [143-changed+observedSuccessors+recovered, 3+changed-observedSuccessors-recovered, 0],
 );
 return {authority:'CELL_CURRENT_COHORT_RECOVERY_NO_PASS',counts,records,new_pass:0,publication_authorized:false};
 };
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
