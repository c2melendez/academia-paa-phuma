import {cellPaceAction} from '../qa/certification/macro-coverage.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareCellPublication,observeCurrentCellPublication,pendingPublicationIdentities} from '../scripts/publish-cell-exclusive.mjs';
import {reconcileCellContinuationE1,continuationEvidencePath} from '../qa/certification/cell-publication-e1.mjs';
import {prepareCellContinuation} from '../qa/certification/cell-exam-continuation-admission.mjs';
test('three exact E1-observed reserved dossiers enter native admission; historical PASS preserved',()=>{
 const old=prepareCellPublication(),p=prepareCellContinuation({historical:old});
 assert.equal(old.admissions.length,33);assert.equal(p.records.length,3);assert.equal(p.remaining.length,6);assert.ok(p.records.every(r=>r.publication_pending&&r.semantic_status==='REVIEW'));
 const CONTRACT=JSON.parse(readFileSync('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json','utf8')),build={CONTRACT,EXCLUSIVE_BANK:[...old.bank,...p.bank],EXCLUSIVE_ADMISSIONS:[...old.admissions,...reconcileCellContinuationE1(p)]};
 const report=observeCurrentCellPublication(build,old);assert.equal(report.inventory,36);assert.equal(report.cell_semantic_pass,12);assert.equal(report.cell_pending,0);assert.equal(report.new_pass,0);
 const proof=JSON.parse(readFileSync('qa/certification/stem-adm-matrix-2026-12-16.json')).cells.find(c=>c.mechanism==='STEM-08').receipts.cell_sim_pace;
 const sac=cellPaceAction(report,proof);
 assert.equal(sac.action,'DIAGNOSE');assert.equal(sac.partial_build_held_ids.length,6);
 assert.equal(sac.net_semantic_pass,0);assert.equal(sac.published,null);
 assert.equal(sac.eligible_to_published,null);assert.equal(sac.windows_observed,2);
 assert.deepEqual(cellPaceAction(report,proof),sac);
 const pages=JSON.parse(readFileSync('qa/certification/stem-adm-matrix-2026-12-16.json')).cells.find(c=>c.mechanism==='STEM-08').receipts.cell_pages;
 const receipt=JSON.parse(readFileSync('qa/certification/evidence/ADM-NATURALES-01-c09-pages-e1.json'));
 const observed=cellPaceAction(report,proof,pages,receipt);
 assert.equal(observed.action,'REVIEW_CURRENT_PAGES');
 assert.equal(observed.published,18);assert.equal(observed.eligible_to_published,1);
 assert.equal(observed.partial_build.action,'DIAGNOSE');assert.equal(observed.integrated,18);
 assert.equal(observed.net_semantic_pass,null);assert.equal(observed.new_pass,0);
 assert.equal(cellPaceAction(report,proof,{...pages,artifact:1},receipt).published,null);
 assert.equal(cellPaceAction(report,proof,pages,{...receipt,rows:[]}).published,null);
 assert.equal(cellPaceAction(report,{...proof,receipts:[]}).action,'MEASURE');
 for(const change of [r=>r.held_ids.pop(),r=>r.records[0].oracle_status='UNKNOWN',r=>r.records[0].content_hash='0'.repeat(64)]){
  const altered=structuredClone(report);change(altered);
  assert.equal(cellPaceAction(altered,proof).action,'MEASURE');
 }
 assert.throws(()=>observeCurrentCellPublication({...build,EXCLUSIVE_ADMISSIONS:[...old.admissions,p.records[0]]},old));
 const r=JSON.parse(readFileSync('qa/certification/evidence/ADM-NATURALES-01-simulacro-R250-continuation.json','utf8'));r.records[0].content_hash='0'.repeat(64);assert.throws(()=>prepareCellContinuation({historical:old,receipt:r}));
});

test('native pending publication emits exact public-build identities without granting admission or exposing answer keys',()=>{
 const old=prepareCellPublication(),p=prepareCellContinuation({historical:old});
 const CONTRACT=JSON.parse(readFileSync('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json','utf8'));
 const build={CONTRACT,EXCLUSIVE_BANK:[...old.bank,...p.bank],EXCLUSIVE_ADMISSIONS:old.admissions},report={cell_pending:p.records.length,pending_records:p.records.map(({live,...r})=>r)};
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

test('continuation E1 rejects stale, forged, missing and duplicate publication identities',()=>{
 const p=prepareCellContinuation({historical:prepareCellPublication()}),proof=JSON.parse(readFileSync(continuationEvidencePath));
 const a=reconcileCellContinuationE1(p);assert.equal(a.length,3);assert.ok(a.every(x=>x.semantic_status==='PASS_SEMANTIC'&&x.oracle_status==='VERIFIED'));
 for(const mutate of [x=>x.records.pop(),x=>x.records[0].content_hash='0'.repeat(64),x=>x.records[1]=x.records[0],x=>x.render.status='failed',x=>x.ci.checkout='0'.repeat(40),x=>x.full_exam_enabled=true]){const copy=structuredClone(proof);mutate(copy);assert.throws(()=>reconcileCellContinuationE1(p,{proof:copy}));}
});
