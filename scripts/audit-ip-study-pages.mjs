// Private Pages checkout. Never write back into the distribution.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync,spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {projectMainIdeas} from '../qa/certification/main-idea-repairs.mjs';
import {distinctOptionFeedback} from '../src/feedback.js';
import {BANK} from '../dist/data/questionBank.js';
const require=createRequire(import.meta.url),pw=process.env.ADM_PLAYWRIGHT_ROOT+'/node_modules/playwright';
const {chromium}=require(pw),sha=x=>createHash('sha256').update(x).digest('hex');
const checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const root=mkdtempSync(join(tmpdir(),'ip-study-')),port=process.env.PORT??'4298',url='http://127.0.0.1:'+port;
const rows=projectMainIdeas(undefined,{balanced:true}),models=rows.map(r=>r.candidate);
const receipt={checkout,authority:'ISOLATED_PAGES_PROJECTION_NO_PASS',version:require(pw+'/package.json').version,records:[]};
let server,browser;
try{
 cpSync('dist',root,{recursive:true});
 const path=join(root,'data/questionBank.js'),source=readFileSync(path,'utf8'),ui=readFileSync(join(root,'src/main.js'));
 assert.equal(JSON.parse(readFileSync(join(root,'adm92.json'))).checkout,checkout);
 receipt.bank=sha(source);receipt.ui=sha(ui);
 const anchor='export const BANK=[...PREDECESSOR_BANK,...APPROVED_R128,...APPROVED_PROPORTIONS]';
 assert.equal(source.split(anchor).length,2);
 writeFileSync(path,source.replace(anchor,()=>anchor+'.map(q=>('+JSON.stringify(Object.fromEntries(models.map(q=>[q.id,q])))+')[q.id]??q)'));
 server=spawn('python3',['-m','http.server',port,'--bind','127.0.0.1','--directory',root],{stdio:'ignore'});
 for(let i=0;i<50;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
 assert.equal(server.exitCode,null);
 browser=await chromium.launch({executablePath:process.env.CHROMIUM});receipt.chromium=browser.version();
 for(const width of [1280,640,360]){
 const page=await browser.newPage({viewport:{width,height:820}});page.setDefaultTimeout(4200);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const act=a=>page.locator('button[data-action="'+a+'"]');
 const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),String(width));
 await page.goto(url);
 for(const q of models){
 const row={id:q.id,hash:sha(JSON.stringify(q)),width,paths:0};
 for(let i=0;i<4;i++){
 await page.evaluate(ids=>localStorage.setItem('academia-paa-phuma-v1',JSON.stringify({studySeen:ids})),BANK.filter(x=>x.id!==q.id&&x.subtopic===q.subtopic&&x.level===q.level).map(x=>x.id));
 await page.reload();
 await act('study').first().click();
 for(const k of ['area','topic','subtopic','level'])await page.selectOption('#s-'+k,q[k]);
 await act('start-study').click();
 const check=async()=>{
 assert.equal(await page.locator('.question-panel h2').innerText(),q.prompt);
 assert.equal(await act('answer').count(),4);
 assert.equal(await page.locator('.question-panel .correct,#study-feedback').count(),0);
 await fits()};
 await check();
 await act('progress').first().click();await act('study').first().click();await check();
 await act('answer').nth(i).press(i%2?'Space':'Enter');
 const fb=page.locator('#study-feedback'),txt=await fb.innerText();
 assert.ok(txt.includes(q.explanation)&&txt.includes(i===q.correct?'¡Correcto!':'Revisa tu respuesta'));
 if(i!==q.correct){const cause=distinctOptionFeedback(q,i);assert.ok(cause&&txt.includes(cause))}
 assert.equal(await page.evaluate(()=>document.activeElement.id),'study-feedback');
 assert.equal(await page.locator('[data-action=answer]:disabled').count(),4);
 assert.equal(await page.locator('.option.correct').getAttribute('data-choice'),String(q.correct));
 await fits();
 await act('progress').first().click();await act('study').first().click();
 assert.equal(await fb.innerText(),txt);
 await act('next-study').click();
 assert.equal(await fb.count(),0);
 await page.reload();
 assert.ok(await page.evaluate(id=>JSON.parse(localStorage.getItem('academia-paa-phuma-v1')).studySeen.includes(id),q.id));
 assert.deepEqual(errors,[]);row.paths++;
 }
 receipt.records.push(row);console.log(q.id,width,row.paths);
 }
 await page.close();
 }
 mkdirSync('reports',{recursive:true});
 writeFileSync('reports/ip-study-pages.json',JSON.stringify(receipt,null,2)+'\n');
}finally{await browser?.close();server?.kill();rmSync(root,{recursive:true,force:true})}
