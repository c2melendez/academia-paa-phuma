import test from 'node:test';
import assert from 'node:assert/strict';
import {observeCurrentCellStudyEvidence} from '../qa/certification/cell-study-current-evidence.mjs';
import {projectCellStudyReservedRepairs} from '../qa/certification/cell-study-reserved-repairs.mjs';
test('R242 reconcile all 150 current Study identities without transferring stale A-F/H or G',()=>{
 const r=observeCurrentCellStudyEvidence();
 assert.deepEqual(r.summary,{study:150,exact_AF_H:148,awaiting_AF_H:2,full_G_pending:150,new_pass:0});
 assert.ok(r.records.every(x=>x.semantic_status==='REVIEW'&&x.pending.includes('G')&&x.new_pass===0));
 assert.deepEqual(r.records.filter(x=>!x.afh_observed).map(x=>x.id).sort(),['adm-estudio-celula-avanzado-010','adm-estudio-celula-avanzado-023']);
 const p=projectCellStudyReservedRepairs();assert.throws(()=>observeCurrentCellStudyEvidence({projection:{...p,rows:p.rows.map((q,i)=>i===0?{...q,prompt:q.prompt+' alterado'}:q)}}),/stale current candidate/);
 console.log('ADM_CELL_R242_CURRENT_COVERAGE '+JSON.stringify(r.summary));
});
