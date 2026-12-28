import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {AREAS,LEVELS} from '../src/catalog.js';
import {stimulusKey,auditIdentities,eligibility} from '../src/certification/identity.js';
import {assembleFreshExam,ExamCapacityError} from '../src/certification/freshExam.js';
const q=(id,prompt,extra={})=>({id,prompt,area:'blandas',level:'basico',options:['a','b','c','d'],correct:0,...extra});
const fixture=[q('a','Pregunta A'),q('b','Pregunta B'),q('c','Pregunta C'),q('a2','  PREGUNTA A  ',{options:['d','c','b','a'],correct:3})];
test('identity ignores option order and superficial wrappers but preserves meaning',()=>{
 assert.equal(stimulusKey(fixture[0]),stimulusKey(fixture[3]));
 assert.equal(stimulusKey(q('1','Examina el texto o enunciado y elige la opción más precisa. Pregunta A Justifica mentalmente tu elección atendiendo al contexto.')),stimulusKey(fixture[0]));
 assert.notEqual(stimulusKey(q('x','Calcula 2+3')),stimulusKey(q('y','Calcula 2-3')));
 assert.notEqual(stimulusKey(q('x','¿Qué se infiere?',{passage:'texto 1'})),stimulusKey(q('y','¿Qué se infiere?',{passage:'texto 2'})));
 assert.notEqual(stimulusKey(q('x','Lee la gráfica',{visual:{values:[1,2]}})),stimulusKey(q('y','Lee la gráfica',{visual:{values:[2,1]}})));
 assert.equal(auditIdentities(fixture).stimulusCollisions.length,1);
});
test('history excludes aliases, exhaustion never recycles and unknown history blocks',()=>{
 assert.deepEqual(eligibility(fixture,['a']).eligible.map(x=>x.id),['b','c']);
 const area=[{id:'blandas',count:2}];
 const a=assembleFreshExam(fixture,area,'basico',['a'],()=>0.5);
 assert.deepEqual(new Set(a.questions.map(x=>x.id)),new Set(['b','c']));
 assert.equal(a.repeats,0);
 assert.throws(()=>assembleFreshExam(fixture,area,'basico',['a','b']),ExamCapacityError);
 assert.throws(()=>assembleFreshExam(fixture,area,'basico',['old-id']),ExamCapacityError);
});
test('declared math families not repeated; insufficient distinct families fail closed',()=>{
 const items=Array.from({length:10},(_,i)=>q('m'+i,'Calc '+i,{area:'matematicas',familyId:'one',visual:{values:[i]}}));
 assert.throws(()=>assembleFreshExam(items,[{id:'matematicas',count:4}],'basico'),ExamCapacityError);
});
test('real bank distinguishes repaired Spanish R1/R2 successors from remaining cosmetic aliases',()=>{
 const index=new Map(BANK.map(q=>[q.id,q]));
 for(let i=0;i<36;i++){
  const basic=index.get('espanol-basico-'+i);
  for(const level of ['intermedio','avanzado']){
   const q=index.get('espanol-'+level+'-'+i);
   if(i<20){assert.notEqual(stimulusKey(basic),stimulusKey(q));assert.equal(q.reusedBasic,false);assert.equal(q.reviewStatus,'REVIEW');assert.equal(q.predecessor.id,q.id);assert.equal(q.topic,basic.topic);assert.equal(q.subtopic,basic.subtopic);assert.equal(Object.keys(q.optionExplanations).length,4);}
   else {assert.equal(stimulusKey(basic),stimulusKey(q));assert.equal(q.reusedBasic,true);}
  }
 }
 const audit=auditIdentities(BANK);
 const collisions=new Set(audit.stimulusCollisions.flatMap(g=>g.ids));
 const repaired=BANK.filter(q=>q.predecessor?.kind==='legacy-level-reframe');
 assert.equal(repaired.length,40);assert.equal(new Set(repaired.map(stimulusKey)).size,40);
 for(const q of repaired)assert.ok(!collisions.has(q.id),q.id);
 assert.equal(audit.semanticPass,0);
});
test('candidate never returns an invalid form; deficits explicitly reported',()=>{
 for(const {id:level} of LEVELS){
  let history=[];
  for(let n=0;n<4;n++){
   let result;
   try{result=assembleFreshExam(BANK,AREAS,level,history,()=>0.61803398875);}
   catch(e){assert.ok(e instanceof ExamCapacityError);break;}
   assert.equal(result.questions.length,120);
   assert.equal(new Set(result.questions.map(stimulusKey)).size,120);
   assert.equal(new Set(result.questions.map(q=>q.id)).size,120);
   assert.ok(result.questions.every(q=>!history.includes(q.id)&&!q.reusedBasic));
   const families=result.questions.filter(q=>q.area==='matematicas'&&q.familyId).map(q=>q.familyId);
   assert.equal(families.length,new Set(families).size);
   for(const a of AREAS)assert.equal(result.questions.filter(q=>q.area===a.id).length,a.count);
   history.push(...result.questions.map(q=>q.id));
  }
 }
});

