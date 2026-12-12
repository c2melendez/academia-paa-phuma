// Reconcile the whole current cohort without transferring an old judgement to
// a changed payload. Reuse the native R245 observation and six adjudications.
import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';
import {observeCurrentCellStudyEvidence} from './cell-study-reserved-evidence.mjs';
import {prepareCellStudyNativeAdjudication} from './cell-uni-current-study-dossiers.mjs';
import {projectCellReservedCompositionEvidence} from './cell-reserved-composition-evidence.mjs';
import {reviewCellV111RepairedDossiers} from './cell-v111-distractor-oracle.mjs';
import {projectCellV111DistractorRepairs} from './cell-v111-distractor-repairs.mjs';

export function recoverCurrentCellStudyCohort({projection=projectCellReservedCompositionEvidence()}={}){
 const canonical=projectCellReservedCompositionEvidence(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(projection.rows.length,168);assert.equal(by.size,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale current cohort '+q.id);
 const historic=observeCurrentCellStudyEvidence();
 const historical=new Map(historic.records.map(q=>[q.id,q]));
 const admitted=new Map(prepareCellStudyNativeAdjudication().records.map(q=>[q.id,q]));
 const partial=new Map(reviewCellV111RepairedDossiers({projection:projectCellV111DistractorRepairs()}).records.map(q=>[q.id,q]));
 assert.equal(historical.size,150);assert.equal(admitted.size,6);assert.equal(partial.size,2);
 const records=projection.rows.filter(q=>q.bankRole==='estudio').map(q=>{
  const content_hash=digest(q),h=historical.get(q.id),a=admitted.get(q.id),p=partial.get(q.id);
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
 assert.deepEqual(counts,{study:150,publication_reconcile:4,g_only:143,partial:2,changed_unreviewed:1});
 return {authority:'CELL_CURRENT_COHORT_RECOVERY_NO_PASS',counts,records,new_pass:0,publication_authorized:false};
}
