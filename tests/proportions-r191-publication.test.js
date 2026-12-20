import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BANK} from '../data/questionBank.js';
import {activateReviewedR128,readActivation,reconcileR128Publication} from '../qa/certification/r128-admission.mjs';
import {prepareProportions} from '../qa/certification/proportions-r183-admission.mjs';
import {reconcileProportionsPublication} from '../qa/certification/proportions-r191-publication.mjs';
const receipt=()=>JSON.parse(readFileSync('qa/certification/evidence/ADM-R191-proportions-publication.json'));
const bank=()=>[...BANK,...activateReviewedR128(readActivation()).map(r=>r.live),...prepareProportions().records.map(r=>r.live)];
test('R191 native admission reconciles 150 published Proporciones and preserves 150 R128',()=>{
 const b=bank(),old=reconcileR128Publication(readActivation(),b),r=reconcileProportionsPublication(b);
 assert.equal(r.semantic_pass,150);assert.equal(old.semantic_pass,150);assert.equal(new Set([...old.records,...r.records].map(q=>q.id)).size,300);
 assert.ok(r.records.every(q=>q.semantic_status==='PASS_SEMANTIC'&&q.teacher_status==='PENDING'&&q.empirical_status==='NOT_RUN'));
 assert.equal(reconcileProportionsPublication(b,{receipt:null}).semantic_pass,0);
 console.log('ADM_R191_REGISTERED '+JSON.stringify({proportions:r.semantic_pass,operations:old.semantic_pass,total:300,inventory:b.length}));
});
test('R191 rejects wrong published SHA, stale dependency, partial browser coverage and changed payload',()=>{
 const b=bank();for(const change of [r=>r.ci.checkout='0'.repeat(40),r=>r.git_blob_dependencies['scripts/build.mjs']='0'.repeat(40),r=>r.records[0].study_paths=3,r=>r.records.pop()]){const r=receipt();change(r);assert.throws(()=>reconcileProportionsPublication(b,{receipt:r}));}
 const m=b.map(q=>q.id===receipt().records[0].id?{...q,prompt:q.prompt+' alteración'}:q);assert.throws(()=>reconcileProportionsPublication(m));
});

test('R191 retains only the exact historical build after excluding Cell candidates; unrelated drift fails closed',()=>{
 const b=bank(),actual=readFileSync('scripts/build.mjs');
 assert.equal(reconcileProportionsPublication(b).semantic_pass,150);
 assert.throws(()=>reconcileProportionsPublication(b,{read:p=>p==='scripts/build.mjs'?Buffer.concat([actual,Buffer.from('\n// unrelated drift')]):readFileSync(p)}),/stale publication dependency scripts\/build\.mjs/);
});

test('Proporciones rejects shared bank drift including the added Study import',()=>{
 for(const changed of ['data/questionBank.js','data/ideaPrincipalStudyBank.js','qa/certification/r128-admission.mjs']){
  const read=path=>path===changed?Buffer.from('unexpected change'):readFileSync(path);
  assert.throws(()=>prepareProportions({read}),/stale dependency/);
 }
 const prior=receipt();
 prior.git_blob_dependencies['data/questionBank.js']='0'.repeat(40);
 assert.throws(()=>reconcileProportionsPublication(bank(),{receipt:prior}),/stale publication dependency/);
});

import {checkBilateralInventory} from '../scripts/adm-r172-proportions-ceg.mjs';
test('bilateral screens include current additions and reject losses and same-size substitutions',()=>{
 const full=bank(),prior=full.slice(0,BANK.length+150);
 checkBilateralInventory(prior);
 checkBilateralInventory(full,true);
 for(const i of [0,BANK.findIndex(q=>q.id.startsWith('idea-principal-study-')),BANK.length,full.length-1]){
  assert.ok(i>=0);
  assert.throws(()=>checkBilateralInventory(full.with(i,{id:'substitute'}),true));
  assert.throws(()=>checkBilateralInventory(full.toSpliced(i,1),true));
 }
 assert.throws(()=>checkBilateralInventory(full.with(0,full[1]),true),/duplicate/);
});

test('the R184 browser cohort still rejects unreviewed changes to the runner',()=>{
 const read=path=>path==='scripts/audit-adm-r184-published-browser.mjs'?Buffer.concat([readFileSync(path),Buffer.from('// drift')]):readFileSync(path);
 assert.throws(()=>reconcileProportionsPublication(bank(),{read}),/stale publication dependency/);
});
