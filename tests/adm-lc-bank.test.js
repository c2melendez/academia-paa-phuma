import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {preflightLC,levels,scope} from '../qa/certification/lc-bank.mjs';
import {solveLC} from '../qa/certification/lc-oracle.mjs';
import {allocateExclusiveSubtopic} from '../src/certification/exclusiveSubtopic.js';
test('Lectura crítica · 177 claves, sin transferir aprobación a la reserva',()=>{
 const rows=preflightLC();
 const contract=JSON.parse(readFileSync(new URL('../qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json',import.meta.url)));
 const quota=contract.areas.flatMap(a=>a.subtopics).find(x=>x.subtopic===scope);
 assert.deepEqual(quota.reference_forms,[2,2,1,2,2]);
 for(const q of rows){
  const key=q.options[q.correct];
  assert.equal(solveLC(q.prompt,q.options),key);
  assert.throws(()=>solveLC(q.prompt,q.options.filter(x=>x!==key)));
  assert.throws(()=>solveLC(q.prompt,[...q.options,key]));
 }
 for(const level of levels){
  const pool=rows.filter(q=>q.level===level&&q.bankRole==='simulacro');
  const spec={...quota,area:'espanol',level};
  const preview=allocateExclusiveSubtopic(pool,spec,{candidatePreview:true});
  assert.deepEqual(preview.forms.map(x=>x.length),quota.reference_forms);
  assert.throws(()=>allocateExclusiveSubtopic(pool,spec),/Déficit/);
 }
 assert.throws(()=>preflightLC(rows.map((q,i)=>i?q:{...q,correct:(q.correct+1)%4})));
 assert.throws(()=>preflightLC([...rows.slice(1),rows[1]]));
});
test('LC · la proyección conserva opciones distintas y rechaza una serie intercambiada',()=>{
 const all=preflightLC(), study=all.filter(x=>x.bankRole==='estudio');
 assert.equal(new Set(study.map(q=>JSON.stringify([...q.options].sort()))).size,150);
 const q=study.find(r=>r.prompt.includes('en términos relativos'));
 const flipped=q.prompt.replace(/y en el sur, de (\d+) a (\d+)/,(_,a,b)=>'y en el sur, de '+a+' a '+(+b+25));
 const weaker=q.prompt.replace(/y en el sur, de (\d+) a (\d+)/,(_,a,b)=>'y en el sur, de '+a+' a '+(+b-10));
 assert.notEqual(solveLC(flipped,q.options),solveLC(weaker,q.options));
 const one=study.find(r=>r.prompt.includes('juicio editorial'));
 assert.throws(()=>solveLC(one.prompt.replace(/al menos \d+/,'al menos 500'),one.options));
});