test('R6: four vocabulary successors preserve competency and distinguish the contextual inference',()=>{
 const expected={
 'espanol-intermedio-12':['Temporal, pendiente de una decisión definitiva.','mientras se estudiaban'],
 'espanol-intermedio-13':['Desigual.','contraste'],
 'espanol-avanzado-12':['Significa improductiva y cuestiona los resultados, no la cantidad de intervenciones.','uso figurado'],
 'espanol-avanzado-13':['El hallazgo ofrece una pista que merece investigarse, sin demostrar todavía la conclusión.','grado de evidencia']
 };
 const index=new Map(BANK.map(q=>[q.id,q]));
 const audit=auditIdentities(BANK),collision=new Set(audit.stimulusCollisions.flatMap(g=>g.ids));
 for(const [id,[answer,reason]] of Object.entries(expected)){
  const q=index.get(id);
  assert.equal(q.subtopic,'Vocabulario en contexto');
  assert.equal(q.options[q.correct],answer);
  assert.ok(q.explanation.toLowerCase().includes(reason.toLowerCase()),id);
  assert.equal(q.reviewStatus,'REVIEW');assert.equal(q.reusedBasic,false);
  assert.ok(!collision.has(id),id);
  assert.equal(new Set(q.options).size,4);
  for(let i=0;i<4;i++)if(i!==q.correct){assert.ok(q.optionExplanations[i].endsWith(q.explanation));assert.ok(q.optionExplanations[i].length>q.explanation.length+10);}
 }
 assert.equal(index.size,1042);
});

test('R83: twelve original successors of cosmetic aliases with independently reviewed responses',()=>{
 const expected={
  "espanol-intermedio-14": "Basado en criterios verificables, no en preferencias particulares.",
  "espanol-intermedio-15": "Que puede llevarse a cabo dadas las condiciones disponibles.",
  "espanol-intermedio-16": "entregaron",
  "espanol-intermedio-17": "útiles",
  "espanol-intermedio-18": "detenidamente",
  "espanol-intermedio-19": "nos",
  "espanol-avanzado-14": "Aspira a una evaluación controlable por evidencias, aunque sus criterios parten de decisiones explícitas.",
  "espanol-avanzado-15": "La operación es posible desde el punto de vista técnico, pero su viabilidad financiera no está establecida.",
  "espanol-avanzado-16": "podrán",
  "espanol-avanzado-17": "Solo en la primera, porque caracteriza a informes.",
  "espanol-avanzado-18": "En la segunda oración: rápido modifica respondió.",
  "espanol-avanzado-19": "En la primera es artículo; en la segunda es pronombre personal átono de complemento directo."
};
 const index=new Map(BANK.map(q=>[q.id,q]));
 for(const [id,answer] of Object.entries(expected)){
  const q=index.get(id);assert.ok(q,id);assert.equal(q.options[q.correct],answer,id);
  assert.equal(q.reusedBasic,false,id);assert.equal(q.reviewStatus,'REVIEW');
  assert.equal(new Set(q.options).size,4);
  assert.ok(q.explanation.length>100);
  const errors=q.options.flatMap((_,i)=>i===q.correct?[]:[q.optionExplanations[i]]);
  assert.equal(new Set(errors).size,3);assert.ok(errors.every(e=>e.endsWith(q.explanation)&&e.length>q.explanation.length+20));
 }
 const audit=auditIdentities(BANK),collisions=new Set(audit.stimulusCollisions.flatMap(g=>g.ids));
 assert.ok(Object.keys(expected).every(id=>!collisions.has(id)));
 console.log('R83_SPANISH_REPAIR '+JSON.stringify({changed:Object.keys(expected).length,local_exact_collision_ids:Object.keys(expected).filter(id=>collisions.has(id)).length,semantic_pass:0}));
});

import {productivityReview} from '../qa/certification/macro-coverage.mjs';
import {currentContinuityCursor} from '../qa/certification/current-continuity-cursor.mjs';
import {buildBatches} from '../qa/certification/production-batches.mjs';

