import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareTeacherBundle,preparePublicTeacherBundle,prepareArithmeticTeacherBundle,projectProportionsStudy,projectProportionsStudySources} from '../scripts/export-revision-docente.mjs';
import {validateTeacherBundle,filterTeacherRows} from '../src/revision-docente.js';
test('teacher local review consumes the 342 exact native questions, without admission',()=>{
 const b=prepareTeacherBundle();assert.equal(validateTeacherBundle(b),b);assert.equal(b.rows.length,342);
 for(const s of ['Operaciones','Célula'])for(const l of ['basico','intermedio','avanzado']){
  assert.equal(filterTeacherRows(b,s,'estudio',l).length,50);
  assert.equal(filterTeacherRows(b,s,'simulacro',l).length,s==='Operaciones'?8:6);
 }
 assert.equal(b.rows.find(q=>q.id==='adm-sim-exam-operaciones-avanzado-05').options[3],'238');
 assert.match(b.rows.find(q=>q.id==='adm-estudio-celula-intermedio-034').prompt,/respaldada directamente/);
 assert.equal(b.rows.filter(q=>q.review_status!=='REVIEW_DOCENTE').length,0);
 const invalid=structuredClone(b);invalid.rows[0].correct=4;assert.throws(()=>validateTeacherBundle(invalid));
 const duplicate=structuredClone(b);duplicate.rows[0].id=duplicate.rows[1].id;assert.throws(()=>validateTeacherBundle(duplicate));
 assert.throws(()=>validateTeacherBundle({...b,rows:b.rows.slice(1)}));
});

test('public teacher projection reuses exactly 150 native Proporciones Study rows; original 342 remain unchanged',()=>{
 const old=prepareTeacherBundle(),expanded=preparePublicTeacherBundle();
 assert.equal(validateTeacherBundle(expanded),expanded);
 assert.equal(expanded.rows.length,492);
 assert.deepEqual(expanded.rows.slice(0,342),old.rows);
 for(const l of ['basico','intermedio','avanzado']){
  assert.equal(filterTeacherRows(expanded,'Proporciones','estudio',l).length,50);
  assert.equal(filterTeacherRows(expanded,'Proporciones','simulacro',l).length,0);
 }
 const invalid=structuredClone(expanded);invalid.rows.at(-1).role='simulacro';assert.throws(()=>validateTeacherBundle(invalid));
 const noProfile=structuredClone(expanded);delete noProfile.profile;assert.throws(()=>validateTeacherBundle(noProfile));
 assert.throws(()=>validateTeacherBundle({...expanded,rows:expanded.rows.slice(1)}));
});

import {prepareProportions} from '../qa/certification/proportions-r183-admission.mjs';
import {fractionsR208Candidates} from '../data/fractionsR208Candidates.js';
import {percentagesR207Candidates} from '../data/percentagesR207Candidates.js';
test('batch: 300 existing review-only arithmetic rows and three exact Study replacements',()=>{
 const historical=preparePublicTeacherBundle(),original=prepareProportions().records.map(r=>r.live),study=projectProportionsStudy(original);
 const b=prepareArithmeticTeacherBundle(study);assert.equal(validateTeacherBundle(b),b);assert.equal(b.rows.length,792);
 assert.deepEqual(b.rows.slice(0,342),historical.rows.slice(0,342));
 const oldIds=new Set(original.map(q=>q.id));assert.equal(study.filter(q=>oldIds.has(q.id)).length,147);
 assert.equal(study.filter(q=>!oldIds.has(q.id)).length,3);
 const byId=new Map([...fractionsR208Candidates,...percentagesR207Candidates].map(q=>[q.id,q]));
 const candidates=b.rows.filter(q=>q.candidate_only===true);assert.equal(candidates.length,300);
 for(const row of candidates){const q=byId.get(row.id);assert.ok(q);assert.equal(row.prompt,q.prompt);assert.deepEqual(row.options,q.options);assert.equal(row.correct,q.correct);assert.equal(row.role,'estudio');}
 for(const subtopic of ['Fracciones','Porcentajes'])for(const level of ['basico','intermedio','avanzado'])assert.equal(filterTeacherRows(b,subtopic,'estudio',level).length,50);
 const bad=structuredClone(b);bad.rows.at(-1).role='simulacro';assert.throws(()=>validateTeacherBundle(bad));
 const stale=structuredClone(original);stale.find(q=>q.id==='adm-r169-proporciones-basico-0-9').prompt+=' alterado';assert.throws(()=>projectProportionsStudy(stale));
});

