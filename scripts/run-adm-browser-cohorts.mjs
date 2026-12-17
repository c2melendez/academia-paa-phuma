import {spawn} from 'node:child_process';
import {readFileSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {BANK} from '../data/questionBank.js';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
export const specs=[
 {lane:'matematicas',script:'audit-adm-r88-browser.mjs',file:'adm-r88-browser-h.json',port:4173,ids:18},
 {lane:'espanol',script:'audit-adm-r92-browser.mjs',file:'adm-r92-browser-h.json',port:4174,ids:20},
 {lane:'naturales',script:'audit-adm-r94-browser.mjs',file:'adm-r94-browser-h.json',port:4175,ids:12}
];
const checks=['keyboard_enter_space','visible_text_feedback','focus_after_study','disabled_after_study','exam_no_key_display','aria_pressed_choice','review_text_status','per_option_feedback'];
// Bind each native child report to the exact source cohort; counts alone
// cannot prove coverage, and a prior attempt's file is not fresh execution.
export function expectedCohort(s,bank=BANK){
 const cohort=bank.filter(q=>s.lane==='matematicas'?q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Operaciones':
  s.lane==='espanol'?q.editorialRevision==='ADM-R92':
  s.lane==='naturales'?q.editorialRevision==='ADM-R94':false);
 assert.equal(cohort.length,s.ids,'unexpected native cohort cardinality');
 const expected=new Map(cohort.map(q=>[q.id,createHash('sha256').update(JSON.stringify(q)).digest('hex')]));
 assert.equal(expected.size,cohort.length,'duplicate native cohort ID');
 return expected;
}
export function validateCohortReport(s,report,expected,{checkout,runId}){
 assert.match(checkout??'',/^[a-f0-9]{40}$/,'missing checkout');
 assert.match(String(runId??''),/^[1-9][0-9]*$/,'missing run ID');
 assert.equal(report.authority,'BROWSER_SUBCHECK_NO_SEMANTIC_PASS');
 assert.equal(report.checkout,checkout);
 assert.equal(String(report.run_id),String(runId));
 assert.equal(report.records.length,expected.size);
 assert.equal(expected.size,s.ids);
 assert.equal(new Set(report.records.map(x=>x.id)).size,s.ids,'duplicate browser ID');
 assert.deepEqual(report.summary,{ids:s.ids,study_paths:s.ids*4,exam_review_paths:s.ids*4,new_pass:0});
 for(const row of report.records){
  assert.ok(expected.has(row.id),'unexpected browser cohort ID');
  assert.equal(row.content_hash,expected.get(row.id),'browser content identity mismatch');
  assert.equal(row.study_paths,4);assert.equal(row.exam_review_paths,4);
  assert.equal(row.semantic_status,'REVIEW');assert.equal(row.H_status,'BROWSER_SUBCHECK_EXECUTED');
  assert.deepEqual(row.checks,checks,'browser control coverage mismatch');
 }
 return {lane:s.lane,ids:s.ids,paths:s.ids*8};
}
async function execute(s){
 const start=performance.now(),expected=expectedCohort(s);
 const file='reports/'+s.file;
 // Each child owns one fixed output. Remove only that transient report before
 // launch; keep other cohort results and historical committed evidence intact.
 rmSync(file,{force:true});
 const exit=await new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,['scripts/'+s.script],{env:{...process.env,PORT:String(s.port)},stdio:'inherit'});
  child.once('error',reject);child.once('close',(code,signal)=>resolve({code,signal}));
 });
 assert.equal(exit.code,0,s.lane+' '+JSON.stringify(exit));
 const report=JSON.parse(readFileSync(file,'utf8'));
 return {...validateCohortReport(s,report,expected,{checkout:process.env.GITHUB_SHA,runId:process.env.GITHUB_RUN_ID}),
  seconds:(performance.now()-start)/1000};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
const start=performance.now(),queue=[...specs],results=[],errors=[];
async function worker(){while(queue.length){const s=queue.shift();try{const r=await execute(s);results.push(r);console.log('ADM_R98_LANE '+JSON.stringify(r));}catch(e){errors.push({lane:s.lane,error:String(e)});console.error('ADM_R98_FAILURE '+JSON.stringify(errors.at(-1)));}}}
await Promise.all([worker(),worker()]);
console.log('ADM_R98_SUMMARY '+JSON.stringify({results,errors,seconds:(performance.now()-start)/1000,paths:results.reduce((n,r)=>n+r.paths,0),installations:1,semantic_pass:0}));
assert.deepEqual(errors,[]);assert.equal(results.length,3);assert.equal(results.reduce((n,r)=>n+r.paths,0),400);


// Temporary targeted M2 recovery, after R98 releases its browser workers.
const {execFileSync}=await import('node:child_process');
const output='reports/adm-main-idea-contrast-browser.json';
rmSync(output,{force:true});
execFileSync(process.execPath,['scripts/audit-main-idea-repairs-browser.mjs','--contrast'],{stdio:'inherit',timeout:660000});
const bytes=readFileSync(output);
const h=JSON.parse(bytes);
assert.equal(h.checkout,process.env.GITHUB_SHA);
assert.equal(String(h.run_id),process.env.GITHUB_RUN_ID);
assert.deepEqual(h.summary,{ids:4,study_paths:16,exam_review_paths:16,new_pass:0});
for(const r of h.records)assert.deepEqual(r.checks,checks);
console.log('ADM_CONTRAST_RECEIPT '+JSON.stringify({checkout:h.checkout,run:h.run_id,attempt:process.env.GITHUB_RUN_ATTEMPT,
 sha256:createHash('sha256').update(bytes).digest('hex'),version:h.playwright_version,summary:h.summary,
 runner:h.runner_sha256,source:h.runner_source_sha256,projection:h.projection_sha256,candidates:h.candidates}));
}
