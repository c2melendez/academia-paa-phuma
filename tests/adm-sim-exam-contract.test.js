import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AREAS,LEVELS} from '../src/catalog.js';
const c=JSON.parse(readFileSync(new URL('../qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json',import.meta.url)));
const sum=xs=>xs.reduce((a,b)=>a+b,0);
test('ADM-SIM-EXAM-001: complete catalog and exact minimum quotas',()=>{
 assert.equal(c.contract_id,'ADM-SIM-EXAM-001');assert.equal(c.version,'1.0');
 assert.deepEqual(c.levels,LEVELS.map(x=>x.id));
 assert.equal(c.areas.length,5);assert.equal(c.forms_per_level,5);assert.equal(c.questions_per_form,120);
 assert.equal(c.duration_minutes,170);assert.equal(c.alternatives,4);assert.equal(c.correct_answers,1);
 assert.equal(c.bank_role,'simulacro');assert.deepEqual(c.excluded_roles,['estudio','play','repaso']);
 assert.deepEqual(c.areas.map(a=>a.subtopics.length),[22,21,19,20,8]);
 const ids=new Set();
 for(const a of c.areas){
  const actual=AREAS.find(x=>x.id===a.id);assert.ok(actual);
  assert.equal(a.per_form,actual.count);
  assert.deepEqual(a.subtopics.map(r=>[r.topic,r.subtopic]),Object.entries(actual.topics).flatMap(([t,ss])=>ss.map(s=>[t,s])));
  assert.equal(a.per_level,5*a.per_form);assert.equal(a.total,3*a.per_level);
  assert.equal(sum(a.subtopics.map(r=>r.per_level)),a.per_level);
  assert.equal(sum(a.subtopics.map(r=>r.total)),a.total);
  for(const r of a.subtopics){
   const key=JSON.stringify([a.id,r.topic,r.subtopic]);assert.ok(!ids.has(key));ids.add(key);
   assert.ok(Number.isSafeInteger(r.per_level)&&r.per_level>0);assert.equal(r.total,3*r.per_level);
   assert.equal(r.reference_forms.length,5);assert.ok(r.reference_forms.every(x=>Number.isSafeInteger(x)&&x>=0));assert.equal(sum(r.reference_forms),r.per_level);
  }
  for(let i=0;i<5;i++)assert.equal(sum(a.subtopics.map(r=>r.reference_forms[i])),a.per_form);
 }
 assert.equal(ids.size,90);assert.equal(sum(c.areas.map(a=>a.per_form)),120);
 assert.equal(sum(c.areas.map(a=>a.per_level)),600);assert.equal(sum(c.areas.map(a=>a.total)),1800);
 assert.equal(c.combined_unique_target,c.play_total+c.study_total+c.total);
 const quota=(id,s)=>c.areas.find(a=>a.id===id).subtopics.find(x=>x.subtopic===s).per_level;
 assert.equal(quota('matematicas','Operaciones'),8);assert.equal(quota('espanol','Idea principal'),9);assert.equal(quota('naturales','Célula'),6);
 console.log('ADM_SIM_EXAM_001 '+JSON.stringify({subtopics:ids.size,strata:270,forms:15,slots:1800,semantic_pass:0,runtime_integrated:false}));
});
