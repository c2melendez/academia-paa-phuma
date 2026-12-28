import test from 'node:test';
import assert from 'node:assert/strict';
import {inferIdea} from '../qa/certification/ip-study-oracle.mjs';
import {checkCoverage,reviewStudy,readReview} from '../qa/certification/ip-c09.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
const p=readReview(),r=reviewStudy();
test('IP · 69 puestos conservados, 81 vacantes cubiertas, tres transferencias y 450 Juegos sin doble recuento',()=>{
 assert.deepEqual([r.study.length,r.exam.length,r.records.length,r.new_pass,r.full_exam_enabled,r.c09],[150,27,177,0,false,'OPEN']);
 assert.equal(r.study.filter(q=>q.id.startsWith('adm-estudio-')).length,81);
 assert.equal(new Set(Object.values(p.reverse).flat()).size,450);
 assert.equal(p.cases.reduce((n,x)=>n+x.length-1,0),900);
 assert.equal(digest(r.study.map(({reviewStatus,candidateOnly,semantic_status,...q})=>q)),p.environment.ideaStudy);
});
test('IP · resolución sin clave y rechazo de ambigüedad en cada sucesor',()=>{
 for(const q of r.study.slice(6)){
  const {passage,options}=q,answer=inferIdea({passage,options:[...options].reverse()}).answer;
  assert.equal(answer,options[q.correct]);
  assert.throws(()=>inferIdea({passage,options:options.filter(x=>x!==answer)}));
  assert.throws(()=>inferIdea({passage,options:[...options,answer]}));
 }
});
test('IP · C09 rechaza ruta huérfana, cuota, evidencia, criterio y versión ajena',()=>{
 const bad=structuredClone(r.records);
 bad[0].transfer='IP-T3';assert.throws(()=>checkCoverage(bad,p.reverse));
 assert.throws(()=>checkCoverage(r.records.slice(1),p.reverse));
 assert.throws(()=>checkCoverage(r.records,{...p.reverse,'IP-02':[]}));
 const stale=structuredClone(r.records);stale.at(-1).criteria.B.oracle_status='REVIEW';assert.throws(()=>checkCoverage(stale,p.reverse));
 const copy=structuredClone(r.study);copy[20].options.reverse();assert.throws(()=>reviewStudy(p,copy));
 const h=readReview();h.cases[1].pop();assert.throws(()=>reviewStudy(h,r.study));
});

import {publishedIdeas,readIdeaE1} from '../qa/certification/ip-c09.mjs';
test('IP · E1 conserva cada expediente, el examen deshabilitado y el corte previo',()=>{
 const e=readIdeaE1(),x=publishedIdeas(e);
 assert.deepEqual([x.study.length,x.exam.length,x.full_exam_enabled,x.c09],[150,27,false,'PASS']);
 assert.equal(r.c09,'OPEN');
 const all=[...x.study,...x.exam];
 assert.equal(new Set(all.map(q=>q.id)).size,177);
 for(const q of all){
  assert.equal(q.semantic_status,'PASS_SEMANTIC');
  assert.equal(q.oracle_status,'VERIFIED');
  assert.equal(q.publication.checkout,e.checkout);
  assert.equal(q.teacher_status,'PENDING');
  assert.equal(q.empirical_status,'NOT_RUN');
  for(const k of 'ABCDEFGH')assert.ok(q.criteria[k].score>=3);
 }
});
test('IP · E1 rechaza cambios en Pages, CI, identidad, transferencia y examen',()=>{
 for(const mutate of [e=>e.pages.marker='0'.repeat(40),e=>e.ci.conclusion='failure',
  e=>e.study_rows.pop(),e=>e.rows[0].content_hash='0'.repeat(64),e=>e.coverage[2].transfer='IP-T1',
  e=>e.full_exam_enabled=true]){
  const e=readIdeaE1();mutate(e);assert.throws(()=>publishedIdeas(e));
 }
});

test('IP · versiones públicas de Estudio y Simulacro, reserva contractual y rechazo de clave alterada',async()=>{
 const {joinIdeaAdmissions}=await import('../scripts/ip-study-selector.mjs');
 const {readFileSync}=await import('node:fs');
 const clean=({candidateOnly,reviewStatus,semantic_status,...q})=>q;
 const study=r.study.map(clean),exam=r.exam.map(clean);
 const contract=JSON.parse(readFileSync('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json'));
 const input={CONTRACT:contract,EXCLUSIVE_BANK:exam,EXCLUSIVE_ADMISSIONS:[]};
 const accepted=publishedIdeas();
 assert.equal((await joinIdeaAdmissions(input,study,accepted)).length,27);
 exam[0].correct=(exam[0].correct+1)%4;
 await assert.rejects(joinIdeaAdmissions(input,study,accepted),/./);
});
