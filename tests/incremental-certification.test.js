import test from 'node:test';
import assert from 'node:assert/strict';
import {auditIdentities} from '../src/certification/identity.js';
import {buildIndex,digest,fingerprint,CHECK} from '../qa/certification/incremental-index.mjs';
import {macroCoverage} from '../qa/certification/macro-coverage.mjs';
const q={id:'op-1',area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level:'basico',bankVersion:3,prompt:'2 + 3',options:['4','5','6','7'],correct:1,explanation:'Suma dos y tres.'};
const deps=digest('oracle v1');
const receipt={id:q.id,check:CHECK,status:'VERIFIED_CHECK',content_hash:digest(q),check_hash:fingerprint(q),dependencies:deps,repository:'c2melendez/academia-paa-phuma',checkout:'1'.repeat(40),run_id:1,job_id:2,result:'success',evidence_kind:'E1_CI_EXECUTED_NUMERIC_CHECK'};
const run=(bank=[q],receipts=[receipt],d=deps)=>buildIndex(bank,auditIdentities(bank),receipts,d);
test('reuse only an applicable exact numeric subcheck; never promote semantic status',()=>{
 const a=run();
 assert.equal(a.counts.reuse_checks,1);assert.equal(a.counts.semantic_pass,0);
 assert.equal(a.entries[0].semantic_status,'REVIEW');assert.equal(a.entries[0].teacher_status,'NOT_REVIEWED');
 assert.equal(a.semanticPromotionAuthorized,false);
 const b=run([{...q,explanation:'Different feedback'}]);
 assert.notEqual(b.entries[0].content_hash,receipt.content_hash);
 assert.equal(b.counts.reuse_checks,1,'feedback does not affect numeric subcheck');
 assert.equal(b.entries[0].semantic_status,'REVIEW');
});
test('changes to key, stimulus, options, visual, level, or dependencies force revalidation',()=>{
 for(const patch of [{correct:0},{prompt:'2 + 4'},{options:['3','5','6','7']},{visual:{value:3}},{level:'avanzado'}]){
  assert.equal(run([{...q,...patch}]).counts.revalidate_checks,1);
 }
 assert.equal(run([q],[receipt],digest('changed oracle')).counts.revalidate_checks,1);
 assert.equal(run([q],[]).counts.execute_checks,1);
});
test('invalid receipts, cross-repo provenance, unknown IDs, duplicate IDs and false baseline rejected',()=>{
 for(const patch of [{repository:'other/repo'},{checkout:'bad'},{result:'failure'},{id:'unknown'},{check:'PASS_SEMANTIC'},{evidence_kind:'E2'},{run_id:0}]){
  assert.throws(()=>run([q],[{...receipt,...patch}]));
 }
 assert.throws(()=>run([q],[receipt,receipt]));
 assert.throws(()=>run([q,q],[]));
 const baseline=auditIdentities([q,{...q,id:'alias'}]);
 assert.throws(()=>buildIndex([q,{...q,id:'alias',prompt:'2+9'}],baseline,[],deps));
});
test('queue is deterministic; collisions and cosmetic aliases take priority',()=>{
 const bank=[q,{...q,id:'alias',reusedBasic:true},{...q,id:'distinct',prompt:'4-1'}];
 const a=run(bank),b=run(bank);
 assert.deepEqual(a,b);assert.equal(a.counts.collision_ids,2);
 assert.deepEqual(a.next.ids,['alias','op-1']);
 assert.equal(a.counts.review,3);
 assert.ok(a.entries[0].reasons.includes('COSMETIC_REFRAME'));
});

test('macro projects all inventory strata, does not infer target from 120',()=>{
 const bank=[q,{...q,id:'alias',reusedBasic:true},{...q,id:'another',level:'avanzado',prompt:'4-1'}];
 const a=run(bank),m=macroCoverage(a.entries,[{level:'basico',forms:1,distinctQuestions:120,block:null}]);
 assert.equal(m.inventory,3);assert.equal(m.approved_bank_target,null);assert.equal(m.global_completion,null);assert.equal(m.semantic_pass,0);assert.equal(m.review,3);
 assert.equal(m.strata.length,2);assert.equal(m.strata.reduce((n,s)=>n+s.collision_ids,0),2);assert.equal(m.strata.reduce((n,s)=>n+s.numeric_reuse,0),1);
});
test('macro rejects duplicated ID, unsupported promotion and invalid form count',()=>{
 const e=run().entries[0];
 assert.throws(()=>macroCoverage([e,e],[]));
 assert.throws(()=>macroCoverage([{...e,semantic_status:'PASS_SEMANTIC'}],[]));
 assert.throws(()=>macroCoverage([e],[{level:'basico',forms:2,distinctQuestions:120}]));
});


