import test from 'node:test';
import assert from 'node:assert/strict';
import {buildBatches,simBatches} from '../qa/certification/production-batches.mjs';
import {digest,buildIndex} from '../qa/certification/incremental-index.mjs';
import {auditIdentities} from '../src/certification/identity.js';
const scope=(sub,level='basico')=>JSON.stringify(['naturales','Biología',sub,level]);
const task=(id,sub,stage,criteria,level)=>({id,hash:'a'.repeat(64),scope:scope(sub,level),stage,criteria});
test('ADM v1.8 prioritizes admission, retains exceptions and counts subtopics rather than levels',()=>{
 const tasks=[task('a','Célula','SUBMIT_NATIVE_ADJUDICATION',[]),task('b','Célula','COMPLETE_CRITERIA',['G'],'avanzado'),task('c','Genética','REPAIR',['B']),task('d','Tejidos','RESOLVE_BLOCKERS',['G'])];
 const result=buildBatches(tasks);const d=result.adm_operational;
 assert.equal(d.admission_candidates,1);assert.equal(d.proposal_allowed_in_observed_scope,false);assert.equal(d.eligible_fronts,2);assert.equal(d.front_gap,3);
 assert.deepEqual(d.first_wave.flatMap(b=>b.items.map(i=>i.id)),['a','c','d']);assert.equal(result.unique_ids,4);assert.equal(result.new_pass,0);
 const next=buildBatches(tasks.slice(1)).adm_operational;assert.equal(next.admission_candidates,0);assert.equal(next.proposal_allowed_in_observed_scope,true);assert.equal(next.first_wave.length,3);
});
test('STEM-06: admission does not serialize independent fronts, but preserves same-subtopic writer exclusion',()=>{
 const tasks=[task('a','Célula','SUBMIT_NATIVE_ADJUDICATION',[]),task('b','Célula','COMPLETE_CRITERIA',['G'],'avanzado'),task('c','Genética','REPAIR',['B']),task('d','Tejidos','REVALIDATE',['H']),task('e','Genética','SUBMIT_NATIVE_ADJUDICATION',[],'intermedio'),task('f','Ecología','COMPLETE_CRITERIA',['F'])];
 const report=buildBatches(tasks),d=report.adm_operational;
 assert.equal(d.admission_candidates,2);
 assert.equal(d.proposal_allowed_in_observed_scope,false);
 assert.deepEqual(d.first_wave.flatMap(b=>b.items.map(i=>i.id)),['a','e','f','d']);
 assert.deepEqual([...report.batches.flatMap(b=>b.items.map(i=>i.id))].sort(),['a','b','c','d','e','f']);
 assert.deepEqual(buildBatches([...tasks].reverse()).adm_operational.first_wave,d.first_wave);
 assert.equal(report.new_pass,0);
 assert.equal(report.authority,'WORK_BATCHES_ONLY_NO_PASS_NO_REUSE');
 // Once existing admissions are recovered, no deferred task is lost.
 const remaining=buildBatches(tasks.filter(t=>t.stage!=='SUBMIT_NATIVE_ADJUDICATION'));
 assert.equal(remaining.adm_operational.first_wave.length,4);
 assert.equal(remaining.unique_ids,4);
});
test('ADM v1.8 cannot schedule incomplete submission as ready',()=>assert.throws(()=>buildBatches([task('x','Célula','SUBMIT_NATIVE_ADJUDICATION',['B'])]),/incomplete submission/));

test('DEP-04 routes explicitly stale criteria to localized revalidation without altering historical routing',()=>{
 const bank=[{id:'x',area:'naturales',topic:'Biología',subtopic:'Célula',level:'basico'}];
 const hash=digest(bank[0]);
 const entry={id:'x',content_hash:hash,semantic_status:'REVIEW',technical_check:'NOT_APPLICABLE_TO_PILOT',reasons:[]};
 const index={semanticPromotionAuthorized:false,entries:[entry]};
 const rubric=Object.fromEntries([...'ABCDEFGH'].map(k=>[k,{status:'ASSESSED_SUFFICIENT',score:3,reason:'fixture',evidence:[{fixture:true}],...(k==='B'?{oracle_status:'VERIFIED'}:{})}]));
 rubric.H={...rubric.H,status:'ASSESSED_INSUFFICIENT',score:2};
 const record={id:'x',content_hash:hash,semantic_status:'REVIEW',decision:'REPAIR',criteria:rubric,pending:['H'],insufficient:['H']};
 const report={authority:'DOSSIER_ASSEMBLY_ONLY_NO_PASS_NO_REUSE',new_pass:0,records:[record]};
 const dispatch=r=>simBatches(index,{...report,records:[r]},bank);
 assert.equal(dispatch(record).batches[0].stage,'REPAIR');
 const current={...record,criteria_revision:'7.11',stale_criteria:['H']};
 const result=dispatch(current);assert.equal(result.batches[0].stage,'REVALIDATE');assert.deepEqual(result.batches[0].criteria,['H']);assert.equal(result.new_pass,0);
 assert.equal(result.adm_operational.admission_candidates,0);
 const mixed={...current,criteria:{...rubric,C:{...rubric.C,status:'ASSESSED_INSUFFICIENT',score:2}}};
 assert.equal(dispatch(mixed).batches[0].stage,'REPAIR');assert.deepEqual(dispatch(mixed).batches[0].criteria,['C']);
 entry.reasons=['STIMULUS_COLLISION'];assert.equal(dispatch(current).batches[0].stage,'RESOLVE_BLOCKERS');entry.reasons=[];
 entry.technical_check='REVALIDATE_CHECK';assert.deepEqual(dispatch(current).batches[0].criteria,['B','H']);
 assert.throws(()=>dispatch({...current,stale_criteria:['Z']}),/invalid current stale criteria/);
});


