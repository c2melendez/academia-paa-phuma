// Execute every alternative in Study and Exam/review for all 150 exact
// R169 candidates using the existing production UI test. No production activation.
import {cpSync,mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,extname,sep} from 'node:path';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {proportionsR169Candidates as cohort} from '../data/proportionsR169Candidates.js';
import {digest} from '../qa/certification/incremental-index.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex'),root=process.cwd();
const temp=mkdtempSync(join(tmpdir(),'adm-r176-'));
const source=readFileSync('scripts/audit-adm-r92-browser.mjs','utf8');
const replace=(s,from,to)=>{assert.equal(s.split(from).length,2,'unexpected source fragment '+from);return s.replace(from,to);};
const levels=['basico','intermedio','avanzado'];
assert.equal(cohort.length,150);
assert.equal(new Set([...BANK,...cohort].map(x=>x.id)).size,BANK.length+150);
const reports=[],failures=[],queue=[...levels];
// Reuse the working R146 architecture: one parent-owned, ephemeral loopback
// listener serves the exact isolated candidate projection to both workers.
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8'};
const server=createServer(async(req,res)=>{try{const target=resolve(temp,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(target!==temp&&!target.startsWith(temp+sep))throw Error('outside projection');let file=target;try{if((await stat(file)).isDirectory())file=join(file,'index.html')}catch{file=join(temp,'index.html')}const body=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(body)}catch{res.writeHead(404);res.end('Not Found')}});
try{
 for(const name of ['data','src','scripts','index.html','package.json'])cpSync(resolve(root,name),join(temp,name),{recursive:true});
 const path=join(temp,'data/questionBank.js');
 let bank=readFileSync(path,'utf8');
 bank=replace(bank,'export const BANK=[','const PREDECESSOR_BANK=[');
 bank=replace(bank,'export function coverage(){','export const BANK=[...PREDECESSOR_BANK,...proportionsR169Candidates];\nexport function coverage(){');
 writeFileSync(path,'import {proportionsR169Candidates} from "./proportionsR169Candidates.js";\n'+bank);
 let runner=replace(source,"q.editorialRevision==='ADM-R92'","q.candidateOnly===true&&q.id.startsWith('adm-r169-proporciones-')&&q.level===process.env.ADM_R176_LEVEL");
 runner=replace(runner,"const server=spawn(process.execPath,['scripts/dev.mjs'],{stdio:'inherit'});","const server={kill(){}}; // parent owns listener");
 runner=replace(runner," for(let i=0;i<50;i++){try{if((await fetch(base)).ok)break}catch{}if(i===49)throw Error('server not ready');await new Promise(r=>setTimeout(r,200))}"," const probe=await fetch(base,{signal:AbortSignal.timeout(5000)});if(!probe.ok)throw Error('shared server HTTP '+probe.status);await probe.arrayBuffer();");
 runner=replace(runner,'assert.equal(cohort.length,20)','assert.equal(cohort.length,50)');
 runner=replace(runner,'assert.equal(records.length,20)','assert.equal(records.length,50)');
 runner=replace(runner,'SIM_R92_H_ID ','ADM_R176_H_ID ');
 runner=replace(runner,"'reports/adm-r92-browser-h.json'","'reports/adm-r176-'+process.env.ADM_R176_LEVEL+'.json'");
 runner=replace(runner,'ids:20,study_paths:80,exam_review_paths:80','ids:50,study_paths:200,exam_review_paths:200');
 writeFileSync(join(temp,'scripts/audit-adm-r176-browser.mjs'),runner);
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const port=server.address().port;const probe=await fetch('http://127.0.0.1:'+port,{signal:AbortSignal.timeout(5000)});assert.ok(probe.ok);await probe.arrayBuffer();
 async function worker(){
  while(queue.length){
   const level=queue.shift();
   try{
    const result=await new Promise((resolve,reject)=>{
     const child=spawn(process.execPath,['scripts/audit-adm-r176-browser.mjs'],{cwd:temp,env:{...process.env,PORT:String(port),ADM_R176_LEVEL:level},stdio:'inherit'});
     child.once('error',reject);child.once('close',(code,signal)=>resolve({code,signal}));
    });
    assert.equal(result.code,0,JSON.stringify({level,...result}));
    const report=JSON.parse(readFileSync(join(temp,'reports/adm-r176-'+level+'.json'),'utf8'));
    assert.equal(report.checkout,process.env.GITHUB_SHA??null);
    assert.equal(String(report.run_id),String(process.env.GITHUB_RUN_ID??null));
    assert.equal(report.records.length,50);
    const expected=new Map(cohort.filter(q=>q.level===level).map(q=>[q.id,q]));
    assert.equal(new Set(report.records.map(r=>r.id)).size,50);
    for(const r of report.records){const q=expected.get(r.id);assert.ok(q);assert.equal(r.content_hash,hash(JSON.stringify(q)));assert.equal(r.study_paths,4);assert.equal(r.exam_review_paths,4);assert.equal(r.semantic_status,'REVIEW');r.canonical_content_hash=digest(q);}
    reports.push({level,records:report.records});
   }catch(e){failures.push({level,error:String(e)});}
  }
 }
 // Two workers share one listener; browser storage remains isolated per page.
 await Promise.all([worker(),worker()]);
 const records=reports.flatMap(r=>r.records).sort((a,b)=>a.id.localeCompare(b.id));
 mkdirSync('reports',{recursive:true});
 writeFileSync('reports/adm-r176-browser-h.json',JSON.stringify({authority:'ISOLATED_CANDIDATE_BROWSER_NO_PASS_NO_ACTIVATION',checkout:process.env.GITHUB_SHA??null,run_id:process.env.GITHUB_RUN_ID??null,source_runner_sha256:hash(source),derived_runner_sha256:hash(runner),records,failures,summary:{ids:records.length,study_paths:records.reduce((n,r)=>n+r.study_paths,0),exam_review_paths:records.reduce((n,r)=>n+r.exam_review_paths,0),new_pass:0},limits:'Exact candidate projection; Chromium DOM and keyboard only, not screen reader or production activation.'},null,2)+'\n');
 console.log('ADM_R176_SUMMARY '+JSON.stringify({ids:records.length,paths:records.length*8,workers:2,failures,new_pass:0}));
 assert.deepEqual(failures,[]);assert.equal(records.length,150);assert.equal(new Set(records.map(r=>r.id)).size,150);
}finally{if(server.listening){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}rmSync(temp,{recursive:true,force:true});}
