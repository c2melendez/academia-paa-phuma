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
 projection??=canonical;
 const by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(projection.rows.length,168);assert.equal(by.size,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale current cohort '+q.id);
 const historic=observeCurrentCellStudyEvidence();
 const historical=new Map(historic.records.map(q=>[q.id,q]));
 const admitted=new Map(prepareCellStudyNativeAdjudication().records.map(q=>[q.id,q]));
 const partial=new Map(reviewCellV111RepairedDossiers({projection}).records.map(q=>[q.id,q]));
 assert.equal(historical.size,150);assert.equal(admitted.size,6);assert.equal(partial.size,2);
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
   return {...record,source:'EXACT_REPAIRED_DOSSIER',pending:p.pending,next:'COMPLETE_CRITERIA',criteria:p.criteria};
  }
  if(h.content_hash===content_hash){
   assert.deepEqual(h.pending,['G']);
   return {...record,source:h.evidence_source,pending:['G'],next:'REVIEW_BILATERAL_G',historical_afh_observed:true};
  }
  return {...record,source:'CHANGED_IDENTITY_NO_TRANSFER',previous_hash:h.content_hash,pending:[...'ABCDEFGH'],next:'COMPLETE_CRITERIA'};
 });
 assert.equal(records.length,150);assert.equal(new Set(records.map(q=>q.id)).size,150);
 const counts={study:150,publication_reconcile:records.filter(q=>q.next==='RECONCILE_PUBLICATION').length,g_only:records.filter(q=>q.next==='REVIEW_BILATERAL_G').length,partial:records.filter(q=>q.source==='EXACT_REPAIRED_DOSSIER').length,changed_unreviewed:records.filter(q=>q.source==='CHANGED_IDENTITY_NO_TRANSFER').length};
 assert.deepEqual(counts,{study:150,publication_reconcile:4,g_only:143,partial:3,changed_unreviewed:0});
 return {authority:'CELL_CURRENT_COHORT_RECOVERY_NO_PASS',counts,records,new_pass:0,publication_authorized:false};
}
