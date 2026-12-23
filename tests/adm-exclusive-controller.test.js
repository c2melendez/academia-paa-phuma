import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createExclusiveController} from '../src/certification/exclusiveController.js';
import {contentDigest} from '../src/certification/contractualExam.js';
const contract=JSON.parse(readFileSync(new URL('../qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json',import.meta.url)));
test('controller refuses empty or unadmitted bank; synthetic-only persistence protocol',async()=>{
 await assert.rejects(()=>createExclusiveController({bank:[],contract,admissions:[]}),/Déficit/);
 const bank=contract.levels.flatMap(level=>contract.areas.flatMap(a=>a.subtopics.flatMap(s=>Array.from({length:s.per_level},(_,i)=>{
 const id=['QA',level,a.id,s.topic,s.subtopic,i].join('|');
 return {id,bankRole:'simulacro',area:a.id,topic:s.topic,subtopic:s.subtopic,level,prompt:'QA ONLY '+id,options:['1','2','3','4'],correct:0};
 }))));
 const admissions=await Promise.all(bank.map(async q=>({id:q.id,bank_role:'simulacro',semantic_status:'PASS_SEMANTIC',oracle_status:'VERIFIED',content_hash:await contentDigest(q),criteria:Object.fromEntries([...'ABCDEFGH'].map(k=>[k,{score:3}]))})));
 const ctl=await createExclusiveController({bank,contract,admissions});
 let progress=null;
 for(let i=0;i<5;i++){
  const r=ctl.start(progress,'basico',1000+i);progress=r.progress;
  assert.equal(r.attempt.form,i);assert.equal(ctl.remaining(progress,'basico'),4-i);
  const q=r.attempt.questions[0].id;const a={...r.attempt,answers:{[q]:2},answersCount:1,flagged:[q],index:1};
  assert.throws(()=>ctl.save(progress,{...a,endsAt:a.endsAt+1}),/reserva/);
  assert.throws(()=>ctl.save(progress,{...a,flagged:['invalid']}),/marcas/);
  assert.throws(()=>ctl.save(progress,{...a,answersCount:0}),/respuestas/);
  assert.throws(()=>ctl.save(progress,{...a,questions:a.questions.slice(1)}),/marcas/);
  progress=ctl.save(progress,a);assert.deepEqual(ctl.resume(progress).attempt,a);
  assert.throws(()=>ctl.start(progress,'intermedio'),/Reanudar/);
  progress=ctl.finish(progress,a);
 }
 assert.equal(new Set(progress.exposed.basico).size,600);
 assert.throws(()=>ctl.start(progress,'basico'),/agotado/);
 assert.throws(()=>ctl.reset(progress,'basico',false),/no autorizado/);
 assert.equal(ctl.remaining(ctl.reset(progress,'basico',true),'basico'),5);
 assert.equal(ctl.remaining(progress,'intermedio'),5);
 console.log('ADM_EXCLUSIVE_CONTROLLER QA_ONLY; no native admissions');
});

test('Pages: persist references only, validate against the reserved form, preserve timing and answers',async()=>{
 const {createExclusiveController:createPages}=await import('../src/certification/exclusiveDraft.js');
 await assert.rejects(createPages({bank:[],contract,admissions:[]}),/Déficit/);
 const bank=contract.levels.flatMap(level=>contract.areas.flatMap(a=>a.subtopics.flatMap(s=>Array.from({length:s.per_level},(_,i)=>{
  const id=['qa-draft',level,a.id,s.topic,s.subtopic,i].join('|');
  return {id,bankRole:'simulacro',area:a.id,topic:s.topic,subtopic:s.subtopic,level,prompt:'QA '+id,
   options:['1','2','3','4'],correct:0,explanation:'private',optionExplanations:{0:'private'}};
 }))));
 const admissions=await Promise.all(bank.map(async q=>({id:q.id,bank_role:'simulacro',semantic_status:'PASS_SEMANTIC',oracle_status:'VERIFIED',content_hash:await contentDigest(q),criteria:Object.fromEntries([...'ABCDEFGH'].map(k=>[k,{score:3}]))})));
 const input={bank,contract,admissions},ctl=await createPages(input);
 const {progress,attempt}=ctl.start(null,'avanzado',3000);
 const id=attempt.questions[0].id;
 assert.equal(progress.draft.questionIds.length,120);
 Object.assign(attempt,{index:1,flagged:[id],answers:{[id]:2},answersCount:1,elapsedByQuestion:{[id]:4}});
 const stored=JSON.parse(JSON.stringify(ctl.save(progress,attempt)));
 for(const p of [progress,stored])assert.doesNotMatch(JSON.stringify(p),/"(questions|correct|explanation|optionExplanations|prompt|options)"|private/);
 assert.deepEqual(ctl.resume(stored).attempt,attempt);
 for(const change of [p=>p.draft.questionIds.reverse(),p=>p.draft.questionIds[0]='absent',
  p=>p.draft.questions=attempt.questions,p=>p.plan_hash='changed',p=>p.draft.endsAt++,
  p=>p.draft.answers[id]=7,p=>p.draft.flagged.push('absent'),p=>p.draft.answersCount++]) {
   const bad=structuredClone(stored);change(bad);assert.throws(()=>ctl.resume(bad));
 }
 const legacy=(await createExclusiveController(input)).start(null,'avanzado',3000);
 assert.deepEqual(ctl.resume(legacy.progress).progress,progress);
 const bad=structuredClone(attempt);bad.questions[0].correct=1;
 assert.throws(()=>ctl.save(stored,bad));
 assert.equal(ctl.finish(stored,attempt).draft,null);
});
