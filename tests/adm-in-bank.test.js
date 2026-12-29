import test from 'node:test';
import assert from 'node:assert/strict';
import {preflightIN,inspectIN,scope} from '../qa/certification/in-bank.mjs';
import {solveIN} from '../qa/certification/in-oracle.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {teacherQuotas,PUBLIC_PROFILE} from '../src/revision-docente.js';
import {BANK} from '../data/questionBank.js';
test('IN · 21 predecesores, 156 vacantes, 3 objetivos por nivel y banco',()=>{
 const rows=preflightIN();
 assert.equal(rows.filter(q=>BANK.some(x=>x.id===q.id)).length,21);
 assert.equal(digest(rows),'2f72fd1482524d2af36a8a861b355971a74677c7c381e0a9892768cdee78dccd');
 for(const q of rows){
  assert.equal(solveIN(q.prompt,q.options.slice().sort()).answer,q.options[q.correct]);
  assert.throws(()=>inspectIN({...q,correct:(q.correct+1)%4}));
  assert.throws(()=>solveIN(q.prompt,q.options.filter((_,i)=>i!==q.correct)));
 }
 assert.throws(()=>preflightIN([...rows.slice(1),rows[1]]));
});
test('IN · sin cuota implícita ni cambio de cupos anteriores',()=>{
 const profile=per_level=>teacherQuotas({profile:PUBLIC_PROFILE,releases:[{subtopic:'Idea principal',per_level:9},{subtopic:scope,per_level}]});
 assert.throws(()=>profile(7));
 assert.deepEqual(profile(9)[scope],{estudio:50,simulacro:9});
 assert.deepEqual(profile(9)['Idea principal'],{estudio:50,simulacro:9});
});
