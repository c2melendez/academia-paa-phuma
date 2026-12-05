import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareCellNativeAdjudication} from '../qa/certification/exclusive-cell-admission.mjs';
import {readNativeAdmissionSegment} from '../qa/certification/native-admission-segment.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {prepareExclusivePublication} from '../qa/certification/exclusive-operations-admission.mjs';
import {prepareContractualPlan} from '../src/certification/contractualExam.js';
const segment=readNativeAdmissionSegment('NATURALES-01','simulacro');
test('native Cell segment accepts nine exact A-H adjudications with publication and full exam blocked',async()=>{
 const p=prepareCellNativeAdjudication();
 assert.equal(p.records.length,9);assert.equal(p.held.length,9);
 assert.equal(p.partial_projection.length,9);assert.equal(p.semantic_pass,0);assert.deepEqual(p.admissions,[]);
 assert.equal(p.publication,null);assert.equal(p.full_exam_enabled,false);
 assert.ok(p.records.every(r=>r.semantic_status==='REVIEW'&&r.oracle_status==='VERIFIED'&&r.content_hash===digest(r.live)));
 assert.ok(p.partial_projection.every(q=>q.bankRole==='simulacro'&&!q.candidateOnly&&!q.reviewStatus));
 const old=prepareExclusivePublication(),contract=JSON.parse(readFileSync('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json'));
 const projected=[...old.bank,...p.partial_projection];
 assert.equal(projected.length,33);assert.equal(new Set(projected.map(q=>q.id)).size,33);
 await assert.rejects(()=>prepareContractualPlan(projected,contract,old.admissions),/Déficit/);
 for(const r of p.records)console.log('ADM_CELL_NATIVE_ACCEPTED_ID '+JSON.stringify({id:r.id,level:r.level,reviewed_content_hash:r.reviewed_content_hash,content_hash:r.content_hash,decision:r.decision,semantic_status:r.semantic_status,new_pass:0}));
 console.log('ADM_CELL_NATIVE_ACCEPTED '+JSON.stringify({accepted:9,held:9,partial_projection:9,operations_existing:old.semantic_pass,full_exam_enabled:false,semantic_pass:0,new_pass:0}));
});
test('native Cell admission rejects stale source, altered dossier, held replacement and premature publication',()=>{
 for(const change of [
  a=>a.source_h_blob='0'.repeat(40),a=>a.records[0].reviewed_content_hash='0'.repeat(64),
  a=>a.records[0].dossier.criteria.B.oracle_status='PENDING',
  a=>a.records[0].dossier.criteria.G.evidence.pop()&& (a.records[0].dossier.criteria.G.evidence=[]),
  a=>a.records[0].dossier.criteria.H.evidence[0].artifact=1,
  a=>a.records[0].id=a.held[0].id,a=>a.held.pop(),a=>a.publication={authority:'PASS'},a=>a.full_exam_enabled=true
 ]){
  const a=structuredClone(segment);change(a);assert.throws(()=>prepareCellNativeAdjudication({admission:a}));
 }
});
