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
