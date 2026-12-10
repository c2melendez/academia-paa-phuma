// Real browser exercise of the production UI, not an automatic H or PASS grant.
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BANK,generateExam} from '../data/questionBank.js';
import {distinctOptionFeedback} from '../src/feedback.js';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.ADM_PLAYWRIGHT_ROOT+'/node_modules/playwright');
const base='http://127.0.0.1:4173',key='academia-paa-phuma-v1';
const cohort=BANK.filter(q=>q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Operaciones');
assert.equal(cohort.length,18);
const server=spawn(process.execPath,['scripts/dev.mjs'],{stdio:'inherit'});
let browser;
const records=[];
const norm=s=>s.replace(/\s+/g,' ').trim();
try{
 for(let i=0;i<50;i++){try{if((await fetch(base)).ok)break}catch{}if(i===49)throw Error('server not ready');await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({headless:true});
 for(const q of cohort){
  const row={id:q.id,content_hash:createHash('sha256').update(JSON.stringify(q)).digest('hex'),study_paths:0,exam_review_paths:0,checks:[]};
  for(let choice=0;choice<q.options.length;choice++){
   const page=await browser.newPage();
   try{
    const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
    // A genuine 120-item exam, with the target ID first; preserve area quotas.
    const generated=generateExam(q.level,[]).questions;
    assert.equal(generated.length,120);
    let questions=generated.slice(),pos=questions.findIndex(x=>x.id===q.id);
    if(pos<0){pos=questions.findIndex(x=>x.area===q.area);assert.ok(pos>=0);questions[pos]=q}
    [questions[0],questions[pos]]=[questions[pos],questions[0]];
    assert.equal(new Set(questions.map(x=>x.id)).size,120);
    const draft={level:q.level,questions,index:0,answers:{},flagged:[],answersCount:0,endsAt:Date.now()+170*60000,startedAt:Date.now(),elapsedByQuestion:{},activeSince:null};
    await page.addInitScript(({key,history,draft})=>localStorage.setItem(key,JSON.stringify({studySeen:history,draft})),{key,history:BANK.filter(x=>x.id!==q.id).map(x=>x.id),draft});
    await page.goto(base);
    const action=a=>page.locator('button[data-action="'+a+'"]');
    await action('study').first().click();
    await page.locator('#s-area').selectOption(q.area);
    await page.locator('#s-topic').selectOption(q.topic);
    await page.locator('#s-subtopic').selectOption(q.subtopic);
    await page.locator('#s-level').selectOption(q.level);
    await action('start-study').click();
    assert.equal(norm(await page.locator('.question-panel h2').innerText()),norm(q.prompt));
    assert.equal(await action('answer').count(),4);
    assert.equal(await page.locator('.question-panel .correct,.question-panel .feedback').count(),0);
    const selected=action('answer').nth(choice);
    assert.ok(norm(await selected.innerText()).includes(norm(String(q.options[choice]))));
    await selected.focus();await page.keyboard.press('Enter');
    const feedback=page.locator('#study-feedback');
    await feedback.waitFor();
    assert.ok(norm(await feedback.innerText()).includes(norm(q.explanation)));
    assert.ok((await feedback.innerText()).includes(choice===q.correct?'¡Correcto!':'Revisa tu respuesta'));
    assert.equal(await page.evaluate(()=>document.activeElement.id),'study-feedback');
    assert.equal(await action('answer').count(),4);
    for(let i=0;i<4;i++)assert.ok(await action('answer').nth(i).isDisabled());
    const cause=distinctOptionFeedback(q,choice);
    if(cause)assert.ok(norm(await feedback.innerText()).includes(norm(cause)));
    assert.ok(await action('next-study').isEnabled());row.study_paths++;
    await action('exam').first().click();await action('resume-exam').click();
    assert.equal(norm(await page.locator('.question-panel h2').innerText()),norm(q.prompt));
    assert.equal(await action('exam-answer').count(),4);
    assert.equal(await page.locator('.question-panel .correct,.question-panel .incorrect,.question-panel .feedback').count(),0);
    await action('exam-answer').nth(choice).focus();await page.keyboard.press('Space');
    assert.equal(await action('exam-answer').nth(choice).getAttribute('aria-pressed'),'true');
    for(let i=0;i<4;i++)if(i!==choice)assert.equal(await action('exam-answer').nth(i).getAttribute('aria-pressed'),'false');
    assert.equal(await page.locator('.question-panel .correct,.question-panel .incorrect,.question-panel .feedback').count(),0);
    await action('finish-exam').click();await action('review-exam').click();
    assert.equal(norm(await page.locator('.question-panel h2').innerText()),norm(q.prompt));
    assert.ok(norm(await page.locator('.question-panel .feedback').innerText()).includes(norm(q.explanation)));
    assert.ok((await page.locator('.question-panel .option.correct').innerText()).includes('Correcta'));
    if(choice!==q.correct)assert.ok((await page.locator('.question-panel .option.incorrect').innerText()).includes('Tu respuesta'));
    if(cause)assert.ok(norm(await page.locator('.question-panel .feedback').innerText()).includes(norm(cause)));
    assert.deepEqual(errors,[]);row.exam_review_paths++;
   }finally{await page.close()}
  }
  row.checks=['keyboard_enter_space','visible_text_feedback','focus_after_study','disabled_after_study','exam_no_key_display','aria_pressed_choice','review_text_status','per_option_feedback'];
  row.semantic_status='REVIEW';row.H_status='BROWSER_SUBCHECK_EXECUTED';
  records.push(row);console.log('SIM_R88_H_ID '+JSON.stringify(row));
 }
 assert.equal(records.length,18);assert.ok(records.every(r=>r.study_paths===4&&r.exam_review_paths===4));
 mkdirSync('reports',{recursive:true});
 writeFileSync('reports/adm-r88-browser-h.json',JSON.stringify({authority:'BROWSER_SUBCHECK_NO_SEMANTIC_PASS',checkout:process.env.GITHUB_SHA??null,run_id:process.env.GITHUB_RUN_ID??null,records,summary:{ids:18,study_paths:72,exam_review_paths:72,new_pass:0},limits:'Chromium keyboard and DOM checks; not screen-reader, contrast, full H, teacher or empirical certification.'},null,2));
}finally{await browser?.close();server.kill()}
