// Candidate H observation: intercept only the compiled bank module in isolated
// Chromium contexts. No writes to dist, no candidate payload on public server.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,sep,extname,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {projectCellRepairs} from '../qa/certification/cell-repaired-projection.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {distinctOptionFeedback} from '../src/feedback.js';
const p=projectCellRepairs(),study=p.rows.filter(q=>q.bankRole==='estudio');
assert.equal(study.length,150);assert.equal(new Set(study.map(q=>q.id)).size,150);
assert.ok(study.every(q=>q.candidateOnly&&q.reviewStatus==='REVIEW'));
const {BANK}=await import('../dist/data/questionBank.js');
assert.ok(BANK.every(q=>!q.id.startsWith('adm-estudio-celula-')&&!q.id.startsWith('adm-simulacro-celula-')));
assert.equal(existsSync('dist/qa/certification/cell-repaired-projection.mjs'),false);
const root=resolve('dist'),key='academia-paa-phuma-v1';
const source=await readFile(join(root,'data/questionBank.js'),'utf8');
// Reuse the exact compiled strict family-balancing selector body. Only scope and
// pool are changed in the browser's response; the production file is untouched.
const start=' if(area==="matematicas"&&topic==="Aritmética"&&subtopic==="Operaciones"){';
const end='return {question:eligible.length?eligible[Math.floor(Math.random()*eligible.length)]:null,recycled:false,available:pool.length,exhausted:!eligible.length};\n }';
assert.equal(source.split(start).length,2);
const first=source.indexOf(start),last=source.indexOf(end,first);
assert.ok(last>first,'strict compiled selector anchor missing');
const nativeBlock=source.slice(first,last+end.length);
const pool=/const pool=(APPROVED_R128|OPERATIONS_STUDY_PUBLISHED)\.filter\(q=>q.level===level\)/;
assert.ok(pool.test(nativeBlock),'strict compiled pool anchor missing');
const scoped=nativeBlock.replace(start,' if(area==="naturales"&&topic==="Biología"&&subtopic==="Célula"){').replace(pool,'const pool=QA_CELL_STUDY.filter(q=>q.level===level)');
assert.notEqual(scoped,nativeBlock);
const overlay='const QA_CELL_STUDY='+JSON.stringify(study)+';\n'+source.replace(start,scoped+'\n'+start);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8'};
const server=createServer(async(req,res)=>{try{
 let path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(path!==root&&!path.startsWith(root+sep))throw Error('outside dist');
 if((await stat(path)).isDirectory())path=join(path,'index.html');
 res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream'});res.end(await readFile(path));
}catch{res.writeHead(404);res.end('Not found')}});
const require=createRequire(import.meta.url),{chromium}=require(process.env.ADM_PLAYWRIGHT_ROOT+'/node_modules/playwright');
const normalize=s=>s.replace(/\s+/g,' ').trim();
const queue=study.slice(),records=[];
let browser;
try{
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
 const base='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true});
 async function worker(){
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(base+'/'))external.push(r.url())});
  page.on('dialog',d=>d.accept());
  await page.route('**/data/questionBank.js',route=>route.fulfill({contentType:'text/javascript',body:overlay}));
  const action=a=>page.locator('button[data-action="'+a+'"]');
  try{
   await page.goto(base);
   while(queue.length){
    const q=queue.shift(),choices=[q.correct,(q.correct+1)%4];
    for(const selected of choices){
     const history=study.filter(x=>x.id!==q.id).map(x=>x.id);
     await page.evaluate(({key,history})=>localStorage.setItem(key,JSON.stringify({studySeen:history})),{key,history});
     await page.reload();
     await action('study').first().click();
     await page.locator('#s-area').selectOption(q.area);
     await page.locator('#s-topic').selectOption(q.topic);
     await page.locator('#s-subtopic').selectOption(q.subtopic);
     await page.locator('#s-level').selectOption(q.level);
     await action('start-study').click();
     assert.equal(normalize(await page.locator('.question-panel h2').innerText()),normalize(q.prompt));
     assert.equal(await action('answer').count(),4);
     assert.equal(await page.locator('.question-panel .feedback,.question-panel .correct').count(),0);
     for(let i=0;i<4;i++)assert.equal(normalize(await action('answer').nth(i).locator('span').nth(1).innerText()),normalize(q.options[i]));
     await action('answer').nth(selected).focus();
     await page.keyboard.press(selected===q.correct?'Enter':'Space');
     const feedback=page.locator('#study-feedback');await feedback.waitFor();
     const expected=distinctOptionFeedback(q,selected);
     const paragraphs=await feedback.locator('p').allTextContents();
     assert.equal(normalize(paragraphs[0]),normalize(q.explanation));
     if(selected!==q.correct){assert.ok(expected&&normalize(paragraphs[1]).includes(normalize(expected)));assert.ok((await feedback.innerText()).includes('Revisa tu respuesta'));}
     else assert.ok((await feedback.innerText()).includes('¡Correcto!'));
     assert.equal(await page.evaluate(()=>document.activeElement.id),'study-feedback');
     assert.equal(await action('answer').evaluateAll(nodes=>nodes.every(n=>n.disabled)),true);
     const seen=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).studySeen,key);
     assert.equal(seen.filter(id=>id===q.id).length,1);
     assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    }
    const row={id:q.id,content_hash:digest(q),level:q.level,bank_role:'estudio',correct_path:true,distractor_path:true,fixture_only:true,semantic_status:'REVIEW',new_pass:0};
    records.push(row);console.log('ADM_CELL_REPAIRED_STUDY_H_ID '+JSON.stringify(row));
   }
  }finally{await page.close()}
 }
 await Promise.all(Array.from({length:4},()=>worker()));
 assert.equal(records.length,150);assert.equal(new Set(records.map(q=>q.id)).size,150);
 const receipt={authority:'CELL_REPAIRED_STUDY_BROWSER_SUBCHECK_NO_PASS',checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),fixture_only:true,records,summary:{ids:150,response_paths:300,correct:150,distractor:150,new_pass:0},limitations:'Actual compiled UI and copied strict selector body with candidate-only pool in browser response. Not publication; no full selector count reconciliation or all distractors exercised.'};
 mkdirSync('reports',{recursive:true});writeFileSync('reports/adm-cell-repaired-study-browser.json',JSON.stringify(receipt,null,2)+'\n');
 console.log('ADM_CELL_REPAIRED_STUDY_H_SUMMARY '+JSON.stringify(receipt.summary));
}finally{await browser?.close();if(server.listening){server.closeAllConnections();await new Promise(r=>server.close(r))}}
