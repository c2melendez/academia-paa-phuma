// Isolated production-UI Study candidate test. Never write into dist or inject into Simulacro.
import assert from 'node:assert/strict';
import {cpSync,mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync,existsSync} from 'node:fs';
import {readFile,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,sep,extname} from 'node:path';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {operationsStudyCoverageCandidates as candidates} from '../qa/certification/operations-study-coverage-candidates.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {distinctOptionFeedback} from '../src/feedback.js';
const require=createRequire(import.meta.url),{chromium}=require(process.env.ADM_PLAYWRIGHT_ROOT+'/node_modules/playwright');
const temp=mkdtempSync(join(tmpdir(),'adm-study-c09-')),key='academia-paa-phuma-v1';
const {BANK}=await import('../dist/data/questionBank.js');
const historical=BANK.filter(q=>q.id.startsWith('adm-r128-operaciones-'));
assert.equal(historical.length,150);
assert.equal(existsSync('dist/data/operationsStudyCoverageCandidates.js'),false);
assert.ok(BANK.every(q=>!q.id.startsWith('adm-study-op-c09-')));
const projected=[...historical.filter(q=>Number(q.id.split('-').at(-1))<7),...candidates];
assert.equal(projected.length,150);
const norm=s=>s.replace(/\s+/g,' ').trim(),rows=[],queue=[...candidates],types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8'};
const server=createServer(async(req,res)=>{try{let path=resolve(temp,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(path!==temp&&!path.startsWith(temp+sep))throw Error('outside projection');if((await stat(path)).isDirectory())path=join(path,'index.html');const body=await readFile(path);res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream'});res.end(body)}catch{res.writeHead(404);res.end('Not found')}});
let browser;
try{
 cpSync(resolve('dist'),temp,{recursive:true});
 // Only the isolated Study selector reads this fixture. Historical production
 // BANK and exclusive exam controller remain untouched; no test key in dist.
 const bankPath=join(temp,'data/questionBank.js'),source=readFileSync(bankPath,'utf8');
 const anchor='const pool=APPROVED_R128.filter(q=>q.level===level)';
 assert.equal(source.split(anchor).length,2);
 writeFileSync(join(temp,'data/studyC09Fixture.js'),'export const STUDY_C09_FIXTURE='+JSON.stringify(projected)+';\n');
 writeFileSync(bankPath,'import {STUDY_C09_FIXTURE} from "./studyC09Fixture.js";\n'+source.replace(anchor,'const pool=STUDY_C09_FIXTURE.filter(q=>q.level===level)'));
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
 const base='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true});
 async function worker(){while(queue.length){
  const q=queue.shift(),row={id:q.id,content_hash:digest(q),study_paths:0,checks:['visible_prompt','four_choices','no_premature_feedback','keyboard_enter','text_status','focus_after_study','disabled_after_study','per_option_feedback','no_third_party_requests'],authority:'ISOLATED_STUDY_H_SUBCHECK_NO_PASS'};
  for(let choice=0;choice<4;choice++){
   const page=await browser.newPage({viewport:{width:390,height:844}});
   try{
    const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(base+'/'))external.push(r.url())});page.on('dialog',d=>d.accept());
    await page.addInitScript(({key,history})=>localStorage.setItem(key,JSON.stringify({studySeen:history})),{key,history:projected.filter(x=>x.id!==q.id).map(x=>x.id)});
    await page.goto(base);
    const action=a=>page.locator('button[data-action="'+a+'"]');
    await action('study').first().click();await page.locator('#s-area').selectOption(q.area);await page.locator('#s-topic').selectOption(q.topic);await page.locator('#s-subtopic').selectOption(q.subtopic);await page.locator('#s-level').selectOption(q.level);
    await action('start-study').click();
    assert.equal(norm(await page.locator('.question-panel h2').innerText()),norm(q.prompt));
    assert.equal(await action('answer').count(),4);assert.equal(await page.locator('.question-panel .correct,.question-panel .feedback').count(),0);
    const btn=action('answer').nth(choice);assert.ok(norm(await btn.innerText()).includes(norm(q.options[choice])));await btn.focus();await page.keyboard.press('Enter');
    const feedback=page.locator('#study-feedback');await feedback.waitFor();
    const visible=norm(await feedback.innerText());assert.ok(visible.includes(norm(q.explanation)));assert.ok(visible.includes(choice===q.correct?'¡Correcto!':'Revisa tu respuesta'));
    const reason=distinctOptionFeedback(q,choice);if(reason)assert.ok(visible.includes(norm(reason)));
    assert.equal(await page.evaluate(()=>document.activeElement.id),'study-feedback');
    for(let i=0;i<4;i++)assert.ok(await action('answer').nth(i).isDisabled());
    assert.ok(await action('next-study').isEnabled());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);row.study_paths++;
   }finally{await page.close()}
  }
  rows.push(row);console.log('ADM_STUDY_C09_H_ID '+JSON.stringify(row));
 }}
 await Promise.all([worker(),worker()]);
 assert.equal(rows.length,45);assert.equal(new Set(rows.map(r=>r.id)).size,45);assert.ok(rows.every(r=>r.study_paths===4));
 assert.equal(existsSync('dist/data/studyC09Fixture.js'),false);
 const summary={ids:45,study_paths:180,fixture_only:true,activation:false,new_pass:0};
 mkdirSync('reports',{recursive:true});writeFileSync('reports/adm-operations-study-c09-browser.json',JSON.stringify({authority:'ISOLATED_STUDY_H_SUBCHECK_NO_PASS',checkout:process.env.GITHUB_SHA??null,run_id:process.env.GITHUB_RUN_ID??null,records:rows,summary,limits:'Chromium mobile viewport, DOM, keyboard and feedback. Not screen reader, physical device, teacher or production admission.'},null,2)+'\n');
 console.log('ADM_STUDY_C09_H '+JSON.stringify(summary));
}finally{await browser?.close();if(server.listening){server.closeAllConnections();await new Promise(r=>server.close(r))}rmSync(temp,{recursive:true,force:true})}