// DEP-04: exercise the real 18-row ledger, without rerunning its oracle.
import {readFileSync} from 'node:fs';
import {BANK} from '../data/questionBank.js';
import {checkDependencies} from '../qa/certification/check-provenance.mjs';
import {reviewNumericReceiptSources,projectDossiers} from '../qa/certification/adjudication-current.mjs';
import {simBatches} from '../qa/certification/production-batches.mjs';
const nativeReceiptRows=()=>JSON.parse(readFileSync(new URL('../qa/certification/verified-checks.json',import.meta.url))).receipts;
const numericNativeFixture=()=>{
 const receipts=nativeReceiptRows(),ids=new Set(receipts.map(r=>r.id));
 const bank=BANK.filter(q=>ids.has(q.id)),dependencies=checkDependencies();
 assert.equal(bank.length,receipts.length);
 const index=buildIndex(bank,auditIdentities(bank),receipts,dependencies);
 return {receipts,bank,dependencies,index};
};
test('STEM-05 exact historical source review preserves the 18 numeric subchecks, never new semantic acceptance',()=>{
 const {receipts,index}=numericNativeFixture();
 const reviewed=reviewNumericReceiptSources(index,receipts);
 assert.equal(reviewed.counts.reuse_checks,18);
 assert.equal(reviewed.native_numeric_source_review.counts.PRESERVE_LEGACY_PARTIAL_B,18);
 assert.deepEqual(reviewed.entries,index.entries);
 assert.equal(reviewed.counts.semantic_pass,0);
 assert.equal(reviewed.native_numeric_source_review.reuse_authorized,false);
 assert.equal(reviewed.native_numeric_source_review.dispatch_authorized,false);
});
test('STEM-05 forged successful-looking source is isolated by ID in the real native dossier and batch consumers',()=>{
 const {receipts,bank,dependencies}=numericNativeFixture(),id=receipts[0].id;
 const altered=receipts.map(r=>r.id===id?{...r,run_id:r.run_id+1}:r);
 const index=buildIndex(bank,auditIdentities(bank),altered,dependencies);
 assert.equal(index.counts.reuse_checks,18,'historical shape check alone is insufficient');
 const reviewed=reviewNumericReceiptSources(index,altered);
 assert.equal(reviewed.counts.reuse_checks,17);
 assert.equal(reviewed.counts.revalidate_checks,1);
 assert.equal(reviewed.native_numeric_source_review.counts.REVIEW_UNAUTHENTICATED_SOURCE,1);
 assert.equal(reviewed.entries.find(e=>e.id===id).technical_check,'REVALIDATE_CHECK');
 assert.ok(reviewed.entries.find(e=>e.id===id).reasons.includes('RECEIPT_SOURCE_UNREVIEWED'));
 assert.deepEqual(reviewed.entries.filter(e=>e.id!==id),index.entries.filter(e=>e.id!==id));
 const dossiers=projectDossiers(reviewed,bank,altered,dependencies);
 assert.deepEqual(dossiers.records.find(r=>r.id===id).stale_criteria,['B']);
 const batches=simBatches(reviewed,dossiers,bank);
 assert.equal(batches.unique_ids,18);assert.equal(batches.new_pass,0);
 const task=batches.batches.find(b=>b.items.some(q=>q.id===id));
 assert.ok(['REVALIDATE','RESOLVE_BLOCKERS','REPAIR'].includes(task.stage));
 assert.notEqual(task.stage,'SUBMIT_NATIVE_ADJUDICATION');
});
test('STEM-05 reviewed source does not erase current dependency drift or a changed receipt',()=>{
 const {receipts,bank}=numericNativeFixture();
 const index=buildIndex(bank,auditIdentities(bank),receipts,digest('different dependencies'));
 const reviewed=reviewNumericReceiptSources(index,receipts);
 assert.equal(reviewed.counts.reuse_checks,0);
 assert.equal(reviewed.counts.revalidate_checks,18);
 assert.equal(reviewed.native_numeric_source_review.counts.REVIEW_CURRENT_IMPACT,18);
 const altered=receipts.map((r,i)=>i===0?{...r,content_hash:'f'.repeat(64)}:r);
 const x=reviewNumericReceiptSources(index,altered);
 assert.equal(x.native_numeric_source_review.counts.REVIEW_UNAUTHENTICATED_SOURCE,1);
 assert.equal(x.counts.revalidate_checks,18);
 assert.throws(()=>reviewNumericReceiptSources(index,[...receipts,receipts[0]]),/Duplicate/);
});
