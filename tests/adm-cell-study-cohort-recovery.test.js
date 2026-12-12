import test from 'node:test';
import assert from 'node:assert/strict';
import {recoverCurrentCellStudyCohort,recoverCompositionAF} from '../qa/certification/cell-study-cohort-recovery.mjs';
import {projectCellReservedCompositionEvidence} from '../qa/certification/cell-reserved-composition-evidence.mjs';
test('current Cell cohort recovers exact prior evidence and isolates only changed identities',()=>{
 const result=recoverCurrentCellStudyCohort();
 assert.deepEqual(result.counts,{study:150,publication_reconcile:4,g_only:143,partial:3,changed_unreviewed:0});
 assert.deepEqual(result.records.filter(q=>q.source==='EXACT_REPAIRED_DOSSIER'&&q.pending.join('')==='GH').map(q=>q.id),['adm-estudio-celula-intermedio-004']);
 assert.ok(result.records.every(q=>q.semantic_status==='REVIEW'&&q.new_pass===0));
 assert.equal(result.publication_authorized,false);
 const stale=projectCellReservedCompositionEvidence();const item=stale.rows.find(q=>q.id.endsWith('intermedio-004')&&q.bankRole==='estudio');
 assert.equal(recoverCompositionAF(item).criteria.B.oracle_status,'VERIFIED');
 assert.equal(recoverCompositionAF({...item,prompt:item.prompt+' cambiado'}),null);
 stale.rows[0]={...stale.rows[0],prompt:stale.rows[0].prompt+' cambiado'};
 assert.throws(()=>recoverCurrentCellStudyCohort({projection:stale}),/stale current cohort/);
 console.log('ADM_CELL_CURRENT_COHORT '+JSON.stringify(result.counts));
});
