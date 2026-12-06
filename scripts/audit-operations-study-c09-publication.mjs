// Publication observation over the unmodified compiled public directory.
// All four alternatives were exercised in the pinned H receipt. Here verify
// actual Study selector, identity, one response path per successor and role separation.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,stat} from 'node:fs/promises';
import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {createServer} from 'node:http';
import {resolve,sep,extname,join} from 'node:path';
import {prepareStudyC09Publication} from '../qa/certification/operations-study-c09-admission.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {stimulusKey} from '../src/certification/identity.js';
const {OPERATIONS_STUDY_PUBLISHED:study}=await import('../dist/data/operationsStudyPublished.js');
const {BANK,nextStudy}=await import('../dist/data/questionBank.js');
const {EXCLUSIVE_BANK,EXCLUSIVE_ADMISSIONS}=await import('../dist/data/contractualPublished.js');
const expected=prepareStudyC09Publication();
assert.deepEqual(study,expected.bank);assert.equal(study.length,150);
const ids=new Set(study.map(q=>q.id)),byId=new Map(study.map(q=>[q.id,q])),successors=new Set(expected.successors.map(q=>q.id)),shared=new Set(BANK.map(q=>q.id)),sharedStimuli=new Set(BANK.map(stimulusKey));
assert.equal(ids.size,150);assert.equal(EXCLUSIVE_ADMISSIONS.length,24);
assert.ok(expected.held.every(q=>!ids.has(q.id)&&shared.has(q.id)));
assert.ok(expected.successors.every(q=>!shared.has(q.id)&&!sharedStimuli.has(stimulusKey(byId.get(q.id)))&&byId.get(q.id).bankRole==='estudio'));
assert.ok(EXCLUSIVE_BANK.every(q=>!ids.has(q.id)&&!study.some(s=>stimulusKey(s)===stimulusKey(q))));
assert.equal(existsSync('dist/data/operationsStudyCoverageCandidates.js'),false);
assert.equal(existsSync('dist/data/studyC09Fixture.js'),false);
assert.equal(existsSync('dist/qa/certification/operations-study-coverage-candidates.mjs'),false);
for(const level of ['basico','intermedio','avanzado']){
 const history=[],scope={area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level};
 for(let i=0;i<50;i++){const p=nextStudy({...scope,history});assert.ok(p.question&&p.question.level===level&&ids.has(p.question.id)&&!history.includes(p.question.id)&&!p.recycled);history.push(p.question.id);}
 assert.equal(new Set(history).size,50);assert.equal(nextStudy({...scope,history}).exhausted,true);
 console.log('ADM_STUDY_C09_PUBLISHED_CAPACITY '+JSON.stringify({level,distinct:50,forms:5,recycles:0}));
}
const require=createRequire(import.meta.url),{chromium}=require(process.env.ADM_PLAYWRIGHT_ROOT+'/node_modules/playwright');
const root=resolve('dist'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8'},key='academia-paa-phuma-v1';
const server=createServer(async(req,res)=>{try{let path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(path!==root&&!path.startsWith(root+sep))throw Error('outside dist');if((await stat(path)).isDirectory())path=join(path,'index.html');const body=await readFile(path);res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream'});res.end(body)}catch{res.writeHead(404);res.end('Not found')}});
const norm=s=>s.replace(/\s+/g,' ').trim(),queue=study.filter(q=>successors.has(q.id)),records=[];
let browser;
try{
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});const base='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true});
 async function worker(){while(queue.length){
  const q=queue.shift(),page=await browser.newPage({viewport:{width:390,height:844}});
  try{
   const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(base+'/'))external.push(r.url())});page.on('dialog',d=>d.accept());
   await page.addInitScript(({key,history})=>localStorage.setItem(key,JSON.stringify({studySeen:history})),{key,history:study.filter(x=>x.id!==q.id).map(x=>x.id)});
   await page.goto(base);const action=a=>page.locator('button[data-action="'+a+'"]');
   await action('study').first().click();await page.locator('#s-area').selectOption(q.area);await page.locator('#s-topic').selectOption(q.topic);await page.locator('#s-subtopic').selectOption(q.subtopic);await page.locator('#s-level').selectOption(q.level);await action('start-study').click();
   assert.equal(norm(await page.locator('.question-panel h2').innerText()),norm(q.prompt));assert.equal(await action('answer').count(),4);
   assert.equal(await page.locator('.question-panel .correct,.question-panel .feedback').count(),0);
   for(let i=0;i<4;i++)assert.ok(norm(await action('answer').nth(i).innerText()).includes(norm(q.options[i])));
   const btn=action('answer').nth(q.correct);await btn.focus();await page.keyboard.press('Enter');const feedback=page.locator('#study-feedback');await feedback.waitFor();
   assert.ok(norm(await feedback.innerText()).includes(norm(q.explanation)));assert.ok((await feedback.innerText()).includes('¡Correcto!'));
   assert.equal(await page.evaluate(()=>document.activeElement.id),'study-feedback');
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
   const row={id:q.id,content_hash:digest(q),level:q.level,bank_role:'estudio',study_paths:1,fixture_only:false};records.push(row);console.log('ADM_STUDY_C09_PUBLISHED_ID '+JSON.stringify(row));
  }finally{await page.close()}
 }}
 await Promise.all([worker(),worker()]);assert.equal(records.length,45);assert.equal(new Set(records.map(q=>q.id)).size,45);
 mkdirSync('reports',{recursive:true});writeFileSync('reports/adm-operations-study-c09-published-browser.json',JSON.stringify({authority:'ACTUAL_STUDY_PUBLICATION_OBSERVED_NO_PASS',checkout:process.env.GITHUB_SHA??null,run_id:process.env.GITHUB_RUN_ID??null,records,capacity:expected.capacity,summary:{retained:105,successors:45,held:45,study_paths:45,exclusive_sim:24,new_pass:0}},null,2)+'\n');
 console.log('ADM_STUDY_C09_PUBLISHED '+JSON.stringify({retained:105,successors:45,study_paths:45,exclusive_sim:24,new_pass:0}));
}finally{await browser?.close();if(server.listening){server.closeAllConnections();await new Promise(r=>server.close(r))}}
