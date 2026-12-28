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
