import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {operationsExamCandidates as operations} from '../data/operationsExamCandidates.js';
import {previewExclusivePlan,prepareContractualPlan,contentDigest,emptyExclusiveProgress,beginExclusiveAttempt,completeExclusiveAttempt,resetExclusiveCycle} from '../src/certification/contractualExam.js';
const c=JSON.parse(readFileSync(new URL('../qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json',import.meta.url)));
function fixtures(){return c.levels.flatMap(level=>c.areas.flatMap(a=>a.subtopics.flatMap(s=>s.subtopic==='Operaciones'&&a.id==='matematicas'?[]:Array.from({length:s.per_level},(_,i)=>{
 const id=[level,a.id,s.topic,s.subtopic,i].join('|');return {id,bankRole:'simulacro',area:a.id,topic:s.topic,subtopic:s.subtopic,level,prompt:'QA FIXTURE '+id,options:['1','2','3','4'],correct:0,candidateOnly:true,reviewStatus:'REVIEW'};
 }))));}
test('actual 24 Operations candidates enter five-form preview; other 1776 rows are explicit fixtures, not PASS',()=>{
 const bank=[...operations,...fixtures()],p=previewExclusivePlan(bank,c);assert.equal(p.contractual,false);assert.equal(p.new_pass,0);
 for(const l of c.levels){
  const forms=p.levels[l];assert.deepEqual(forms.map(f=>f.filter(q=>q.subtopic==='Operaciones').length),[2,2,2,1,1]);
  assert.equal(new Set(forms.flat().filter(q=>q.subtopic==='Operaciones').map(q=>q.id)).size,8);
  assert.ok(forms.every(f=>f.length===120));
 }
 assert.throws(()=>beginExclusiveAttempt(p,emptyExclusiveProgress(),'basico'),/Plan no contractual/);
 assert.throws(()=>previewExclusivePlan(operations,c),/Déficit/);
 assert.throws(()=>previewExclusivePlan(bank,c,{excluded:[operations[0]]}),/contaminación/);
 console.log('ADM_OPERACIONES_EXAM_SELECTOR '+JSON.stringify({actual_operations:24,other_fixture_rows:1776,forms:15,contractual:false,new_pass:0}));
});
test('contractual selector rejects candidates and accepts only exact admitted content; no-repeat and resume on synthetic fixtures',async()=>{
 const staged=[...operations,...fixtures()];await assert.rejects(()=>prepareContractualPlan(staged,c,[]),/Déficit/);
 // Synthetic-only positive protocol exercise. These rows are not a native ledger.
 const bank=staged.map(q=>{const {candidateOnly,reviewStatus,semantic_status,...rest}=q;return {...rest,prompt:'QA ONLY '+rest.prompt};});
 const receipts=await Promise.all(bank.map(async q=>({id:q.id,bank_role:'simulacro',semantic_status:'PASS_SEMANTIC',oracle_status:'VERIFIED',content_hash:await contentDigest(q),criteria:Object.fromEntries([...'ABCDEFGH'].map(k=>[k,{score:3}]))})));
 const plan=await prepareContractualPlan(bank,c,receipts);let progress=emptyExclusiveProgress();
 for(let i=0;i<5;i++){
  const r=beginExclusiveAttempt(plan,progress,'basico',1000+i);progress=r.progress;assert.equal(r.attempt.form,i);assert.equal(r.attempt.endsAt-r.attempt.startedAt,170*60000);
  const q=r.attempt.questions[0];progress={...progress,draft:{...progress.draft,answers:{[q.id]:2},index:1}};
  const resumed=beginExclusiveAttempt(plan,progress,'basico',3000);assert.equal(resumed.resumed,true);assert.deepEqual(resumed.attempt,progress.draft);assert.equal(progress.exposed.basico.length,(i+1)*120);
  progress=completeExclusiveAttempt(plan,progress);
 }
 assert.equal(new Set(progress.exposed.basico).size,600);assert.throws(()=>beginExclusiveAttempt(plan,progress,'basico'),/agotado/);assert.throws(()=>resetExclusiveCycle(plan,progress,'basico'),/no autorizado/);assert.equal(resetExclusiveCycle(plan,progress,'basico',true).exposed.basico.length,0);
 await assert.rejects(()=>prepareContractualPlan(bank.map((q,i)=>i===0?{...q,prompt:q.prompt+' mutado'}:q),c,receipts),/identidad material inválida/);
 await assert.rejects(()=>prepareContractualPlan(bank,c,receipts.slice(1)),/Déficit/);
 await assert.rejects(()=>prepareContractualPlan(staged,c,receipts),/Admisión/);
});
