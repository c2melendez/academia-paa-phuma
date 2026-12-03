// Candidate-only browser review. 119 legacy fillers are fixtures, never contractual forms.
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {operationsExamCandidates as cohort} from '../data/operationsExamCandidates.js';
import {generateExam} from '../dist/data/questionBank.js';
import {distinctOptionFeedback} from '../dist/src/feedback.js';
const require=createRequire(import.meta.url),{chromium}=require(process.env.ADM_PLAYWRIGHT_ROOT+'/node_modules/playwright');
const root=resolve('dist'),key='academia-paa-phuma-v1';
const server=createServer(async(req,res)=>{try{const file=resolve(root,'.'+(req.url==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+sep))throw Error('path');res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html'})[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
const norm=s=>String(s??'').replace(/\s+/g,' ').trim();
try{
 browser=await chromium.launch({headless:true});let paths=0;
 for(const q of cohort){let tested=0;
  for(let choice=0;choice<4;choice++){
   const page=await browser.newPage();try{
    const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
    const questions=generateExam(q.level,[]).questions.slice(),pos=questions.findIndex(x=>x.area==='matematicas');assert.ok(pos>=0);questions[pos]=q;[questions[0],questions[pos]]=[questions[pos],questions[0]];
    assert.equal(new Set(questions.map(x=>x.id)).size,120);
    const draft={level:q.level,questions,index:0,answers:{},flagged:[],answersCount:0,endsAt:Date.now()+170*60000,startedAt:Date.now(),elapsedByQuestion:{},activeSince:null};
    await page.addInitScript(({key,draft})=>localStorage.setItem(key,JSON.stringify({draft})),{key,draft});
    await page.goto('http://127.0.0.1:'+server.address().port);const action=a=>page.locator('button[data-action="'+a+'"]');
    await action('exam').first().click();await action('resume-exam').click();
    assert.equal(norm(await page.locator('.question-panel h2').innerText()),norm(q.prompt));
    assert.equal(await action('exam-answer').count(),4);
    assert.equal(await page.locator('.question-panel .correct,.question-panel .incorrect,.question-panel .feedback,#model-evaluation').count(),0);
    await action('exam-answer').nth(choice).focus();await page.keyboard.press('Space');
    assert.equal(await action('exam-answer').nth(choice).getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('.question-panel .correct,.question-panel .incorrect,.question-panel .feedback').count(),0);
    await action('finish-exam').click();await page.locator('#model-evaluation').waitFor();
    const result=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).exams.at(-1),key);
    assert.equal(result.correct,choice===q.correct?1:0);assert.equal(result.contractual,false);assert.equal(Object.keys(result.evaluation.detalle).length,8);
    await action('review-exam').click();assert.equal(norm(await page.locator('.question-panel h2').innerText()),norm(q.prompt));
    const feedback=norm(await page.locator('.question-panel .feedback').innerText());assert.ok(feedback.includes(norm(q.explanation)));
    const cause=distinctOptionFeedback(q,choice);if(cause)assert.ok(feedback.includes(norm(cause)));
    assert.ok((await page.locator('.question-panel .option.correct').innerText()).includes('Correcta'));
    if(choice!==q.correct)assert.ok((await page.locator('.question-panel .option.incorrect').innerText()).includes('Tu respuesta'));
    assert.deepEqual(errors,[]);tested++;paths++;
   }finally{await page.close();}
  }
  assert.equal(tested,4);console.log('ADM_OPERACIONES_EXAM_H_ID '+JSON.stringify({id:q.id,hash:createHash('sha256').update(JSON.stringify(q)).digest('hex'),paths:tested,semantic_status:'REVIEW',browser_subcheck:'VERIFIED'}));
 }
 assert.equal(paths,96);console.log('ADM_OPERACIONES_EXAM_H '+JSON.stringify({ids:24,paths,production_ui:true,fixture_only:true,new_pass:0}));
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
