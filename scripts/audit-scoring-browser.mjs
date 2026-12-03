// E2E sobre dist real, reutilizando Playwright instalado en CI, sin dependencia de runtime.
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
import {generateExam} from '../dist/data/questionBank.js';
import {evaluateExam} from '../dist/src/scoring/models.js';
const require=createRequire(import.meta.url),{chromium}=require(process.env.ADM_PLAYWRIGHT_ROOT+'/node_modules/playwright');
const root=resolve('dist'),key='academia-paa-phuma-v1';
const server=createServer(async(req,res)=>{try{const file=resolve(root,'.'+(req.url==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+sep))throw Error('path');res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html'})[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const questions=generateExam('intermedio',[]).questions,answers=Object.fromEntries(questions.filter((_,i)=>i<84).map(q=>[q.id,q.correct]));
 const expected=evaluateExam(questions,answers),draft={level:'intermedio',questions,index:0,answers,flagged:[],answersCount:84,endsAt:Date.now()+170*60000,startedAt:Date.now(),elapsedByQuestion:{},activeSince:null};
 await page.addInitScript(({key,draft})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({draft,exams:[{id:'legacy',date:'2026-01-01',level:'basico',correct:60}]}));},{key,draft});
 await page.goto('http://127.0.0.1:'+server.address().port);const action=a=>page.locator('button[data-action="'+a+'"]');
 await action('exam').first().click();assert.match(await page.locator('#contractual-status').innerText(),/banco compartido/);assert.ok(await page.getByRole('button',{name:'Simulacro contractual — pendiente de certificación'}).isDisabled());await action('resume-exam').click();assert.equal(await page.locator('#model-evaluation').count(),0);
 await action('finish-exam').click();const panel=page.locator('#model-evaluation');await panel.waitFor();assert.equal(await panel.locator('tbody tr').count(),8);assert.ok((await panel.innerText()).includes(expected.aprobado?'Resultado exitoso':'Aún no alcanzas el objetivo'));
 const stored=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);assert.deepEqual(stored.exams.at(-1).evaluation,expected);assert.equal(stored.exams.at(-1).contractual,false);assert.equal(stored.exams.at(-1).bankRole,'legacy-shared-practice');assert.equal(stored.exams[0].correct,60);assert.equal(stored.draft,null);
 await action('review-exam').click();assert.equal(await page.locator('.question-panel .option.correct').count(),1);
 await page.reload();await action('progress').first().click();assert.equal(await page.locator('details summary').filter({hasText:'Sin evaluación por modelos'}).count(),1);assert.ok((await page.locator('details summary').allTextContents()).some(x=>x.includes(expected.aprobado?'Resultado exitoso':'Aún no alcanzas el objetivo')));
 assert.deepEqual(errors,[]);console.log('ADM_SCORING_BROWSER '+JSON.stringify({models:8,contractual_disabled:true,legacy_labeled:true,history:true,legacy:true,deferred:true,review:true,checkout:process.env.GITHUB_SHA,errors:0}));
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
