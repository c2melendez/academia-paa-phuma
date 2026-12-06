import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareCellPublication,observeCellPublication} from '../scripts/publish-cell-exclusive.mjs';
import {prepareContractualPlan} from '../src/certification/contractualExam.js';
const contract=JSON.parse(readFileSync('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json'));
const receipt=JSON.parse(readFileSync('qa/certification/evidence/ADM-cell-current-pair-equivalence.json'));
test('Cell partial publication adds nine E1-certified payloads and preserves Operations eligibility',async()=>{
 const p=prepareCellPublication(),build={CONTRACT:contract,EXCLUSIVE_BANK:p.bank,EXCLUSIVE_ADMISSIONS:p.admissions};
 const r=observeCellPublication(build,p);
 assert.equal(r.inventory,33);assert.equal(r.operations_certified,24);assert.equal(r.cell_pending,0);assert.equal(r.cell_semantic_pass,9);
 assert.equal(r.records.length,9);assert.equal(new Set(r.records.map(x=>x.id)).size,9);
 assert.deepEqual(p.bank.slice(0,24),p.old.bank);assert.deepEqual(p.admissions.slice(0,24),p.old.admissions);assert.equal(p.admissions.length,33);
 assert.ok(p.cell.held.every(x=>!p.bank.some(q=>q.id===x.id)));
 assert.ok(r.records.every(x=>!x.publication_pending&&x.semantic_status==='PASS_SEMANTIC'&&x.oracle_status==='VERIFIED'));
 await assert.rejects(()=>prepareContractualPlan(p.bank,contract,p.admissions),/Déficit/);
});
test('reject drifted pair receipt, held payload, mutated content or forged eligibility',()=>{
 for(const mutate of [r=>r.proof.current_play_checkout='0'.repeat(40),r=>r.proof.visible_export_sha256='0'.repeat(64),r=>r.pins['scripts/build.mjs']='0'.repeat(40),r=>r.artifact=1]){
  const x=structuredClone(receipt);mutate(x);assert.throws(()=>prepareCellPublication({receipt:x}));
 }
 const p=prepareCellPublication(),build={CONTRACT:contract,EXCLUSIVE_BANK:p.bank,EXCLUSIVE_ADMISSIONS:p.admissions};
 for(const mutate of [b=>b.EXCLUSIVE_BANK.pop(),b=>b.EXCLUSIVE_BANK[24].correct=(b.EXCLUSIVE_BANK[24].correct+1)%4,b=>b.EXCLUSIVE_ADMISSIONS.push({id:b.EXCLUSIVE_BANK[24].id,semantic_status:'PASS_SEMANTIC'})]){
  const x=structuredClone(build);mutate(x);assert.throws(()=>observeCellPublication(x,p));
 }
});

const proof=JSON.parse(readFileSync('qa/certification/evidence/ADM-NATURALES-01-simulacro-publication-e1.json'));
test('E1 rejects missing identity, wrong SHA, failed CI, nonlive Render, stale dependency and premature full exam',()=>{
 for(const mutate of [p=>p.records.pop(),p=>p.records[0].content_hash='0'.repeat(64),p=>p.ci.checkout='0'.repeat(40),p=>p.ci.conclusion='failure',p=>p.render.status='build_in_progress',p=>p.git_blob_dependencies['package.json']='0'.repeat(40),p=>p.full_exam_enabled=true]){
  const x=structuredClone(proof);mutate(x);assert.throws(()=>prepareCellPublication({proof:x}));
 }
});
