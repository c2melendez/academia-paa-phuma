import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reviewExclusiveOperations,prepareExclusivePublication} from '../qa/certification/exclusive-operations-admission.mjs';
import {prepareContractualPlan} from '../src/certification/contractualExam.js';
import {operationsExamCandidates} from '../data/operationsExamCandidates.js';
const contract=JSON.parse(readFileSync('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json'));
const receipt=()=>JSON.parse(readFileSync('qa/certification/evidence/ADM-OPERATIONS-exclusive-route-receipt.json'));
const admission=()=>JSON.parse(readFileSync('qa/certification/evidence/ADM-MAT-ARIT-01-simulacro-native-admissions.json'));
test('24 individual A-H dossiers complete; projection excludes lifecycle metadata; activation gate independent',async()=>{
 const d=reviewExclusiveOperations(),p=prepareExclusivePublication();
 assert.equal(d.records.length,24);assert.equal(d.new_pass,0);assert.equal(p.bank.length,24);assert.equal(p.semantic_pass,admission().publication?24:0);assert.equal(p.admissions.length,p.semantic_pass);
 for(const r of d.records){assert.equal(r.oracle_status,'VERIFIED');assert.equal(r.decision,'SUBMIT_NATIVE_ADJUDICATION');assert.ok([... 'ABCDEFGH'].every(k=>r.criteria[k].score>=3));assert.equal(r.semantic_status,'REVIEW');assert.ok(!r.live.candidateOnly&&!r.live.reviewStatus&&!r.live.semantic_status);}
 await assert.rejects(()=>prepareContractualPlan(p.bank,contract,p.admissions),/Déficit/);
 console.log('ADM_EXCLUSIVE_LOCAL_REVIEW '+JSON.stringify({dossiers:24,criteria_complete:24,pending_publication:24-p.semantic_pass,semantic_pass:p.semantic_pass}));
});
test('receipt mismatch, missing decision, wrong role, mutation and unexpected identity signal fail closed',()=>{
 const r=receipt();r.browser.records.pop();assert.throws(()=>reviewExclusiveOperations({receipt:r}),/Incomplete H cohort/);
 const h=receipt();h.browser.records[0].visible_sha='0'.repeat(64);assert.throws(()=>reviewExclusiveOperations({receipt:h}),/H identity mismatch/);
 const g=receipt();g.bilateral.summary.game_sim.exact=1;assert.throws(()=>reviewExclusiveOperations({receipt:g}),/Identity signal/);
 const a=admission();a.records.pop();assert.throws(()=>prepareExclusivePublication({admission:a}),/Incomplete decisions/);
 const m=admission();m.records[0].bank_role='estudio';assert.throws(()=>prepareExclusivePublication({admission:m}),/Invalid individual decision/);
 const bank=structuredClone(operationsExamCandidates);bank[0].correct=0;assert.throws(()=>reviewExclusiveOperations({bank}),/identity mismatch/);
 assert.throws(()=>reviewExclusiveOperations({reader:p=>p==='src/certification/exclusiveController.js'?Buffer.from('changed'):readFileSync(p)}),/Stale H\/G dependency/);
});

test('native publication receipt rejects changed material dependencies and mismatched identity',()=>{
 const a=admission();
 assert.ok(a.publication,'production receipt must exist for this cohort');
 const p=prepareExclusivePublication({admission:a});
 assert.equal(p.admissions.length,24);
 assert.ok(p.admissions.every(r=>r.semantic_status==='PASS_SEMANTIC'&&r.oracle_status==='VERIFIED'&&r.publication.checkout===a.publication.checkout));
 const bad=structuredClone(a);bad.publication.records[0].content_hash='0'.repeat(64);
 assert.throws(()=>prepareExclusivePublication({admission:bad}),/Published identity or adjudication mismatch/);
 const wrong=structuredClone(a);wrong.publication.render.checkout='0'.repeat(40);
 assert.throws(()=>prepareExclusivePublication({admission:wrong}),/Invalid publication provenance/);
 const stale=structuredClone(a);stale.publication.git_blob_dependencies['scripts/build-current.mjs']='0'.repeat(40);
 assert.throws(()=>prepareExclusivePublication({admission:stale}),/Stale publication dependency/);
});

