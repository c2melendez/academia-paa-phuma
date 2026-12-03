// Browser-only QA: exact visible Cell candidates + synthetic fillers.
// Receipts below are fixtures, never an admission ledger or production projection.
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {cellExamCandidates as actual} from '../data/cellCandidates.js';
import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {contentDigest} from '../src/certification/contractualExam.js';
const contract=JSON.parse(await readFile('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json','utf8'));
const require=createRequire(import.meta.url),{chromium}=require(process.env.ADM_PLAYWRIGHT_ROOT+'/node_modules/playwright');
const root=resolve('dist'),key='academia-paa-phuma-v1';
for(const file of ['cellCandidates.js','cellExamDesigns.js','cellStudyBasicDesigns.js','cellStudyIntermediateDesigns.js','cellStudyAdvancedDesigns.js'])assert.equal(existsSync(resolve(root,'data',file)),false,'Candidate leaked to public build: '+file);
const {BANK}=await import('../dist/data/questionBank.js');
assert.ok(BANK.every(q=>!q.id.startsWith('adm-estudio-celula-')&&!q.id.startsWith('adm-simulacro-celula-')),'Candidate leaked into legacy bank');
const server=createServer(async(req,res)=>{try{
 const file=resolve(root,'.'+(req.url==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));
 if(!file.startsWith(root+sep))throw Error('path');
 res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html'})[extname(file)]||'application/octet-stream');
 res.end(await readFile(file));
}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
const strip=q=>{const {candidateOnly,reviewStatus,semantic_status,...rest}=q;return rest};
const real=actual.map(strip);
const fillers=contract.levels.flatMap(level=>contract.areas.flatMap(a=>a.subtopics.flatMap(s=>a.id==='naturales'&&s.subtopic==='Célula'?[]:Array.from({length:s.per_level},(_,i)=>{
 const id=['QA-FIXTURE',level,a.id,s.topic,s.subtopic,i].join('|');
 return {id,bankRole:'simulacro',area:a.id,topic:s.topic,subtopic:s.subtopic,level,prompt:'QA ONLY '+id,options:['1','2','3','4'],correct:0,explanation:'QA fixture; not educational content.'};
}))));
const bank=[...real,...fillers];assert.equal(bank.length,1800);assert.equal(fillers.length,1782);
const admissions=await Promise.all(bank.map(async q=>({id:q.id,bank_role:'simulacro',semantic_status:'PASS_SEMANTIC',oracle_status:'VERIFIED',content_hash:await contentDigest(q),criteria:Object.fromEntries([...'ABCDEFGH'].map(k=>[k,{score:3}]))})));
const mock='export const CONTRACT='+JSON.stringify(contract)+';\nexport const EXCLUSIVE_BANK='+JSON.stringify(bank)+';\nexport const EXCLUSIVE_ADMISSIONS='+JSON.stringify(admissions)+';';
try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const origin='http://127.0.0.1:'+server.address().port,action=a=>page.locator('button[data-action="'+a+'"]');
 const stored=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'{}'),key);
 await page.goto(origin);await action('exam').first().click();
 assert.ok(await page.getByRole('button',{name:'Simulacro contractual — pendiente de certificación'}).isDisabled());
 assert.equal(await action('start-contractual').count(),0);
 await page.route('**/data/contractualPublished.js',route=>route.fulfill({contentType:'text/javascript',body:mock}));
 await page.reload();await action('exam').first().click();await action('start-contractual').waitFor();
 const seen=new Set(),observed=new Set(),records=[];
 for(const level of contract.levels){
  for(let form=0;form<5;form++){
   await page.locator('#e-level').selectOption(level);await action('start-contractual').click();
   await action('exam-answer').first().waitFor();
   let progress=(await stored()).contractualProgress,d=progress.draft;
   assert.equal(d.level,level);assert.equal(d.form,form);assert.equal(d.endsAt-d.startedAt,170*60000);assert.equal(d.questions.length,120);
   for(const q of d.questions){assert.ok(!seen.has(q.id));seen.add(q.id);}
   const positions=d.questions.map((q,i)=>({q,i})).filter(({q})=>real.some(x=>x.id===q.id));
   for(const {q,i} of positions){
    const original=actual.find(x=>x.id===q.id);assert.equal(q.prompt,original.prompt);assert.deepEqual(q.options,original.options);
    await action('exam-go').nth(i).click();
    assert.equal(await page.locator('.question-panel h2').innerText(),q.prompt);
    assert.equal(await page.locator('.question-panel .feedback,.question-panel .correct,#model-evaluation').count(),0);
    const answer=(form+i)%4;await action('exam-answer').nth(answer).focus();await page.keyboard.press('Space');
    assert.equal(await action('exam-answer').nth(answer).getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('.question-panel .feedback,.question-panel .correct').count(),0);
    observed.add(q.id);const record={id:q.id,visible_sha:createHash('sha256').update(JSON.stringify(original)).digest('hex'),level,form,answer,fixture_only:true,new_pass:0};records.push(record);console.log('ADM_CELL_EXCLUSIVE_ROUTE_ID '+JSON.stringify(record));
   }
   const before=(await stored()).contractualProgress;
   await page.reload();await action('exam').first().click();await action('resume-contractual').waitFor();await action('resume-contractual').click();
   const after=(await stored()).contractualProgress;
   assert.deepEqual(after.exposed,before.exposed);assert.deepEqual(after.draft.answers,before.draft.answers);assert.equal(after.draft.endsAt,before.draft.endsAt);
   await action('finish-exam').click();await page.locator('#model-evaluation').waitFor();
   const state=await stored();assert.equal(state.contractualProgress.draft,null);assert.equal(state.exams.at(-1).contractual,true);assert.equal(state.exams.at(-1).bankRole,'simulacro');assert.equal(state.exams.at(-1).form,form);
   assert.equal(state.exams.at(-1).correct,positions.filter(({q,i})=>(form+i)%4===q.correct).length);
   await action('new-exam').click();
  }
  assert.ok(await action('reset-contractual').filter({hasText:'Reiniciar ciclo'}).count()>=1);
 }
 assert.equal(seen.size,1800);assert.equal(observed.size,18);assert.deepEqual(errors,[]);
 const receipt={authority:'CELL_EXCLUSIVE_COMPONENT_BROWSER_NO_PASS',checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),forms:15,actual_visible_candidates:18,qa_fillers:1782,distinct:1800,real_public_adapter:true,fixture_only:true,semantic_pass:0,records};
 mkdirSync('reports',{recursive:true});writeFileSync('reports/adm-cell-exclusive-browser.json',JSON.stringify(receipt,null,2)+'\n');
 console.log('ADM_CELL_EXCLUSIVE_ROUTE_BROWSER '+JSON.stringify(receipt));
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
