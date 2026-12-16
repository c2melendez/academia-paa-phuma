import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fractionsR208Candidates as cohort} from '../data/fractionsR208Candidates.js';
import {inspectFractionCausal} from '../qa/certification/fractions-r215-causal.mjs';
test('R215 independently reconstructs 450 misconception outcomes and verifies feedback alignment',()=>{
 const rows=cohort.map(inspectFractionCausal);
 assert.equal(rows.length,150);assert.equal(rows.flatMap(x=>x.wrong).length,450);
 assert.equal(new Set(rows.map(x=>x.family)).size,15);
 assert.ok(rows.every(r=>r.semantic_status==='REVIEW'));
 for(const [i,r] of rows.entries())console.log('ADM_R215_FRACTION_ID '+JSON.stringify({id:r.id,content_hash:createHash('sha256').update(JSON.stringify(cohort[i])).digest('hex'),subcheck:r.subcheck,wrong_count:r.wrong.length,semantic_status:r.semantic_status}));
 console.log('ADM_R215_FRACTIONS '+JSON.stringify({items:150,wrong_checks:450,repair_ids:20,semantic_pass:0}));
});
test('R215 fails on incorrect wrong-option arithmetic or explanation despite correct key',()=>{
 const q=cohort.find(x=>x.familyId==='r208-cociente'),i=(q.correct+1)%4;
 const bad=[...q.options];bad[i]='999';
 assert.throws(()=>inspectFractionCausal({...q,options:bad}),/wrong option not reconstructed/);
 assert.throws(()=>inspectFractionCausal({...q,optionExplanations:{...q.optionExplanations,[i]:'Respuesta incorrecta. '+q.explanation}}),/wrong feedback not causal/);
});
test('R215: rechaza razonamiento falso aunque todas las ramas coincidan y el resultado sea exacto',()=>{
 for(const q of cohort){
  const changed=structuredClone(q);
  const falseStep='Suma todos los números.'+q.explanation.slice(q.explanation.lastIndexOf(' Resultado:'));
  changed.explanation=changed.wrongExplanation=falseStep;
  for(let j=0;j<4;j++)changed.optionExplanations[j]=q.optionExplanations[j].replace(q.explanation,falseStep);
  assert.throws(()=>inspectFractionCausal(changed),/unverified reasoning/,q.id);
  assert.throws(()=>inspectFractionCausal({...q,wrongExplanation:falseStep}),/unverified reasoning/,q.id);
 }
});
