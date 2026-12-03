import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareCellProposal} from '../scripts/adm-cell-moment1.mjs';
import {cellStudyCandidates,cellExamCandidates} from '../data/cellCandidates.js';
test('Cell first moment 150/18 distinct candidate payloads and 15 strict study sessions',()=>{
 const p=prepareCellProposal();
 assert.equal(p.records.length,168);
 assert.equal(p.summary.new_pass,0);
 assert.equal(p.summary.exact_signals,0);
 assert.ok(p.records.every(r=>r.oracle_status==='PENDING_INDEPENDENT'&&r.decision==='REVIEW'));
 assert.ok(p.coverage.every(c=>c.distinct===50&&c.study_forms.length===5));
 assert.ok(cellStudyCandidates.every(q=>q.bankRole==='estudio'));
 assert.ok(cellExamCandidates.every(q=>q.bankRole==='simulacro'));
 assert.equal(new Set([...cellStudyCandidates,...cellExamCandidates].map(q=>q.id)).size,168);
});
