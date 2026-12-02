// Reuse the full browser cohort against exact production dist (not a synthetic bank).
import {cpSync,mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=process.cwd(),temp=mkdtempSync(join(tmpdir(),'adm-r146-')),levels=['basico','intermedio','avanzado'];
const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b);};
const original=readFileSync('scripts/audit-adm-r92-browser.mjs','utf8');
const rows=JSON.parse(readFileSync('reports/adm-r146-live-projection.json','utf8')).ids;
const results=[],failures=[],queue=[...levels];
try{
 cpSync(resolve('dist'),temp,{recursive:true});
 for(const name of ['scripts','package.json'])cpSync(resolve(root,name),join(temp,name),{recursive:true});
 let runner=replace(original,"q.editorialRevision==='ADM-R92'","q.id.startsWith('adm-r128-operaciones-')&&q.level===process.env.ADM_R146_LEVEL&&!q.candidateOnly");
 runner=replace(runner,'assert.equal(cohort.length,20)','assert.equal(cohort.length,50)');
 runner=replace(runner," for(let i=0;i<50;i++){try{if((await fetch(base)).ok)break}catch{}if(i===49)throw Error('server not ready');await new Promise(r=>setTimeout(r,200))}"," let ready=false,lastProbe='not attempted';const deadline=Date.now()+60000;while(Date.now()<deadline){if(server.exitCode!==null)throw Error('server exited before readiness: '+server.exitCode);try{const response=await fetch(base,{signal:AbortSignal.timeout(2000)});lastProbe='HTTP '+response.status;if(response.ok){await response.arrayBuffer();ready=true;break}await response.body?.cancel()}catch(e){lastProbe=String(e)}await new Promise(r=>setTimeout(r,250))}if(!ready)throw Error('server not ready: '+base+' '+lastProbe);");
 runner=replace(runner,'assert.equal(records.length,20)','assert.equal(records.length,50)');
 runner=replace(runner,'SIM_R92_H_ID ','ADM_R146_H_ID ');
 runner=replace(runner,"'reports/adm-r92-browser-h.json'","'reports/adm-r146-'+process.env.ADM_R146_LEVEL+'.json'");
 runner=replace(runner,'ids:20,study_paths:80,exam_review_paths:80','ids:50,study_paths:200,exam_review_paths:200');
 writeFileSync(join(temp,'scripts/audit-adm-r146-browser.mjs'),runner);
 async function worker(){while(queue.length){const level=queue.shift();try{
 const result=await new Promise((resolve,reject)=>{const c=spawn(process.execPath,['scripts/audit-adm-r146-browser.mjs'],{cwd:temp,env:{...process.env,PORT:String(4190+levels.indexOf(level)),ADM_R146_LEVEL:level},stdio:'inherit'});c.once('error',reject);c.once('close',(code,signal)=>resolve({code,signal}));});
 assert.equal(result.code,0,JSON.stringify({level,...result}));const r=JSON.parse(readFileSync(join(temp,'reports/adm-r146-'+level+'.json'),'utf8'));assert.equal(r.records.length,50);assert.equal(r.checkout,process.env.GITHUB_SHA);assert.equal(String(r.run_id),String(process.env.GITHUB_RUN_ID));results.push(...r.records);
 }catch(e){failures.push({level,error:String(e)});}}}
 await Promise.all([worker(),worker()]);const all=results.sort((a,b)=>a.id.localeCompare(b.id));
 const {BANK,validateBank,nextStudy}=await import('../dist/data/questionBank.js');
 const {digest}=await import('../qa/certification/incremental-index.mjs');
 assert.deepEqual(validateBank(),[]);assert.equal(new Set(BANK.map(q=>q.id)).size,BANK.length);
 const byId=new Map(BANK.map(q=>[q.id,q]));for(const r of rows){const q=byId.get(r.id);assert.ok(q&&!q.candidateOnly&&!q.reviewStatus);assert.equal(digest(q),r.live_content_hash);}
 for(const r of all){const q=byId.get(r.id);assert.equal(r.content_hash,createHash('sha256').update(JSON.stringify(q)).digest('hex'));assert.equal(r.study_paths,4);assert.equal(r.exam_review_paths,4);}
 for(const level of levels){const history=[],sessions=[];for(let i=0;i<5;i++){const batch=[];for(let j=0;j<10;j++){const p=nextStudy({area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level,history});assert.ok(p.question&&!p.recycled);history.push(p.question.id);batch.push(p.question);}assert.equal(new Set(batch.map(q=>q.familyId)).size,5);for(const q of batch)assert.equal(batch.filter(x=>x.familyId===q.familyId).length,2);sessions.push(batch.map(q=>q.id));}assert.equal(new Set(history).size,50);assert.equal(nextStudy({area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level,history}).exhausted,true);console.log('ADM_R146_STUDY '+JSON.stringify({level,forms:sessions.length,distinct:history.length,recycles:0}));}
 mkdirSync('reports',{recursive:true});writeFileSync('reports/adm-r146-published-browser.json',JSON.stringify({authority:'PRODUCTION_BUILD_BROWSER_NO_SEMANTIC_PASS',checkout:process.env.GITHUB_SHA,run_id:process.env.GITHUB_RUN_ID,records:all,failures,summary:{ids:all.length,paths:all.length*8,new_pass:0}},null,2)+'\n');
 assert.deepEqual(failures,[]);assert.equal(all.length,150);assert.equal(new Set(all.map(r=>r.id)).size,150);
 console.log('ADM_R146_PUBLISHED '+JSON.stringify({ids:all.length,paths:all.length*8,new_pass:0}));
}finally{rmSync(temp,{recursive:true,force:true});}
