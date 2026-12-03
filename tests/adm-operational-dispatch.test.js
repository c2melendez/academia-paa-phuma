import test from 'node:test';
import assert from 'node:assert/strict';
import {buildBatches} from '../qa/certification/production-batches.mjs';
const scope=(sub,level='basico')=>JSON.stringify(['naturales','Biología',sub,level]);
const task=(id,sub,stage,criteria,level)=>({id,hash:'a'.repeat(64),scope:scope(sub,level),stage,criteria});
test('ADM v1.8 prioritizes admission, retains exceptions and counts subtopics rather than levels',()=>{
 const tasks=[task('a','Célula','SUBMIT_NATIVE_ADJUDICATION',[]),task('b','Célula','COMPLETE_CRITERIA',['G'],'avanzado'),task('c','Genética','REPAIR',['B']),task('d','Tejidos','RESOLVE_BLOCKERS',['G'])];
 const result=buildBatches(tasks);const d=result.adm_operational;
 assert.equal(d.admission_candidates,1);assert.equal(d.proposal_allowed_in_observed_scope,false);assert.equal(d.eligible_fronts,2);assert.equal(d.front_gap,3);
 assert.deepEqual(d.first_wave.flatMap(b=>b.items.map(i=>i.id)),['a']);assert.equal(result.unique_ids,4);assert.equal(result.new_pass,0);
 const next=buildBatches(tasks.slice(1)).adm_operational;assert.equal(next.admission_candidates,0);assert.equal(next.proposal_allowed_in_observed_scope,true);assert.equal(next.first_wave.length,3);
});
test('ADM v1.8 cannot schedule incomplete submission as ready',()=>assert.throws(()=>buildBatches([task('x','Célula','SUBMIT_NATIVE_ADJUDICATION',['B'])]),/incomplete submission/));
