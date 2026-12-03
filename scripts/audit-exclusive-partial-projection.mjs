// Verify actual build bytes against reviewed exact payload, never synthetic records.
import assert from 'node:assert/strict';
import {EXCLUSIVE_BANK,EXCLUSIVE_ADMISSIONS,CONTRACT} from '../dist/data/contractualPublished.js';
import {prepareExclusivePublication} from '../qa/certification/exclusive-operations-admission.mjs';
import {contentDigest,prepareContractualPlan} from '../src/certification/contractualExam.js';
const p=prepareExclusivePublication();
assert.deepEqual(EXCLUSIVE_BANK,p.bank);assert.deepEqual(EXCLUSIVE_ADMISSIONS,p.admissions);assert.equal(EXCLUSIVE_BANK.length,24);
await assert.rejects(()=>prepareContractualPlan(EXCLUSIVE_BANK,CONTRACT,EXCLUSIVE_ADMISSIONS),/Déficit/);
for(const q of EXCLUSIVE_BANK)console.log('ADM_EXCLUSIVE_PUBLISHED_ID '+JSON.stringify({id:q.id,content_hash:await contentDigest(q),level:q.level,bank_role:q.bankRole}));
console.log('ADM_EXCLUSIVE_PARTIAL_PROJECTION '+JSON.stringify({bank:24,eligible:p.admissions.length,full_exam_enabled:false,new_pass:0}));
