// Overlay only native reviewed partial bank; no fabricated admissions.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {prepareExclusivePublication} from '../qa/certification/exclusive-operations-admission.mjs';
export function publishReviewedExclusiveBank(root='dist'){
 const p=prepareExclusivePublication(),contract=JSON.parse(readFileSync('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json','utf8'));
 writeFileSync(join(root,'data/contractualPublished.js'),'export const CONTRACT='+JSON.stringify(contract)+';\nexport const EXCLUSIVE_BANK='+JSON.stringify(p.bank)+';\nexport const EXCLUSIVE_ADMISSIONS='+JSON.stringify(p.admissions)+';\n');
 console.log('ADM_EXCLUSIVE_PARTIAL_BUILD '+JSON.stringify({scope:'MAT-ARIT-01',published_candidates:p.bank.length,admissions:p.admissions.length,full_exam_enabled:false,new_pass:0}));
}
