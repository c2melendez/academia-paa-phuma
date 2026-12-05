import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recoverCellReservedSuccessors,observeCurrentCellStudyEvidence} from '../qa/certification/cell-study-reserved-evidence.mjs';
import {projectCellStudyReservedRepairs} from '../qa/certification/cell-study-reserved-repairs.mjs';
test('R245 recovers two exact A-F/H receipts and preserves the G hold across 150 identities',()=>{
 const r=recoverCellReservedSuccessors();assert.deepEqual(r.map(x=>x.id).sort(),['adm-estudio-celula-avanzado-010','adm-estudio-celula-avanzado-023']);
 assert.ok(r.every(x=>x.criteria.B.oracle_status==='VERIFIED'&&x.pending.join('')==='G'&&x.new_pass===0));
 const o=observeCurrentCellStudyEvidence();assert.deepEqual(o.summary,{study:150,exact_AF_H:150,awaiting_AF_H:0,full_G_pending:150,new_pass:0});
 assert.ok(o.records.every(x=>x.afh_observed&&x.pending.join('')==='G'&&x.semantic_status==='REVIEW'));assert.equal(o.publication_authorized,false);
 const p=projectCellStudyReservedRepairs();assert.throws(()=>recoverCellReservedSuccessors({projection:{...p,rows:p.rows.map(q=>q.id===r[0].id?{...q,prompt:q.prompt+' alterado'}:q)}}),/stale R245 identity/);
 for(const path of ['qa/certification/evidence/ADM-cell-reserved-successors-executed.json','tests/adm-cell-study-reserved-repairs.test.js'])assert.throws(()=>recoverCellReservedSuccessors({reader:p=>p===path?Buffer.concat([readFileSync(p),Buffer.from('\n')]):readFileSync(p)}),/stale R245/);
 console.log('ADM_CELL_R245_CURRENT_COVERAGE '+JSON.stringify(o.summary));
});
