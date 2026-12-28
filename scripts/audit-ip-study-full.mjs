import {distinctOptionFeedback} from '../src/feedback.js';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {digest} from '../qa/certification/incremental-index.mjs';
import {studyIdeas} from '../qa/certification/main-idea-study.mjs';
const root=process.argv[2],pw=process.env.ADM_PLAYWRIGHT_ROOT+'/node_modules/playwright',require=createRequire(import.meta.url);
const {chromium}=require(pw),port=process.env.PORT||'4302',url='http://127.0.0.1:'+port;
const server=spawn('python3',['-m','http.server',port,'--bind','127.0.0.1','--directory',root],{stdio:'ignore'});
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 const models=studyIdeas(),records=[];
 for(const [width,choice]of [[1280,0],[1280,1],[1280,2],[1280,3],[360,-1],[640,-2]]){
 const page=await browser.newPage({viewport:{width,height:830},hasTouch:width===360});
 page.setDefaultTimeout(5000);const errors=[];page.on('dialog',d=>d.accept());page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);assert.equal(server.exitCode,null);
 const act=a=>page.locator('[data-action="'+a+'"]').first();
 for(const level of ['basico','intermedio','avanzado']){
 const group=models.filter(q=>q.level===level),seen=new Set();
 for(let session=0;session<5;session++){
 await page.reload();await act('study').click();
 for(const key of ['area','topic','subtopic','level'])await page.selectOption('#s-'+key,group[0][key]);
 assert.ok((await page.locator('.setup-grid .hint').first().innerText()).includes(String(50-session*10)));
 await act('start-study').click();
 for(let i=0;i<10;i++){
 const visible=await page.locator('.question-panel').innerText();
 const hits=group.filter(q=>visible.includes(q.passage??q.prompt));
 assert.equal(hits.length,1,visible.slice(0,150));const q=hits[0];assert.ok(!seen.has(q.id));seen.add(q.id);
 const idx=choice===-1?(q.correct+1)%4:choice===-2?q.correct:choice;
 const buttons=page.locator('[data-action="answer"]');
 const check=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),q.id);
 assert.equal(await buttons.count(),4);await check();
 if(i===0){await act('progress').click();await act('study').click();assert.equal(await page.locator('.question-panel').innerText(),visible)}
 const after=await page.evaluate(({q,idx})=>{
 const btns=[...document.querySelectorAll('[data-action=answer]')];
 if(!btns.every((b,k)=>b.innerText.includes(q.options[k])&&!b.disabled)||document.querySelector('#study-feedback,.option.correct'))throw Error(q.id);
 if(idx>=0)btns[idx].click();return true;
 },{q,idx:width===1280?idx:-1});assert.ok(after);
 if(width===360)await buttons.nth(idx).tap();if(width===640)await buttons.nth(idx).press('Enter');
 const text=await page.locator('#study-feedback').innerText();
 assert.ok(text.includes(q.explanation)&&text.includes(distinctOptionFeedback(q,idx)),q.id);
 assert.equal(await page.evaluate(()=>document.activeElement.id),'study-feedback');
 assert.equal(await page.locator('.option.correct').getAttribute('data-choice'),String(q.correct));
 assert.equal(await page.locator('[data-action=answer]:disabled').count(),4);await check();
 records.push([q.id,digest(q),width,idx,session]);
 if(i!==9)await act('next-study').evaluate(b=>b.click());
 }
 }
 assert.equal(seen.size,50);await act('next-study').click();assert.ok(await act('start-study').isDisabled());console.log(width,choice,level,seen.size);
 }
 assert.deepEqual(errors,[]);await page.close();
 }
 writeFileSync('reports/ip-study-full.json',JSON.stringify({browser:browser.version(),pw:require(pw+'/package.json').version,marker:JSON.parse(readFileSync(join(root,'adm92.json'))),records})+'\n');
}finally{await browser?.close();server.kill()}
