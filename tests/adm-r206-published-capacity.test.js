import test from 'node:test';
import assert from 'node:assert/strict';
import {publishedCapacity} from '../qa/certification/published-capacity.mjs';
const q=i=>({id:'fixture-'+i,area:'matematicas',topic:'Aritmética',subtopic:'Proporciones',level:'basico',prompt:'Calcule el valor proporcional del dato '+i,options:['a','b','c','d'],answer:0});
const approved=item=>({id:item.id,semantic_status:'PASS_SEMANTIC',oracle_status:'VERIFIED',criteria:Object.fromEntries([...'ABCDEFGH'].map(k=>[k,{score:3}]))});
test('R206 measures real five-session study capacity and keeps published/certified populations separate',()=>{
 const bank=Array.from({length:50},(_,i)=>q(i)),result=publishedCapacity(bank,bank.slice(0,40).map(approved));
 const scope=r=>r.study.find(x=>x.area==='matematicas'&&x.subtopic==='Proporciones'&&x.level==='basico');
 assert.equal(result.authority,'CAPACITY_OBSERVATION_ONLY_NO_NEW_PASS');
 assert.equal(scope(result.published).complete_sessions,5);
 assert.equal(new Set(scope(result.published).session_ids.flat()).size,50);
 assert.equal(scope(result.native_certified_minimum).complete_sessions,4);
 assert.equal(scope(result.native_certified_minimum).missing_at_least,10);
 assert.equal(result.exam_target_positions,1800);
 assert.equal(result.published.study_target,150*result.catalog_subtopics);
 assert.ok(result.published.exam.every(e=>e.complete_forms===0));
});
test('R206 does not count normalized duplicate stimuli as distinct study slots',()=>{
 const bank=Array.from({length:50},(_,i)=>q(i));bank[49].prompt=bank[0].prompt;
 const r=publishedCapacity(bank,[]);
 const scope=r.published.study.find(x=>x.subtopic==='Proporciones'&&x.level==='basico');
 assert.equal(scope.distinct_inventory,49);assert.equal(scope.complete_sessions,4);
});
test('R206 fails closed on duplicate admission, missing ID, missing B or candidate lifecycle',()=>{
 const item=q(0),r=approved(item);
 assert.throws(()=>publishedCapacity([item],[r,r]),/duplicate native admission/);
 assert.throws(()=>publishedCapacity([item],[approved(q(1))]),/invalid native admission/);
 assert.throws(()=>publishedCapacity([item],[{...r,oracle_status:'REVIEW'}]),/invalid native admission/);
 assert.throws(()=>publishedCapacity([{...item,candidateOnly:true}],[r]),/candidate in certified projection/);
});
