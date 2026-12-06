import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareCellPublication,observeCurrentCellPublication,pendingPublicationIdentities} from '../scripts/publish-cell-exclusive.mjs';
import {prepareCellContinuation} from '../qa/certification/cell-exam-continuation-admission.mjs';
test('three formerly held exact reserved dossiers enter native partial publication, no unobserved PASS',()=>{
 const old=prepareCellPublication(),p=prepareCellContinuation({historical:old});
 assert.equal(old.admissions.length,33);assert.equal(p.records.length,3);assert.equal(p.remaining.length,6);assert.ok(p.records.every(r=>r.publication_pending&&r.semantic_status==='REVIEW'));
 const CONTRACT=JSON.parse(readFileSync('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json','utf8')),build={CONTRACT,EXCLUSIVE_BANK:[...old.bank,...p.bank],EXCLUSIVE_ADMISSIONS:old.admissions};
 const report=observeCurrentCellPublication(build,old);assert.equal(report.inventory,36);assert.equal(report.cell_semantic_pass,9);assert.equal(report.cell_pending,3);assert.equal(report.new_pass,0);
 assert.throws(()=>observeCurrentCellPublication({...build,EXCLUSIVE_ADMISSIONS:[...old.admissions,p.records[0]]},old));
 const r=JSON.parse(readFileSync('qa/certification/evidence/ADM-NATURALES-01-simulacro-R250-continuation.json','utf8'));r.records[0].content_hash='0'.repeat(64);assert.throws(()=>prepareCellContinuation({historical:old,receipt:r}));
});

test('native pending publication emits exact public-build identities without granting admission or exposing answer keys',()=>{
 const old=prepareCellPublication(),p=prepareCellContinuation({historical:old});
 const CONTRACT=JSON.parse(readFileSync('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json','utf8'));
 const build={CONTRACT,EXCLUSIVE_BANK:[...old.bank,...p.bank],EXCLUSIVE_ADMISSIONS:old.admissions},report=observeCurrentCellPublication(build,old);
 const rows=pendingPublicationIdentities(build,report);
 assert.equal(rows.length,3);
 assert.deepEqual(rows.map(r=>r.id),p.records.map(r=>r.id));
 for(const row of rows){
  const r=p.records.find(x=>x.id===row.id);
  assert.equal(row.content_hash,r.content_hash);assert.equal(row.reviewed_content_hash,r.reviewed_content_hash);
  assert.deepEqual(Object.keys(row).sort(),['id','content_hash','reviewed_content_hash','bank_role','level','semantic_status','oracle_status','publication_pending','new_pass'].sort());
  assert.equal(row.semantic_status,'REVIEW');assert.equal(row.new_pass,0);
 }
 for(const mutate of [
  x=>x.pending_records.pop(),
  x=>x.pending_records[0].content_hash='0'.repeat(64),
  x=>x.pending_records[1]=x.pending_records[0],
  x=>x.pending_records[0].semantic_status='PASS_SEMANTIC',
 ]){const x=structuredClone(report);mutate(x);assert.throws(()=>pendingPublicationIdentities(build,x));}
 const bad=structuredClone(build);bad.EXCLUSIVE_BANK.find(q=>q.id===rows[0].id).prompt+=' alterado';assert.throws(()=>pendingPublicationIdentities(bad,report));
 const premature=structuredClone(build);premature.EXCLUSIVE_ADMISSIONS.push({id:rows[0].id});assert.throws(()=>pendingPublicationIdentities(premature,report));
 // Reuse across a smaller eligible subset; no fixed historic count in the witness.
 const partial={...report,pending_records:report.pending_records.slice(0,1),cell_pending:1};
 assert.equal(pendingPublicationIdentities(build,partial).length,1);
});