import {readFileSync} from 'node:fs';
test('PR-07 Pages projection displays remaining dedicated Study items and preserves Cell projection anchors',async()=>{
 const original=prepareProportions().records.map(r=>r.live),study=projectProportionsStudy(original);
 const rawUI=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 // R128/Proporciones insert this guard in dist, not src. Reproduce only
 // that upstream transformation here; the existing Pages browser audit
 // below the real build exercises the composed artifact.
 const upstream='study.q=pick.question;study.recycled=pick.recycled;';
 assert.equal(rawUI.split(upstream).length,2);
 const ui=rawUI.replace(upstream,()=> 'if(pick.exhausted)alert("Completaste los 50 reactivos inéditos de "+study.subtopic+" de este nivel. No se reutilizarán automáticamente.");'+upstream);
 const bank='import {APPROVED_PROPORTIONS} from "./approvedProportions.js";\nexport function nextStudy({area,topic,subtopic,level,history=[]}){\n const pool=APPROVED_PROPORTIONS.filter(q=>q.level===level),used=new Set(history),remaining=pool.filter(q=>!used.has(q.id)),counts=new Map();\n return {remaining:remaining.length};\n}\n';
 const result=projectProportionsStudySources(bank,ui);
 assert.equal(result.bank.split('export function nextStudy({area,topic,subtopic,level,history=[]}){').length,2);
 assert.equal(result.ui.split(';const count=BANK.filter').length,2);
 assert.equal(result.ui.split('if(pick.exhausted)alert(').length,2);
 assert.equal(result.ui.split('📚 ${count} preguntas disponibles para esta combinación. Las no contestadas tendrán prioridad.').length,2);
 const source='export const APPROVED_PROPORTIONS='+JSON.stringify(original)+';export const PROPORTIONS_STUDY='+JSON.stringify(study)+';';
 const mod=await import('data:text/javascript;base64,'+Buffer.from(result.bank.replace('./approvedProportions.js','data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).toString('base64'));
 for(const level of ['basico','intermedio','avanzado']){
  const scope={area:'matematicas',topic:'Aritmética',subtopic:'Proporciones',level},ids=study.filter(q=>q.level===level).map(q=>q.id);
  for(const n of [0,49,50]){
   const history=ids.slice(0,n);assert.equal(mod.proportionsStudyAvailability(scope,history).length,50-n);
   assert.equal(mod.nextStudy({...scope,history}).remaining,50-n);
  }
 }
 assert.equal(mod.proportionsStudyAvailability({area:'naturales',topic:'Biología',subtopic:'Célula',level:'basico'},[]),null);
 assert.match(result.ui,/proportionsAvailable\?\.length\?\?count/);
 assert.match(result.ui,/No hay más preguntas inéditas de Proporciones/);
 assert.throws(()=>projectProportionsStudySources(bank.replace('const pool=APPROVED_PROPORTIONS','const pool=STALE'),ui));
 assert.throws(()=>projectProportionsStudySources(bank,ui.replace('function studySetup(){','function changed(){')));
});

import {reconcileProportionsStudyPages,proportionsStudyE1Path} from '../qa/certification/native-admission-segment-current.mjs';
import {reconcileProportionsPublication} from '../qa/certification/proportions-r191-publication.mjs';
test('PR-07 E1: exact published Study role restores three native admissions without inflating historical BANK',()=>{
 const original=prepareProportions().records.map(r=>r.live),study=projectProportionsStudy(original);
 const historical=reconcileProportionsPublication(original);
 const inputs={original,study,historical,legacyBank:original,exclusiveBank:[]};
 const r=reconcileProportionsStudyPages(inputs,{allowRevalidationPending:true});
 assert.equal(r.authority,'REVALIDATION_PENDING');assert.equal(r.semantic_pass,147);
 assert.equal(r.historical_semantic_pass,150);assert.equal(r.retained,147);
 assert.equal(r.successor_semantic_pass,0);assert.equal(r.revalidation_pending,3);
 assert.equal(r.records.length,147);assert.equal(r.pending_records.length,3);
 assert.equal(r.pending_ids.length,3);assert.equal(r.admissions.length,0);
 assert.equal(r.retired_from_study_only.length,3);assert.equal(historical.semantic_pass,150);
 assert.equal(r.publication,null);assert.ok(r.historical_publication);
 assert.ok(r.impacted_dependencies.some(x=>x.path==='scripts/publish-cell-c09-pages.mjs'));
 assert.deepEqual(r.untracked_dependencies.map(x=>x.path).sort(),
  ['scripts/adm92-successors.mjs','scripts/publish-proportions-exam.mjs']);
 assert.equal(r.exclusive_union_verified,false);assert.equal(r.full_exam_enabled,false);assert.equal(r.new_pass,0);
 assert.throws(()=>reconcileProportionsStudyPages(inputs),/Study E1 impacted dependency/);
 const proof=JSON.parse(readFileSync(new URL('../'+proportionsStudyE1Path,import.meta.url),'utf8'));
 const changed=mutate=>{const p=structuredClone(proof);mutate(p);assert.throws(()=>reconcileProportionsStudyPages(inputs,{proof:p,allowRevalidationPending:true}));};
 const read=path=>readFileSync(new URL('../'+path,import.meta.url));
 assert.throws(()=>reconcileProportionsStudyPages(inputs,{read:path=>path==='.github/workflows/pages-docente.yml'?
  Buffer.concat([read(path),Buffer.from(' altered')]):read(path)}),/Study E1 impacted dependency/);
 assert.throws(()=>reconcileProportionsStudyPages(inputs,{read:path=>path==='qa/certification/fractions-r208-teacher.mjs'?Buffer.concat([read(path),Buffer.from(' altered')]):read(path),allowRevalidationPending:true}),/Study E1 impacted dependency/);
 for(const dependency of ['qa/certification/evidence/ADM-MATEMATICAS-01-FRACCIONES-estudio-native-admissions.json','scripts/publish-revision-docente-publica.mjs']){
  assert.throws(()=>reconcileProportionsStudyPages(inputs,{read:path=>path===dependency?
   Buffer.concat([read(path),Buffer.from(' altered')]):read(path),allowRevalidationPending:true}),/Study E1 impacted dependency/);
 }
 changed(p=>p.pages.marker='0'.repeat(40));changed(p=>p.pages.artifact+=1);
 changed(p=>p.records[0].criteria.B.oracle_status='REVIEW');
 changed(p=>p.records[0].criteria.E.reason+=' alterado');
 changed(p=>p.records[0].browser.paths=3);
 changed(p=>p.records[0].previous_selector_id=p.records[1].previous_selector_id);
 changed(p=>p.records[0].content_hash='0'.repeat(64));
 const successor=study.find(q=>q.id===r.pending_records[0].id);
 assert.throws(()=>reconcileProportionsStudyPages({...inputs,exclusiveBank:[successor]},{allowRevalidationPending:true}));
 assert.throws(()=>reconcileProportionsStudyPages({...inputs,legacyBank:[...original,successor]},{allowRevalidationPending:true}));
 assert.throws(()=>reconcileProportionsStudyPages({...inputs,study:study.map(q=>q.id===successor.id?{...q,prompt:q.prompt+' alterado'}:q)},{allowRevalidationPending:true}));
});