test('STEM-15: compare three positive windows, never count CI or duplicate time',async()=>{
 const {selectSacWork}=await import('../qa/certification/macro-coverage.mjs');
 const {readFileSync:read}=await import('node:fs');
 const {projection:p}=JSON.parse(read('qa/certification/stem-adm-matrix-2026-12-16.json')).stem15_performance;
 const ids=Array.from({length:18},(_,i)=>'test-'+i);
 const select=(input=p,writers={},work=ids,binding=p.binding)=>selectSacWork(input,binding,'a'.repeat(40),writers,'MAT-ARIT-01',work);
 assert.equal(select().action,'INVESTIGATE');
 assert.deepEqual(select().ids,ids);
 assert.equal(select().active_hours,null);
 assert.equal(select(p,{'id:test-3':'owner'}).action,'WAIT');
 assert.deepEqual(select(p,{'MAT-ARIT-01':'owner'}).ids,[]);
 const lane=subtopic=>buildBatches([{scope:JSON.stringify(['matematicas','Aritmética',subtopic,'avanzado']),
  id:ids[0],hash:'a'.repeat(64),criteria:['G'],stage:'COMPLETE_CRITERIA'}]).adm_operational.writer_lanes[0].writer_scope;
 const held=select(p,{[lane('Operaciones')]:'owner'});
 assert.equal(held.action,'WAIT');
 assert.equal(held.recovery,'RECOVER_EXISTING');
 assert.deepEqual(held.ids,[]);
 assert.equal(select(p,{[lane('Fracciones')]:'other'}).action,'INVESTIGATE');
 assert.equal(select(p,{},[...ids,ids[0]]).action,'RECOVER_EVIDENCE');
 assert.equal(select(p,{},ids,'0'.repeat(64)).action,'RECOVER_EVIDENCE');
 for(const change of [{repository:'other'},{cohort_sha256:'0'.repeat(64)},{end:p.window.start},{rate_active:0}]){
  assert.equal(select({...p,window:{...p.window,...change}}).action,'RECOVER_EVIDENCE');
 }
 assert.equal(select({...p,advice:{...p.advice,action:'UNKNOWN'}}).action,'RECOVER_EVIDENCE');
 const row=(window_id,n)=>({window_id,comparison_scope:'cell/one-bank/reviewed',net_semantic_pass:n,
  active_seconds:1800,integrated:0,published:0,ci_green:50});
 const windows=[row('a',10),row('b',12),row('c',9)];
 const report=productivityReview({windows,current:row('d',6)});
 assert.equal(report.net_pass_per_active_hour,12);
 assert.equal(report.prior_positive_median,20);
 assert.equal(report.intervention_required,true);
 assert.equal(productivityReview({windows,current:row('d',7)}).intervention_required,false);
 const untimed={...row('d',0),active_seconds:null};
 assert.equal(productivityReview({windows,current:untimed}).net_pass_per_active_hour,null);
 assert.throws(()=>productivityReview({windows:[untimed],current:untimed}),/duplicate/);
 const cohort={...untimed,eligible:4,eligible_admitted:2,eligible_published:1,published:1};
 const rates=productivityReview({current:cohort});
 assert.equal(rates.eligible_to_admitted,0.5);
 assert.equal(rates.admitted_to_published,0.5);
 assert.equal(productivityReview({current:{...cohort,eligible_admitted:0,eligible_published:0}}).admitted_to_published,null);
 for(const current of [{...untimed,window_id:'a'},{...untimed,comparison_scope:'other'},
  {...cohort,eligible_admitted:0},{...cohort,eligible_admitted:5},row('a',3),{...row('d',3),comparison_scope:'other'},{...row('d',3),active_seconds:0}])
  assert.throws(()=>productivityReview({windows,current}),/Invalid productivity/);
});

test('STEM-11: continue all writer heads without starting a second moment',()=>{
 const tasks=Array.from({length:11},(_,i)=>({id:'id'+i,hash:'a'.repeat(64),scope:'s'+(i%3),
  family:'one',stage:'COMPLETE_CRITERIA',criteria:['B']}));
 const plan=buildBatches(tasks,3),cursor=currentContinuityCursor(plan,2);
 const recovered=cursor.same_attempt_recovery.flatMap(g=>{
  const batch=plan.batches[g.batch_index];
  assert.ok(plan.adm_operational.first_wave.includes(batch));
  assert.ok(g.remaining_ids.every(id=>batch.items.some(item=>item.id===id)));
  return g.remaining_ids;
 });
 const ids=[...cursor.ids,...recovered];
 assert.equal(ids.length,9);assert.equal(new Set(ids).size,9);
 assert.equal(cursor.remaining_native_ids,11);
 assert.throws(()=>currentContinuityCursor(plan,81));
});

test('STEM-15: missing active time cannot silently select an older baseline',()=>{
 const row=(window_id,net_semantic_pass=10,active_seconds=3600)=>({
  window_id,comparison_scope:'cell/reviewed',net_semantic_pass,active_seconds,integrated:0,published:0});
 const windows=[row('a'),row('b'),row('c'),row('d',2,null)];
 const check=current=>productivityReview({windows,current});
 const gap=check(row('e',1));
 assert.equal(gap.prior_positive_median,null);
 assert.equal(gap.below_70_percent,null);
 assert.equal(gap.rate_action,'MEASURE_AND_CONTINUE');
 assert.equal(gap.intervention_required,false);
 assert.equal(check({...row('e',1),revoked:1}).intervention_required,true);
 windows.push(row('e',0,null));
 assert.equal(check(row('f',0)).intervention_required,true);
 windows.push(row('f'),row('g'),row('h'));
 assert.equal(check(row('i',6)).rate_action,'DIAGNOSE');
 assert.equal(check(row('i',7)).rate_action,'CONTINUE');
 assert.equal(check(row('i',7,null)).rate_action,'MEASURE_AND_CONTINUE');
});
