import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareCellPublication,observeCurrentCellPublication} from '../scripts/publish-cell-exclusive.mjs';
import {prepareCellContinuation} from '../qa/certification/cell-exam-continuation-admission.mjs';
test('three formerly held exact reserved dossiers enter native partial publication, no unobserved PASS',()=>{
 const old=prepareCellPublication(),p=prepareCellContinuation({historical:old});
 assert.equal(old.admissions.length,33);assert.equal(p.records.length,3);assert.equal(p.remaining.length,6);assert.ok(p.records.every(r=>r.publication_pending&&r.semantic_status==='REVIEW'));
 const CONTRACT=JSON.parse(readFileSync('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json','utf8')),build={CONTRACT,EXCLUSIVE_BANK:[...old.bank,...p.bank],EXCLUSIVE_ADMISSIONS:old.admissions};
 const report=observeCurrentCellPublication(build,old);assert.equal(report.inventory,36);assert.equal(report.cell_semantic_pass,9);assert.equal(report.cell_pending,3);assert.equal(report.new_pass,0);
 assert.throws(()=>observeCurrentCellPublication({...build,EXCLUSIVE_ADMISSIONS:[...old.admissions,p.records[0]]},old));
 const r=JSON.parse(readFileSync('qa/certification/evidence/ADM-NATURALES-01-simulacro-R250-continuation.json','utf8'));r.records[0].content_hash='0'.repeat(64);assert.throws(()=>prepareCellContinuation({historical:old,receipt:r}));
});