test('STEM-05/06 binds every dispatched dossier to the actual bank, not two matching stale hashes',()=>{
 const q={id:'qa-live',area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level:'basico',bankVersion:3,prompt:'2 + 3',options:['4','5','6','7'],correct:1,explanation:'Sumar.'};
 const bank=[q],idx=b=>buildIndex(b,auditIdentities(b),[],digest('fixture dependencies'));
 const index=idx(bank),entry=index.entries[0];
 const rubric=Object.fromEntries([...'ABCDEFGH'].map(k=>[k,{status:'ASSESSED_SUFFICIENT',score:3,reason:'fixture',evidence:[{fixture:true}],...(k==='B'?{oracle_status:'VERIFIED'}:{})}]));
 const record={id:q.id,content_hash:entry.content_hash,semantic_status:'REVIEW',decision:'SUBMIT_NATIVE_ADJUDICATION',criteria_revision:'7.11',stale_criteria:[],criteria:rubric,pending:[],insufficient:[]};
 const report={authority:'DOSSIER_ASSEMBLY_ONLY_NO_PASS_NO_REUSE',new_pass:0,records:[record]};
 const ready=simBatches(index,report,bank);
 assert.equal(ready.adm_operational.admission_candidates,1);
 assert.equal(ready.new_pass,0);
 for(const patch of [{correct:0},{prompt:'3 + 3'},{explanation:'Changed feedback'},{level:'avanzado'},{options:['4','5','6','8']}]){
  const changed=[{...q,...patch}];
  assert.throws(()=>simBatches(index,report,changed),/stale native bank identity/);
  assert.throws(()=>simBatches(idx(changed),report,changed),/invalid native dossier/);
 }
 // Changing property order alone preserves canonical native identity.
 const reordered=Object.fromEntries(Object.entries(q).reverse());
 assert.deepEqual(simBatches(index,report,[reordered]),ready);
 const historical={...record};delete historical.criteria_revision;delete historical.stale_criteria;
 assert.throws(()=>simBatches(index,{...report,records:[historical]},[{...q,correct:0}]),/stale native bank identity/);
});


test('STEM-06: first wave has one writer per curricular front even when admissions, families or levels split into several batches',()=>{
 const tasks=[
  {...task('a','Célula','SUBMIT_NATIVE_ADJUDICATION',[]),family:'f1'},
  {...task('b','Célula','SUBMIT_NATIVE_ADJUDICATION',[]),family:'f1'},
  {...task('c','Célula','SUBMIT_NATIVE_ADJUDICATION',[],'avanzado'),family:'f2'},
  task('d','Célula','COMPLETE_CRITERIA',['G']),
  task('e','Genética','COMPLETE_CRITERIA',['F']),
  task('f','Genética','REPAIR',['B'],'intermedio'),
  task('g','Tejidos','RESOLVE_BLOCKERS',['G']),
  task('h','Ecología','REVALIDATE',['H'])
 ];
 const report=buildBatches(tasks,1),d=report.adm_operational,lanes=d.writer_lanes;
 assert.equal(report.unique_ids,8);assert.equal(report.batches.length,8);
 assert.equal(d.admission_candidates,3);assert.equal(d.first_wave.length,4);
 assert.equal(new Set(lanes.map(l=>l.writer_scope)).size,4);
 assert.deepEqual(lanes.flatMap(l=>l.serial_batch_indices).sort((a,b)=>a-b),[0,1,2,3,4,5,6,7]);
 assert.deepEqual(d.first_wave,lanes.map(l=>report.batches[l.serial_batch_indices[0]]));
 const cell=lanes.find(l=>JSON.parse(l.writer_scope)[2]==='Célula');
 assert.deepEqual(cell.serial_batch_indices.map(i=>report.batches[i].stage),['SUBMIT_NATIVE_ADJUDICATION','SUBMIT_NATIVE_ADJUDICATION','SUBMIT_NATIVE_ADJUDICATION','COMPLETE_CRITERIA']);
 assert.deepEqual(lanes.flatMap(l=>l.serial_batch_indices.flatMap(i=>report.batches[i].items.map(x=>x.id))).sort(),tasks.map(t=>t.id).sort());
 assert.deepEqual(buildBatches([...tasks].reverse(),1),report);
 assert.equal(report.new_pass,0);
 const next=buildBatches(tasks.filter(t=>t.id!==report.batches[cell.serial_batch_indices[0]].items[0].id),1);
 assert.equal(next.adm_operational.admission_candidates,2);
 assert.equal(next.adm_operational.first_wave.filter(b=>JSON.parse(b.scope)[2]==='Célula').length,1);
 assert.deepEqual(buildBatches([]).adm_operational.writer_lanes,[]);
});
