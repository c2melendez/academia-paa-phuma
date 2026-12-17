import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:net';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {withOutputLock,checkIsolation,checkResults,checkPort,specs,expectedCohort,validateCohortReport} from '../scripts/run-adm-browser-cohorts.mjs';
const checkout='a'.repeat(40),runId='123';
const checks=['keyboard_enter_space','visible_text_feedback','focus_after_study','disabled_after_study','exam_no_key_display','aria_pressed_choice','review_text_status','per_option_feedback'];
const fixture=s=>{
 const expected=expectedCohort(s);
 return {expected,report:{authority:'BROWSER_SUBCHECK_NO_SEMANTIC_PASS',checkout,run_id:runId,
  records:[...expected].map(([id,content_hash])=>({id,content_hash,study_paths:4,exam_review_paths:4,checks:[...checks],semantic_status:'REVIEW',H_status:'BROWSER_SUBCHECK_EXECUTED'})),
  summary:{ids:s.ids,study_paths:s.ids*4,exam_review_paths:s.ids*4,new_pass:0}}};
};
test('STEM-05: real source cohorts preserve all 400 required browser paths without semantic promotion',async()=>{
 checkIsolation(specs);
 for(const key of ['port','file','lane','script']){
  const plan=structuredClone(specs);plan[1][key]=plan[0][key];
  assert.throws(()=>checkIsolation(plan),/collision/);
 }
 const dir=mkdtempSync(join(tmpdir(),'r98-'));
 try{
  await withOutputLock(dir,()=>assert.rejects(withOutputLock(dir,()=>assert.fail()),{code:'EEXIST'}));
  await assert.rejects(withOutputLock(dir,()=>{throw Error('worker');}),/worker/);
  assert.equal(await withOutputLock(dir,()=>42),42);
 }finally{rmSync(dir,{recursive:true,force:true});}
 const busy=createServer();
 await new Promise((resolve,reject)=>busy.once('error',reject).listen(0,'0.0.0.0',resolve));
 try{await assert.rejects(checkPort(busy.address().port),{code:'EADDRINUSE'});}
 finally{await new Promise(resolve=>busy.close(resolve));}
 const results=[];
 let paths=0;const all=new Set();
 for(const s of specs){
  const {expected,report}=fixture(s);
  const observed=validateCohortReport(s,report,expected,{checkout,runId});
  results.push(observed);paths+=observed.paths;
  for(const id of expected.keys()){assert.ok(!all.has(id));all.add(id)}
 }
 checkResults([...results].reverse(),[]);
 assert.throws(()=>checkResults(results,[{error:'worker failed'}]));
 assert.throws(()=>checkResults(results.slice(1),[]));
 assert.throws(()=>checkResults(results.map(r=>({...r,lane:results[0].lane})),[]));
 assert.throws(()=>checkResults(results.map((r,i)=>({...r,paths:r.paths+[1,-1,0][i]})),[]));
 assert.equal(paths,400);assert.equal(all.size,50);
});
test('STEM-05: matching counts cannot conceal wrong IDs, stale hashes, missing controls or unbound runs',()=>{
 const s=specs[0],{expected,report}=fixture(s);
 const validate=r=>validateCohortReport(s,r,expected,{checkout,runId});
 for(const mutate of [
  r=>{r.records[0].id='unrelated-id'},r=>{r.records[0].id=r.records[1].id},
  r=>{r.records[0].content_hash='0'.repeat(64)},r=>{r.records[0].checks.pop()},
  r=>{r.records[0].H_status='MISSING'},r=>{r.records[0].study_paths=3},
  r=>{r.records[0].semantic_status='PASS_SEMANTIC'},r=>{r.summary.new_pass=1},
  r=>{r.authority='PASS'},r=>{r.checkout='b'.repeat(40)},r=>{r.run_id='124'},
  r=>{r.records.pop()}
 ]){
  const copy=structuredClone(report);mutate(copy);assert.throws(()=>validate(copy));
 }
 assert.throws(()=>validateCohortReport(s,report,expected,{checkout,runId:null}),/missing run ID/);
 assert.throws(()=>expectedCohort(s,[]),/unexpected native cohort cardinality/);
});
