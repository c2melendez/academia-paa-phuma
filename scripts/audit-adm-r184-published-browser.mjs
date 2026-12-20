// Reuse the full browser cohort against exact production dist (not a synthetic bank).
import {cpSync,mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {extname,sep} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=process.cwd(),temp=mkdtempSync(join(tmpdir(),'adm-r184-')),levels=['basico','intermedio','avanzado'];
const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b);};
const original=readFileSync('scripts/audit-adm-r92-browser.mjs','utf8');
const rows=JSON.parse(readFileSync('reports/adm-r184-live-projection.json','utf8')).ids;
const results=[],failures=[],queue=[...levels];
// One loopback listener owned by the parent; kernel selects a free port atomically.
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8'};
const server=createServer(async(req,res)=>{try{const target=resolve(temp,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(target!==temp&&!target.startsWith(temp+sep))throw Error('outside build');let file=target;try{if((await stat(file)).isDirectory())file=join(file,'index.html')}catch{file=join(temp,'index.html')}const body=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(body)}catch{res.writeHead(404);res.end('Not Found')}});
try{
 cpSync(resolve('dist'),temp,{recursive:true});
 for(const name of ['scripts','package.json'])cpSync(resolve(root,name),join(temp,name),{recursive:true});
 let runner=replace(original,"q.editorialRevision==='ADM-R92'","q.id.startsWith('adm-r169-proporciones-')&&q.level===process.env.ADM_R184_LEVEL&&!q.candidateOnly");
 runner=replace(runner,'assert.equal(cohort.length,20)','assert.equal(cohort.length,50)');
 runner=replace(runner,"const server=spawn(process.execPath,['scripts/dev.mjs'],{stdio:'inherit'});","const server={kill(){}}; // parent owns the shared listener");
 runner=replace(runner," for(let i=0;i<50;i++){try{if((await fetch(base)).ok)break}catch{}if(i===49)throw Error('server not ready');await new Promise(r=>setTimeout(r,200))}"," const probe=await fetch(base,{signal:AbortSignal.timeout(5000)});if(!probe.ok)throw Error('shared server HTTP '+probe.status);await probe.arrayBuffer();");
 runner=replace(runner,'assert.equal(records.length,20)','assert.equal(records.length,50)');
 runner=replace(runner,'SIM_R92_H_ID ','ADM_R184_H_ID ');
 runner=replace(runner,"'reports/adm-r92-browser-h.json'","'reports/adm-r184-'+process.env.ADM_R184_LEVEL+'.json'");
 runner=replace(runner,'ids:20,study_paths:80,exam_review_paths:80','ids:50,study_paths:200,exam_review_paths:200');
 writeFileSync(join(temp,'scripts/audit-adm-r184-browser.mjs'),runner);
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const port=server.address().port;const probe=await fetch('http://127.0.0.1:'+port,{signal:AbortSignal.timeout(5000)});assert.ok(probe.ok);await probe.arrayBuffer();
 async function worker(){while(queue.length){const level=queue.shift();try{
 const result=await new Promise((resolve,reject)=>{const c=spawn(process.execPath,['scripts/audit-adm-r184-browser.mjs'],{cwd:temp,env:{...process.env,PORT:String(port),ADM_R184_LEVEL:level},stdio:'inherit'});c.once('error',reject);c.once('close',(code,signal)=>resolve({code,signal}));});
 assert.equal(result.code,0,JSON.stringify({level,...result}));const r=JSON.parse(readFileSync(join(temp,'reports/adm-r184-'+level+'.json'),'utf8'));assert.equal(r.records.length,50);assert.equal(r.checkout,process.env.GITHUB_SHA);assert.equal(String(r.run_id),String(process.env.GITHUB_RUN_ID));results.push(...r.records);
 }catch(e){failures.push({level,error:String(e)});}}}
 await Promise.all([worker(),worker()]);const all=results.sort((a,b)=>a.id.localeCompare(b.id));
 const {BANK,validateBank,nextStudy}=await import('../dist/data/questionBank.js');
 const {digest}=await import('../qa/certification/incremental-index.mjs');
 assert.deepEqual(validateBank(),[]);const {assertBilateralInventory}=await import('./adm-bilateral-inventory.mjs');
 assertBilateralInventory(BANK,300);assert.equal(new Set(BANK.map(q=>q.id)).size,BANK.length);
 const byId=new Map(BANK.map(q=>[q.id,q]));for(const r of rows){const q=byId.get(r.id);assert.ok(q&&!q.candidateOnly&&!q.reviewStatus);assert.equal(digest(q),r.live_content_hash);}
 for(const r of all){const q=byId.get(r.id);assert.equal(r.content_hash,createHash('sha256').update(JSON.stringify(q)).digest('hex'));assert.equal(r.study_paths,4);assert.equal(r.exam_review_paths,4);}
 for(const level of levels){const history=[],sessions=[];for(let i=0;i<5;i++){const batch=[];for(let j=0;j<10;j++){const p=nextStudy({area:'matematicas',topic:'Aritmética',subtopic:'Proporciones',level,history});assert.ok(p.question&&!p.recycled);history.push(p.question.id);batch.push(p.question);}assert.equal(new Set(batch.map(q=>q.familyId)).size,5);for(const q of batch)assert.equal(batch.filter(x=>x.familyId===q.familyId).length,2);sessions.push(batch.map(q=>q.id));}assert.equal(new Set(history).size,50);assert.equal(nextStudy({area:'matematicas',topic:'Aritmética',subtopic:'Proporciones',level,history}).exhausted,true);console.log('ADM_R184_STUDY '+JSON.stringify({level,forms:sessions.length,distinct:history.length,recycles:0}));}
 mkdirSync('reports',{recursive:true});writeFileSync('reports/adm-r184-published-browser.json',JSON.stringify({authority:'PRODUCTION_BUILD_BROWSER_NO_SEMANTIC_PASS',checkout:process.env.GITHUB_SHA,run_id:process.env.GITHUB_RUN_ID,records:all,failures,summary:{ids:all.length,paths:all.length*8,new_pass:0}},null,2)+'\n');
 assert.deepEqual(failures,[]);assert.equal(all.length,150);assert.equal(new Set(all.map(r=>r.id)).size,150);
 console.log('ADM_R184_PUBLISHED '+JSON.stringify({ids:all.length,paths:all.length*8,new_pass:0}));
}finally{if(server.listening){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}rmSync(temp,{recursive:true,force:true});}
