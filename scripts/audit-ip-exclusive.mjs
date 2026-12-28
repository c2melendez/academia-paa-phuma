// Exercise real provisional renderer with local drafts only. No contractual activation.
import {spawn,execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {generateExam} from '../dist/data/questionBank.js';
import {exclusiveIdeas,previewIdeas} from '../qa/certification/main-idea-exclusive.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {distinctOptionFeedback} from '../src/feedback.js';
const models=exclusiveIdeas();previewIdeas(models);
const require=createRequire(import.meta.url),pw=process.env.ADM_PLAYWRIGHT_ROOT+'/node_modules/playwright';
const {chromium}=require(pw),port=process.env.PORT??'4299',base='http://127.0.0.1:'+port;
const checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
assert.equal(JSON.parse(readFileSync('dist/adm92.json')).checkout,checkout);
const server=spawn('python3',['-m','http.server',port,'--bind','127.0.0.1','--directory','dist'],{stdio:'ignore'});
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 const records=[];
 for(const width of [1280,360,640]){
 const page=await browser.newPage({viewport:{width,height:820}});page.setDefaultTimeout(5500);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto(base);assert.equal(server.exitCode,null);
 const act=a=>page.locator('[data-action="'+a+'"]');
 for(const q of models){
 const row={id:q.id,content_hash:digest(q),width,paths:0};
 const questions=generateExam(q.level,[]).questions;
 assert.equal(questions.length,120);
 const pos=questions.findIndex(x=>x.area===q.area);assert.ok(pos>=0);
 questions[pos]=questions[0];questions[0]=q;assert.equal(new Set(questions.map(x=>x.id)).size,120);
 for(const choice of (width===1280?[0,1,2,3]:[width===360?(q.correct+1)%4:q.correct])){
 const start=Date.now(),draft={level:q.level,questions,index:0,answers:{},flagged:[],answersCount:0,endsAt:start+170*60000,startedAt:start,elapsedByQuestion:{},activeSince:null};
 await page.evaluate(draft=>localStorage.setItem('academia-paa-phuma-v1',JSON.stringify({draft})),draft);
 await page.reload();
 const click=async a=>act(a).first().click();
 const resume=async()=>{await click('exam');await click('resume-exam')};
 const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),q.id+' '+width);
 const blind=async()=>{
 assert.equal(await page.locator('.reading-stimulus p').innerText(),q.passage);
 assert.equal(await act('exam-answer').count(),4);
 assert.equal(await page.locator('.question-panel .correct,.question-panel .incorrect,.question-panel .feedback').count(),0);
 const tree=await page.locator('.question-panel').ariaSnapshot();
 assert.ok(!tree.includes(q.explanation)&&!tree.includes('✓ Correcta'));await fits()};
 await resume();await blind();
 await act('exam-answer').nth(choice).press('Space');await blind();
 await click('exam-next');await click('exam-prev');
 await click('progress');await page.reload();await resume();await blind();
 assert.equal(await act('exam-answer').nth(choice).getAttribute('aria-pressed'),'true');
 await click('finish-exam');await click('review-exam');
 const text=await page.locator('.question-panel .feedback').innerText();
 assert.ok(text.includes(q.explanation)&&text.includes(distinctOptionFeedback(q,choice)));
 assert.ok((await page.locator('.question-panel .option.correct').innerText()).includes(q.options[q.correct]));
 await fits();assert.deepEqual(errors,[]);row.paths++;
 }
 records.push(row);console.log(row.id,width,row.paths);
 }
 await page.close();
 }
 writeFileSync('reports/ip-exclusive.json',JSON.stringify({checkout,version:require(pw+'/package.json').version,chromium:browser.version(),authority:'PROVISIONAL_UI_DRAFT_ONLY_NO_PASS',records},null,2)+'\n');
}finally{await browser?.close();server.kill()}
