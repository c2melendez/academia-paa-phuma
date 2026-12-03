import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {operationsExamCandidates as rows} from '../data/operationsExamCandidates.js';
import {allocateExclusiveSubtopic} from '../src/certification/exclusiveSubtopic.js';
const contract=JSON.parse(readFileSync(new URL('../qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json',import.meta.url)));
test('Operaciones: reserve five forms per level without recycling, never count preview as certified',()=>{
 const area=contract.areas.find(a=>a.id==='matematicas'),quota=area.subtopics.find(s=>s.subtopic==='Operaciones');
 for(const level of contract.levels){
  const scope={...quota,area:area.id,level},pool=rows.filter(q=>q.level===level);
  const p=allocateExclusiveSubtopic(pool,scope,{candidatePreview:true});
  assert.deepEqual(p.forms.map(x=>x.length),[2,2,2,1,1]);assert.equal(new Set(p.forms.flat().map(q=>q.id)).size,8);assert.equal(p.contractual,false);
  assert.throws(()=>allocateExclusiveSubtopic(pool,scope),/Déficit/);
  assert.throws(()=>allocateExclusiveSubtopic([...pool,pool[0]],scope,{candidatePreview:true}),/Identidad/);
  assert.throws(()=>allocateExclusiveSubtopic(pool.slice(1),scope,{candidatePreview:true}),/Déficit/);
  assert.throws(()=>allocateExclusiveSubtopic([{...pool[0],bankRole:'estudio'},...pool.slice(1)],scope,{candidatePreview:true}),/Identidad/);
 }
 console.log('ADM_OPERACIONES_EXAM_ALLOCATION '+JSON.stringify({levels:3,forms:15,slots:24,contractual:false,new_pass:0}));
});
