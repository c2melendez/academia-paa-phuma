import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BANK} from '../data/questionBank.js';
import {activateReviewedR128,readActivation} from '../qa/certification/r128-admission.mjs';
import {prepareExclusivePublication} from '../qa/certification/exclusive-operations-admission.mjs';
import {reconcileOperationsStudyRole} from '../qa/certification/operations-study-role.mjs';
const bank=()=>[...BANK,...activateReviewedR128(readActivation()).map(r=>r.live)];
const receipt=()=>JSON.parse(readFileSync('qa/certification/evidence/ADM-MAT-ARIT-01-estudio-role-reconciliation.json'));
test('reconcile 150 real native Study records without new PASS or exclusive exam overlap',()=>{
 const r=reconcileOperationsStudyRole(bank());
 assert.equal(r.semantic_pass,150);assert.equal(r.new_pass,0);assert.equal(r.c09,'OPEN');
 assert.equal(new Set(r.records.map(x=>x.id)).size,150);
 assert.ok(r.records.every(x=>x.bank_role==='estudio'&&x.semantic_status==='PASS_SEMANTIC'));
 console.log('ADM_OPERATIONS_STUDY_ROLE '+JSON.stringify({scope:r.scope,semantic_pass:r.semantic_pass,capacity:r.capacity,new_pass:0,c09:r.c09}));
});
test('reject wrong checkout, missing historical item, and role overlap',()=>{
 const p=receipt();p.publication.render.checkout='0'.repeat(40);
 assert.throws(()=>reconcileOperationsStudyRole(bank(),{receipt:p}),/publication provenance/);
 const b=bank();b.pop();assert.throws(()=>reconcileOperationsStudyRole(b),/published payload mismatch/);
 const current=bank(),s=prepareExclusivePublication();s.bank[0]={...current.at(-1),bankRole:'simulacro'};
 assert.throws(()=>reconcileOperationsStudyRole(current,{exclusive:s}),/material overlap/);
});
