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
   if(i<14){assert.notEqual(stimulusKey(basic),stimulusKey(q));assert.equal(q.reusedBasic,false);assert.equal(q.reviewStatus,'REVIEW');assert.equal(q.predecessor.id,q.id);assert.equal(q.topic,basic.topic);assert.equal(q.subtopic,basic.subtopic);assert.equal(Object.keys(q.optionExplanations).length,4);}
   else {assert.equal(stimulusKey(basic),stimulusKey(q));assert.equal(q.reusedBasic,true);}
  }
 }
 const audit=auditIdentities(BANK);
 const collisions=new Set(audit.stimulusCollisions.flatMap(g=>g.ids));
 const repaired=BANK.filter(q=>q.predecessor?.kind==='legacy-level-reframe');
 assert.equal(repaired.length,28);assert.equal(new Set(repaired.map(stimulusKey)).size,28);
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
 assert.equal(index.size,989);
});
