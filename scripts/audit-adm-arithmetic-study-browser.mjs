// Private Study projection. Reuses the checks of audit-operations-study-c09-browser.
// Serve only the checkout's UI modules. Substitute the input of nextStudy in memory.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {digest} from '../qa/certification/incremental-index.mjs';
import {percentagesR207Candidates as pct} from '../data/percentagesR207Candidates.js';
import {fractionsR208Candidates as frac} from '../data/fractionsR208Candidates.js';
import {checkPercentage} from '../qa/certification/percentages-r207-oracle.mjs';
import {checkFraction} from '../qa/certification/fractions-r208-oracle.mjs';
import {BANK} from '../data/questionBank.js';
const require=createRequire(import.meta.url);
const playwrightModule=process.env.ADM_PLAYWRIGHT_ROOT?process.env.ADM_PLAYWRIGHT_ROOT+'/node_modules/playwright':'playwright';
const {chromium}=require(playwrightModule);
const playwrightVersion=require(playwrightModule+'/package.json').version;
assert.match(playwrightVersion,/^\d+\.\d+\.\d+/);
const items=[...pct,...frac], byPrompt=new Map(items.map(q=>[q.prompt,q]));
assert.equal(byPrompt.size,300);
for(const q of items){
 assert.ok(q.candidateOnly&&q.reviewStatus==='REVIEW'&&!BANK.some(x=>x.id===q.id));
 (q.subtopic==='Porcentajes'?checkPercentage:checkFraction)(q);
}
const origin='http://localhost:4173', errors=[], sources={}, records=new Map();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const tasks=[];
for(const width of [390,1365])for(const subtopic of ['Porcentajes','Fracciones'])
 for(const level of ['basico','intermedio','avanzado'])for(let choice=0;choice<4;choice++)tasks.push({width,subtopic,level,choice});
async function worker(){
 while(tasks.length){
 const {width,subtopic,level,choice}=tasks.shift();
 const page=await browser.newPage({viewport:{width,height:844}});
 page.setDefaultTimeout(15000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url()),path=url.pathname.slice(1)||'index.html';
  if(url.origin!==origin||! /^(index\.html|(?:src|data)\/[\w/-]+\.(?:js|css))$/.test(path)){errors.push(url.href);return route.abort()}
  let body=readFileSync(path,'utf8');sources[path]=digest(body);
  if(path==='data/questionBank.js'){
   const anchor='const matches=BANK.filter(';
   assert.equal(body.split(anchor).length,2);
   body=body.replace(anchor,()=> 'const matches='+JSON.stringify(items)+'.filter(');
  }
  await route.fulfill({body,contentType:path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'text/html'});
 });
 await page.goto(origin);
 const action=a=>page.locator('button[data-action="'+a+'"]');
 await action('study').first().click();
 for(const [id,value] of Object.entries({area:'matematicas',topic:'Aritmética',subtopic,level}))await page.selectOption('#s-'+id,value);
 await action('start-study').click();
 const seen=new Set();
 for(let n=0;n<50;n++){
  const before=await page.evaluate(i=>{
   const buttons=[...document.querySelectorAll('button[data-action=answer]')];
   buttons[i].focus();
   return {prompt:document.querySelector('.question-panel h2').innerText,options:buttons.map(b=>b.children[1].innerText),
    leak:!!document.querySelector('.question-panel .correct,.question-panel .feedback'),overflow:document.documentElement.scrollWidth>innerWidth+1};
  },choice);
  const q=byPrompt.get(before.prompt);
  assert.ok(q&&q.level===level&&q.subtopic===subtopic&&!seen.has(q.id),before.prompt);
  seen.add(q.id);assert.deepEqual(before.options,q.options);assert.ok(!before.leak&&!before.overflow,q.id);
  await page.keyboard.press('Enter');
  const after=await page.evaluate(()=>{
   const box=document.querySelector('#study-feedback');
   const result={text:box.innerText,focus:document.activeElement===box,locked:document.querySelectorAll('[data-action=answer]:disabled').length,
    correct:[...document.querySelectorAll('[data-action=answer].correct')].map(b=>+b.dataset.choice),
    overflow:document.documentElement.scrollWidth>innerWidth+1};
   document.querySelector('[data-action=next-study]:enabled').click();return result;
  });
  assert.ok(after.focus&&after.locked===4&&!after.overflow,q.id);assert.deepEqual(after.correct,[q.correct]);
  assert.ok(after.text.includes(choice===q.correct?'¡Correcto!':'Revisa tu respuesta'));
  const norm=s=>s.replace(/\s+/g,' ').trim();
  assert.equal(norm(after.text).split(norm(q.explanation)).length,2,q.id);
  if(choice!==q.correct){
   const reason=q.optionExplanations[choice].replace(q.explanation,'').trim();
   assert.ok(reason&&norm(after.text).includes(norm(reason)),q.id);
  }
  if(!records.has(q.id))records.set(q.id,{id:q.id,content_hash:digest(q),paths:[]});
  records.get(q.id).paths.push(width+'/'+choice);
 }
 await page.close();console.log(width,subtopic,level,choice,seen.size);
 }
}
try{
 await Promise.all([worker(),worker(),worker()]);
 assert.deepEqual(errors,[]);assert.equal(records.size,300);
 for(const row of records.values()){row.paths.sort();assert.equal(new Set(row.paths).size,8)}
 const report={run_id:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,authority:'ISOLATED_STUDY_H_SUBCHECK_NO_PASS',checkout:process.env.GITHUB_SHA??null,browser:browser.version(),playwright:playwrightVersion,node:process.version,sources,records:[...records.values()].sort((a,b)=>a.id.localeCompare(b.id)),new_pass:0,activation:false};
 writeFileSync('adm-arithmetic-study-h.json',JSON.stringify(report,null,2)+'\n');
 console.log('ADM_R213_ENV '+JSON.stringify({...report,records:undefined}));
 for(const row of report.records)console.log('ADM_R213_H_ID '+JSON.stringify(row));
 console.log('R213 STUDY H',browser.version(),records.size,'IDs, 2400 paths, no activation');
}finally{await browser.close()}