import {exclusiveObservation} from '../qa/certification/exclusive-observation.mjs';
test('STEM exclusive observation exports only actual native admission IDs and hashes, never keys',()=>{
 const p=prepareExclusivePublication(),build={EXCLUSIVE_BANK:p.bank,EXCLUSIVE_ADMISSIONS:p.admissions},sha='1'.repeat(40);
 const r=exclusiveObservation(sha,build);
 assert.equal(r.semantic_pass,24);assert.equal(r.new_pass,0);assert.equal(r.full_exam_enabled,false);
 assert.ok(r.records.every(x=>x.semantic_status==='PASS_SEMANTIC'&&x.scores.B>=3&&x.bank_role==='simulacro'));
 assert.ok(r.records.every(x=>!('correct' in x)&&!('prompt' in x)&&!('criteria' in x)&&!('live' in x)));
 assert.throws(()=>exclusiveObservation(sha,{...build,EXCLUSIVE_ADMISSIONS:[]}),/deep-equal/);
 const changed=structuredClone(build);changed.EXCLUSIVE_BANK[0].correct=(changed.EXCLUSIVE_BANK[0].correct+1)%4;
 assert.throws(()=>exclusiveObservation(sha,changed),/deep-equal/);
});

import {studyObservation} from '../qa/certification/exclusive-observation.mjs';
import {prepareStudyC09Publication} from '../qa/certification/operations-study-c09-admission.mjs';
import {activateReviewedR128,readActivation,reconcileR128Publication} from '../qa/certification/r128-admission.mjs';
import {BANK} from '../data/questionBank.js';
test('DEP-08: current Study observation counts retained and admitted successors, never held IDs',()=>{
 const sha='1'.repeat(40),p=prepareStudyC09Publication(),sim=prepareExclusivePublication();
 const legacy=reconcileR128Publication(readActivation(),[...BANK,...activateReviewedR128(readActivation()).map(r=>r.live)]);
 const exclusive=exclusiveObservation(sha,{EXCLUSIVE_BANK:sim.bank,EXCLUSIVE_ADMISSIONS:sim.admissions});
 const r=studyObservation(sha,p.bank,legacy,exclusive,p);
 assert.equal(r.inventory,150);assert.equal(r.semantic_pass,150);assert.equal(r.retained,105);assert.equal(r.successors,45);assert.equal(r.held,45);
 assert.equal(r.new_pass,0);assert.equal(r.exclusive_union_verified,false);
 assert.ok(r.records.every(q=>q.bank_role==='estudio'&&!r.held_ids.includes(q.id)&&!('correct' in q)&&!('prompt' in q)&&!('criteria' in q)));
 const pending={...p,admissions:[],active_study_semantic_pass:105};
 assert.equal(studyObservation(sha,p.bank,legacy,exclusive,pending).semantic_pass,105);
 const changed=structuredClone(p.bank);changed[0].correct=(changed[0].correct+1)%4;
 assert.throws(()=>studyObservation(sha,changed,legacy,exclusive,p),/Study build differs/);
 assert.throws(()=>studyObservation(sha,p.bank,legacy,{...exclusive,checkout:'2'.repeat(40)},p));
 const overlap={...exclusive,records:[...exclusive.records,{id:p.bank[0].id}]};
 assert.throws(()=>studyObservation(sha,p.bank,legacy,overlap,p),/Sim overlap/);
 const bad=structuredClone(legacy);bad.records[0].content_hash='0'.repeat(64);
 assert.throws(()=>studyObservation(sha,p.bank,bad,exclusive,p),/Historical Study identity mismatch/);
});
