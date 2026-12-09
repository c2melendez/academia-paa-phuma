import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareTeacherBundle,preparePublicTeacherBundle} from '../scripts/export-revision-docente.mjs';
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
