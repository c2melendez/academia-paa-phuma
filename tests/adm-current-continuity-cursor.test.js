import test from 'node:test';
import assert from 'node:assert/strict';
import {buildBatches} from '../qa/certification/production-batches.mjs';
import {currentContinuityCursor} from '../qa/certification/current-continuity-cursor.mjs';
const task=(id,sub,stage,criteria)=>({id,hash:'a'.repeat(64),scope:JSON.stringify(['naturales','Biología',sub,'basico']),stage,criteria});
test('current cursor derives admission priority and independent work from actual native batches, not historical index priorities',()=>{
 const tasks=[task('z','Célula','SUBMIT_NATIVE_ADJUDICATION',[]),task('held','Célula','COMPLETE_CRITERIA',['G']),task('a','Genética','COMPLETE_CRITERIA',['H']),task('b','Tejidos','RESOLVE_BLOCKERS',['G'])];
 const plan=buildBatches(tasks),before=structuredClone(plan),cursor=currentContinuityCursor(plan);
 assert.deepEqual(cursor.ids,['z','a','b']);
 assert.equal(cursor.action,'RECOVER_NATIVE_FIRST_WAVE');
 assert.equal(cursor.initial_eligible_ids,3);assert.equal(cursor.remaining_native_ids,4);
 assert.equal(cursor.authority,'CURRENT_NATIVE_CURSOR_ONLY_NO_PASS_NO_REUSE');
 assert.deepEqual(plan,before);
 assert.deepEqual(currentContinuityCursor(buildBatches([...tasks].reverse())),cursor);
});
test('initial limit never truncates native work, no promotion and invalid plans fail closed',()=>{
 const plan=buildBatches(Array.from({length:100},(_,i)=>task('id-'+String(i).padStart(3,'0'),'Célula','COMPLETE_CRITERIA',['B'])));
 const cursor=currentContinuityCursor(plan);
 assert.equal(cursor.ids.length,80);assert.equal(cursor.initial_eligible_ids,100);assert.equal(cursor.remaining_native_ids,100);
 assert.equal(plan.unique_ids,100);assert.equal(plan.new_pass,0);
 assert.deepEqual(currentContinuityCursor(buildBatches([])).ids,[]);
 assert.equal(currentContinuityCursor(buildBatches([])).action,'RECONCILE_NATIVE_CONTINUITY');
 assert.throws(()=>currentContinuityCursor({...plan,new_pass:1}),/authority/);
 assert.throws(()=>currentContinuityCursor(plan,81),/limit/);
 assert.throws(()=>currentContinuityCursor({...plan,unique_ids:99}),/inventory/);
 const wave=plan.adm_operational.first_wave;
 const forged={...plan,adm_operational:{...plan.adm_operational,first_wave:[{...wave[0],stage:'SUBMIT_NATIVE_ADJUDICATION'}]}};
 assert.throws(()=>currentContinuityCursor(forged),/not in native/);
 assert.throws(()=>currentContinuityCursor({...plan,adm_operational:{...plan.adm_operational,first_wave:[wave[0],wave[0]]}}),/overlapping/);
 assert.throws(()=>currentContinuityCursor({...plan,adm_operational:{...plan.adm_operational,first_wave:[]}}),/missing current/);
});


test('STEM-06/08 integrated writer lanes and active cursor preserve deferred same-front batches',()=>{
 const tasks=[task('a','Célula','SUBMIT_NATIVE_ADJUDICATION',[]),task('b','Célula','SUBMIT_NATIVE_ADJUDICATION',[]),task('c','Célula','COMPLETE_CRITERIA',['G']),task('d','Genética','REPAIR',['B']),task('e','Tejidos','REVALIDATE',['H'])];
 const plan=buildBatches(tasks,1),cursor=currentContinuityCursor(plan);
 assert.equal(plan.adm_operational.writer_lanes.length,3);
 assert.deepEqual(cursor.ids,['a','d','e']);
 assert.equal(cursor.initial_eligible_ids,3);assert.equal(cursor.remaining_native_ids,5);
 assert.deepEqual(plan.batches.flatMap(b=>b.items.map(x=>x.id)).sort(),tasks.map(t=>t.id).sort());
 const next=currentContinuityCursor(buildBatches(tasks.filter(t=>t.id!=='a'),1));
 assert.deepEqual(next.ids,['b','d','e']);
 assert.equal(next.remaining_native_ids,4);
});

test('STEM-06: cursor rejects omitted fronts, later same-writer batches and forged lane partitions',()=>{
 const tasks=[task('a','Célula','SUBMIT_NATIVE_ADJUDICATION',[]),
  task('b','Célula','COMPLETE_CRITERIA',['G']),
  task('c','Genética','REPAIR',['B']),task('d','Tejidos','REVALIDATE',['H'])];
 const plan=buildBatches(tasks,1),wave=plan.adm_operational.first_wave;
 const withWave=first_wave=>({...plan,adm_operational:{...plan.adm_operational,first_wave}});
 assert.deepEqual(currentContinuityCursor(plan).ids,['a','c','d']);
 assert.throws(()=>currentContinuityCursor(withWave(wave.slice(0,2))),/native writer heads/);
 const later=plan.batches.find(b=>b.items[0].id==='b');
 assert.throws(()=>currentContinuityCursor(withWave([later,...wave.slice(1)])),/native writer heads/);
 assert.throws(()=>currentContinuityCursor(withWave([...wave,later])),/native writer heads/);
 assert.throws(()=>currentContinuityCursor(withWave([...wave].reverse())),/native writer heads/);
 for(const mutate of [
  lanes=>lanes.pop(),lanes=>lanes[0].serial_batch_indices.pop(),
  lanes=>lanes[0].serial_batch_indices.reverse(),
  lanes=>lanes[0].serial_batch_indices.push(lanes[1].serial_batch_indices[0]),
  lanes=>lanes[0].writer_scope=lanes[1].writer_scope
 ]){
  const copy=structuredClone(plan);mutate(copy.adm_operational.writer_lanes);
  assert.throws(()=>currentContinuityCursor(copy),/invalid native writer lanes/);
 }
 assert.deepEqual(currentContinuityCursor(plan).ids,['a','c','d']);
});
