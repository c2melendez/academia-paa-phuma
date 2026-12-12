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

import {projectCellTransferSuccessors} from '../qa/certification/cell-study-cohort-recovery.mjs';
import {auditIdentities} from '../src/certification/identity.js';
test('CE-03 compares conditions and reconstructs conclusions without reading the key',()=>{
 const projection=projectCellReservedCompositionEvidence();
 const result=projectCellTransferSuccessors({projection});
 assert.equal(result.changes.length,2);
 const audit=auditIdentities(result.rows);
 assert.deepEqual(audit.duplicateIds,[]);assert.deepEqual(audit.stimulusCollisions,[]);
 for(const [i,q] of result.rows.entries()){
  const old=projection.rows[i],change=result.changes.find(x=>x.id===q.id);
  if(!change){assert.deepEqual(q,old);continue;}
  assert.equal(q.objective,'CE-03');assert.equal(q.level,'intermedio');assert.equal(q.bankRole,'estudio');
  assert.equal(q.familyId,old.familyId);assert.equal(q.bankVersion,old.bankVersion+1);
  assert.equal(new Set(q.options).size,4);
  assert.equal(new Set(Object.values(q.optionExplanations)).size,4);
  let answer;
  if(q.prompt.includes('grupo P')){
   assert.match(q.prompt,/P permanece en un medio isotónico.*Q pasa a un medio hipertónico.*no atraviesan/);
   answer=/En P se mantiene la presión y en Q disminuye/;
  }else{
   const [r,s,r2,s2]=q.prompt.match(/\d+/g).map(Number);
   assert.ok(r>r2&&r2>0&&s===s2&&s>0);
   answer=/entrada de R disminuyó y la de S se mantuvo/;
  }
  assert.deepEqual(q.options.flatMap((v,j)=>answer.test(v)?[j]:[]),[q.correct]);
  assert.deepEqual(change.invalidated,[...'ABCDEFGH']);
  assert.notEqual(change.content_hash,change.predecessor_hash);
 }
 assert.throws(()=>projectCellTransferSuccessors({projection:result}),/stale transfer predecessor/);
 assert.equal(result.new_pass,0);assert.equal(result.publication_authorized,false);
});
