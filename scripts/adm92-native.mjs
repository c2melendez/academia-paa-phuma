import {prepareStudyC09Publication} from '../qa/certification/operations-study-c09-admission.mjs';
import {readActivation,reconcileR128Publication} from '../qa/certification/r128-admission.mjs';
import {reconcileProportionsPublication} from '../qa/certification/proportions-r191-publication.mjs';
import {reconcileProportionsStudyPages} from '../qa/certification/native-admission-segment-current.mjs';
import {prepareCellC09Pages,readCellC09PagesE1,reconcileCellC09PagesE1} from '../qa/certification/cell-c09-adjudication.mjs';
import {BANK as legacyBank} from '../dist/data/questionBank.js';
import {APPROVED_PROPORTIONS as original,PROPORTIONS_STUDY as study} from '../dist/data/approvedProportions.js';
import {CELL_STUDY_PUBLISHED as cell} from '../dist/data/cellStudyPublished.js';
import {EXCLUSIVE_ADMISSIONS as admissions,EXCLUSIVE_BANK as exclusiveBank} from '../dist/data/contractualPublished.js';
import {OPERATIONS_STUDY_PUBLISHED as operations} from '../dist/data/operationsStudyPublished.js';
import {digest} from '../qa/certification/incremental-index.mjs';
const op=prepareStudyC09Publication();
const old=reconcileR128Publication(readActivation(),legacyBank);
const historical=reconcileProportionsPublication(legacyBank);
const pr=reconcileProportionsStudyPages({original,study,historical,legacyBank,exclusiveBank});
const {receipt}=prepareCellC09Pages();
const proof=readCellC09PagesE1();
const ce=reconcileCellC09PagesE1(proof,{receipt,study:cell,exam:exclusiveBank.filter(q=>q.subtopic==='Célula')});
import assert from 'node:assert/strict';
import {prepareCellStudyNativeAdjudication} from '../qa/certification/cell-uni-current-study-dossiers.mjs';
import {attachCriterionEvidence,criterionImpact} from '../qa/certification/criterion-impact.mjs';
import {fingerprint} from '../qa/certification/incremental-index.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

// Native readers operate on the admitted version. Keep reviewed and live identities separate.
assert.equal(ce.status,'C09_CLOSED');
assert.equal(pr.semantic_pass,150);
assert.equal(op.active_study_semantic_pass,150);
const unique=rows=>{
 const map=new Map(rows.map(r=>[r.id,r]));
 assert.equal(map.size,rows.length);
 return map;
};
const groups=[
 [operations,unique([...old.records,...op.admissions])],
 [study,unique([...historical.records,...pr.admissions])],
 [exclusiveBank,unique(admissions)]
];
const evidence=[];
function check(row){
 assert.equal(row.oracle_status,'VERIFIED',row.id);
 for(const k of 'ABCDEFGH'){
   const c=row.criteria[k];
   assert([3,4].includes(c?.score),row.id+' '+k);
   if(c.status!==undefined)assert.equal(c.status,'ASSESSED_SUFFICIENT',row.id);
 }
 return Array.from('ABCDEFGH',k=>row.criteria[k].score).join('');
}
for(const [bank,rows] of groups)for(const q of bank){
 const row=rows.get(q.id);
 assert.equal(row?.content_hash,digest(q),q.id);
 assert.equal(row.semantic_status,'PASS_SEMANTIC',q.id);
 evidence.push({id:q.id,hash:digest(q),historical_scores:check(row)});
}
const prior=unique(prepareCellStudyNativeAdjudication().records);
const decisions=unique(receipt.decisions);
const published=unique(proof.rows);
for(const q of cell){
 const row=published.get(q.id);
 assert.equal(row.content_hash,digest(q),q.id);
 const decision=decisions.get(q.id)??prior.get(q.id);
 assert.equal(decision.reviewed_content_hash,row.reviewed_content_hash,q.id);
 assert.equal(decision.oracle_status,'VERIFIED');
 const scores=decision.criteria_scores??check(decision);
 assert.match(scores,/^[34]{8}$/);
 evidence.push({id:q.id,hash:digest(q),historical_scores:scores});
}
const bank=[...operations,...study,...exclusiveBank,...cell];
assert.equal(unique(evidence).size,516);
const index=bank.map(({id,area,topic,subtopic,level},i)=>({id,area,topic,subtopic,level,
 content_hash:digest(bank[i]),check_hash:fingerprint(bank[i])}));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const candidate=execFileSync('git',['apply','--numstat','qa/certification/adm92-preview.patch'],{encoding:'utf8'});
assert.deepEqual(candidate.trim().split('\n').map(line=>line.split('\t')[2]),['src/main.js']);
const main=readFileSync('src/main.js');
const patch=readFileSync('qa/certification/adm92-preview.patch');
const dependencies=Object.fromEntries(['src/format.mjs','src/notation.mjs','src/vendor/temml.mjs'].map(p=>[p,sha(readFileSync(p))]));
// Only plan the presentation delta. Never use this policy to grant an admission.
const policy=ui=>({dependencies:digest(evidence),
 criterion_dependencies:Object.fromEntries(Array.from('ABCDEFGH',k=>[k,k==='H'?['ui']:['content']])),
 dependency_hashes:{content:digest(index),ui}});
const base=policy(sha(main)),preview=policy(digest({base:sha(main),patch:sha(patch),dependencies}));
const plan=criterionImpact(attachCriterionEvidence(index,bank,preview),attachCriterionEvidence(index,bank,base),preview);
assert.equal(plan.records.length,516);
for(const r of plan.records){
 assert.equal(r.content_changed,false);
 assert.deepEqual(r.stale_criteria,['H']);
}
const observed=JSON.parse(readFileSync(0,'utf8'));
assert(digest(observed)===digest(evidence.map(r=>r.id).sort()),'Native/browser inventory mismatch');
console.log('ADM92_NATIVE_PAA',{historical:evidence.length,H:plan.stale_ids.length,new_pass:0});
