import {spawn} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
const specs=[
 {lane:'matematicas',script:'audit-adm-r88-browser.mjs',file:'adm-r88-browser-h.json',port:4173,ids:18},
 {lane:'espanol',script:'audit-adm-r92-browser.mjs',file:'adm-r92-browser-h.json',port:4174,ids:20},
 {lane:'naturales',script:'audit-adm-r94-browser.mjs',file:'adm-r94-browser-h.json',port:4175,ids:12}
];
async function execute(s){
 const start=performance.now();
 const exit=await new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,['scripts/'+s.script],{env:{...process.env,PORT:String(s.port)},stdio:'inherit'});
  child.once('error',reject);child.once('close',(code,signal)=>resolve({code,signal}));
 });
 assert.equal(exit.code,0,s.lane+' '+JSON.stringify(exit));
 const report=JSON.parse(readFileSync('reports/'+s.file,'utf8'));
 assert.equal(report.checkout,process.env.GITHUB_SHA);
 assert.equal(String(report.run_id),String(process.env.GITHUB_RUN_ID));
 assert.equal(report.records.length,s.ids);
 assert.equal(new Set(report.records.map(x=>x.id)).size,s.ids);
 assert.ok(report.records.every(x=>x.study_paths===4&&x.exam_review_paths===4&&x.semantic_status==='REVIEW'));
 return {lane:s.lane,ids:s.ids,paths:s.ids*8,seconds:(performance.now()-start)/1000};
}
const start=performance.now(),queue=[...specs],results=[],errors=[];
async function worker(){while(queue.length){const s=queue.shift();try{const r=await execute(s);results.push(r);console.log('ADM_R98_LANE '+JSON.stringify(r));}catch(e){errors.push({lane:s.lane,error:String(e)});console.error('ADM_R98_FAILURE '+JSON.stringify(errors.at(-1)));}}}
await Promise.all([worker(),worker()]);
console.log('ADM_R98_SUMMARY '+JSON.stringify({results,errors,seconds:(performance.now()-start)/1000,paths:results.reduce((n,r)=>n+r.paths,0),installations:1,semantic_pass:0}));
assert.deepEqual(errors,[]);assert.equal(results.length,3);assert.equal(results.reduce((n,r)=>n+r.paths,0),400);
