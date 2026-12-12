import test from 'node:test';
import assert from 'node:assert/strict';
import {recoverCurrentCellStudyCohort} from '../qa/certification/cell-study-cohort-recovery.mjs';
import {projectCellReservedCompositionEvidence} from '../qa/certification/cell-reserved-composition-evidence.mjs';
test('current Cell cohort recovers exact prior evidence and isolates only changed identities',()=>{
 const result=recoverCurrentCellStudyCohort();
 assert.deepEqual(result.counts,{study:150,publication_reconcile:4,g_only:143,partial:2,changed_unreviewed:1});
 assert.deepEqual(result.records.filter(q=>q.source==='CHANGED_IDENTITY_NO_TRANSFER').map(q=>q.id),['adm-estudio-celula-intermedio-004']);
 assert.ok(result.records.every(q=>q.semantic_status==='REVIEW'&&q.new_pass===0));
 assert.equal(result.publication_authorized,false);
 const stale=projectCellReservedCompositionEvidence();stale.rows[0]={...stale.rows[0],prompt:stale.rows[0].prompt+' cambiado'};
 assert.throws(()=>recoverCurrentCellStudyCohort({projection:stale}),/stale current cohort/);
 console.log('ADM_CELL_CURRENT_COHORT '+JSON.stringify(result.counts));
});
