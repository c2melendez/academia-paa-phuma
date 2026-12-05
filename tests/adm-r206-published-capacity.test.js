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


import {combineExclusiveObservations} from '../qa/certification/exclusive-macro-observation.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
test('STEM-01/08 aggregates exact current exclusive observations without a fixed historical cohort count',()=>{
 const sha='a'.repeat(40),contract={bank_role:'simulacro',total:1800,levels:['basico'],areas:[{id:'matematicas',subtopics:[{topic:'Aritmética',subtopic:'Proporciones'},{topic:'Aritmética',subtopic:'Operaciones'}]}]};
 const item=(i,subtopic='Proporciones')=>({...q(i),subtopic,bankRole:'simulacro'});
 const bank=[item(0),item(1,'Operaciones'),item(2,'Operaciones')];
 const admission=q=>({id:q.id,content_hash:digest(q),bank_role:'simulacro',semantic_status:'PASS_SEMANTIC',oracle_status:'VERIFIED',
  criteria:Object.fromEntries([...'ABCDEFGH'].map(k=>[k,{status:'ASSESSED_SUFFICIENT',score:3,...(k==='B'?{oracle_status:'VERIFIED'}:{})}])),
  publication:{checkout:sha,ci_run:1,render_deploy:'dep-fixture'},teacher_status:'PENDING',empirical_status:'NOT_RUN'});
 const admissions=bank.map(admission);
 const row=(q,a)=>({id:q.id,content_hash:a.content_hash,reviewed_content_hash:digest(q),criteria_revision:'7.11',bank_role:a.bank_role,semantic_status:a.semantic_status,oracle_status:a.oracle_status,publication:a.publication,
  teacher_status:a.teacher_status,empirical_status:a.empirical_status,scope:{area:q.area,topic:q.topic,subtopic:q.subtopic,level:q.level},scores:Object.fromEntries([...'ABCDEFGH'].map(k=>[k,3]))});
 const rows=bank.map((q,i)=>row(q,admissions[i]));
 const segment=(scope,subtopic,records)=>({scope,area:'matematicas',topic:'Aritmética',subtopic,records});
 const segments=[segment('p','Proporciones',[rows[0]]),segment('o','Operaciones',rows.slice(1))];
 const build={EXCLUSIVE_BANK:bank,EXCLUSIVE_ADMISSIONS:admissions,CONTRACT:contract};
 const report=combineExclusiveObservations(sha,build,segments);
 assert.equal(report.semantic_pass,3);assert.deepEqual(report.by_scope,{p:1,o:2});assert.equal(report.contract_target,1800);assert.equal(report.new_pass,0);assert.equal(report.full_exam_enabled,false);
 const partial=combineExclusiveObservations(sha,{...build,EXCLUSIVE_ADMISSIONS:admissions.slice(0,2)},[segments[0],segment('o','Operaciones',[rows[1]])]);
 assert.equal(partial.semantic_pass,2);assert.equal(partial.pending,1);
 assert.throws(()=>combineExclusiveObservations(sha,build,[segments[0]]),/unobserved native/);
 assert.throws(()=>combineExclusiveObservations(sha,build,[segments[0],segment('o','Operaciones',[rows[1],rows[1]])]),/duplicate exclusive admission/);
 assert.throws(()=>combineExclusiveObservations(sha,build,[segment('p','Proporciones',[{...rows[0],content_hash:'0'.repeat(64)}]),segments[1]]),/observed hash/);
 assert.throws(()=>combineExclusiveObservations(sha,build,[segment('p','Proporciones',[{...rows[0],scores:{...rows[0].scores,H:4}}]),segments[1]]),/observed rubric/);
 assert.throws(()=>combineExclusiveObservations(sha,build,[segment('p','Operaciones',[rows[0]]),segments[1]]),/scope mismatch/);
 assert.throws(()=>combineExclusiveObservations(sha,{...build,EXCLUSIVE_BANK:[...bank,bank[0]]},segments),/duplicate exclusive inventory/);
});
