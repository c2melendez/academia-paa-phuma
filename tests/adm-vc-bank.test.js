import test from 'node:test';
import assert from 'node:assert/strict';
import {preflightVC,inspectVC,scope} from '../qa/certification/vc-bank.mjs';
import {solveVC} from '../qa/certification/vc-oracle.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {teacherQuotas,PUBLIC_PROFILE} from '../src/revision-docente.js';
import {BANK} from '../data/questionBank.js';
test('VC · 14 predecesores, 154 vacantes, 5 objetivos por nivel y banco',()=>{
 const rows=preflightVC();
 assert.equal(rows.filter(q=>BANK.some(x=>x.id===q.id)).length,14);
 assert.equal(digest(rows),'e3ea1b230bc78ad166d29e1e0e859585053b83325614c9cd356bbf120a35ad83');
 for(const q of rows){
  assert.equal(solveVC(q.prompt,q.options.slice().sort()).answer,q.options[q.correct]);
  assert.throws(()=>inspectVC({...q,correct:(q.correct+1)%4}));
  assert.throws(()=>solveVC(q.prompt,q.options.filter((_,i)=>i!==q.correct)));
 }
 assert.throws(()=>preflightVC([...rows.slice(1),rows[1]]));
});
test('VC · sin cuota implícita ni cambio de cupos anteriores',()=>{
 const profile=per_level=>teacherQuotas({profile:PUBLIC_PROFILE,releases:[{subtopic:'Idea principal',per_level:9},{subtopic:scope,per_level}]});
 assert.throws(()=>profile(9));
 assert.deepEqual(profile(6)[scope],{estudio:50,simulacro:6});
 assert.deepEqual(profile(6)['Idea principal'],{estudio:50,simulacro:9});
});
