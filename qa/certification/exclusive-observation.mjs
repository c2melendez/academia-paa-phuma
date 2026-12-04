// Read-only STEM projection of the actual exclusive build; never grant admission.
import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';
import {prepareStudyC09Publication} from './operations-study-c09-admission.mjs';
import {prepareExclusivePublication} from './exclusive-operations-admission.mjs';
export function exclusiveObservation(checkout,build,prepared=prepareExclusivePublication()){
 assert.match(checkout,/^[0-9a-f]{40}$/);
 assert.deepEqual(build.EXCLUSIVE_BANK,prepared.bank);
 assert.deepEqual(build.EXCLUSIVE_ADMISSIONS,prepared.admissions);
 assert.equal(prepared.full_exam_enabled,false);
 const byId=new Map(prepared.records.map(r=>[r.id,r]));
 assert.equal(byId.size,prepared.records.length);
 assert.equal(prepared.semantic_pass,prepared.admissions.length);
 assert.equal(new Set(prepared.admissions.map(r=>r.id)).size,prepared.admissions.length);
 const records=prepared.admissions.map(r=>{
  const d=byId.get(r.id),q=build.EXCLUSIVE_BANK.find(q=>q.id===r.id);
  assert.ok(d&&q&&q.bankRole==='simulacro'&&r.bank_role==='simulacro'&&r.semantic_status==='PASS_SEMANTIC'&&r.oracle_status==='VERIFIED');
  assert.equal(r.content_hash,digest(q));assert.equal(d.content_hash,r.content_hash);
  assert.deepEqual(r.criteria,d.criteria);
  assert.ok([...'ABCDEFGH'].every(k=>r.criteria[k].status==='ASSESSED_SUFFICIENT'&&Number.isInteger(r.criteria[k].score)&&r.criteria[k].score>=3&&r.criteria[k].score<=4));
  assert.equal(r.criteria.B.oracle_status,'VERIFIED');
  return {id:r.id,content_hash:r.content_hash,reviewed_content_hash:d.reviewed_content_hash,
   bank_role:r.bank_role,scope:{area:q.area,topic:q.topic,subtopic:q.subtopic,level:q.level},
   criteria_revision:d.criteria_revision,semantic_status:r.semantic_status,oracle_status:r.oracle_status,
   scores:Object.fromEntries([...'ABCDEFGH'].map(k=>[k,r.criteria[k].score])),
   publication:r.publication,teacher_status:r.teacher_status,empirical_status:r.empirical_status};
 });
 return {schema:1,authority:'NATIVE_EXCLUSIVE_BUILD_OBSERVATION_NO_NEW_PASS',repository:'c2melendez/academia-paa-phuma',checkout,
  scope:'MAT-ARIT-01',inventory:prepared.bank.length,semantic_pass:records.length,records,
  full_exam_enabled:false,new_pass:0};
}

/** Current Study selector observation, deliberately separate from the shared legacy inventory.
 * Retained records remain historically shared; this is NOT an exclusive-union proof. */
export function studyObservation(checkout,study,legacy,exclusive,prepared=prepareStudyC09Publication()){
 assert.match(checkout,/^[0-9a-f]{40}$/);
 assert.deepEqual(study,prepared.bank,'Study build differs from reviewed projection');
 assert.equal(legacy.authority,'NATIVE_PUBLISHED_SEMANTIC_ADMISSION');
 assert.equal(exclusive.checkout,checkout);
 assert.equal(exclusive.authority,'NATIVE_EXCLUSIVE_BUILD_OBSERVATION_NO_NEW_PASS');
 const old=new Map(legacy.records.map(r=>[r.id,r])),retained=new Map(prepared.retained.map(r=>[r.id,r])),held=new Map(prepared.held.map(r=>[r.id,r])),successors=new Map(prepared.successors.map(r=>[r.id,r])),admitted=new Map(prepared.admissions.map(r=>[r.id,r]));
 const sim=new Set(exclusive.records.map(r=>r.id));
 assert.equal(old.size,legacy.records.length);
 assert.equal(new Set(study.map(q=>q.id)).size,study.length);
 assert.equal(study.length,retained.size+successors.size);
 assert.equal(retained.size+held.size,old.size);
 assert.equal(admitted.size,prepared.admissions.length);
 for(const [id,r] of [...retained,...held]){
  const h=old.get(id);assert.ok(h&&h.content_hash===r.content_hash&&h.semantic_status==='PASS_SEMANTIC'&&h.oracle_status==='VERIFIED','Historical Study identity mismatch');
  assert.ok(!(retained.has(id)&&held.has(id)),'Study partition overlap');
 }
 for(const id of admitted.keys())assert.ok(successors.has(id),'Unknown Study admission');
 const records=study.map(q=>{
  const r=retained.get(q.id),s=successors.get(q.id),a=r?old.get(q.id):admitted.get(q.id),hash=digest(q);
  assert.ok(!held.has(q.id)&&!sim.has(q.id)&&Boolean(r)!==Boolean(s),'Study partition or Sim overlap');
  assert.equal((r??s).content_hash,hash);
  assert.ok(q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Operaciones');
  if(s)assert.ok(!old.has(q.id)&&s.bank_role==='estudio'&&q.bankRole==='estudio');
  if(a){
   assert.equal(a.content_hash,hash);assert.equal(a.semantic_status,'PASS_SEMANTIC');assert.equal(a.oracle_status,'VERIFIED');
   assert.ok([...'ABCDEFGH'].every(k=>a.criteria[k]?.status==='ASSESSED_SUFFICIENT'&&Number.isInteger(a.criteria[k].score)&&a.criteria[k].score>=3&&a.criteria[k].score<=4));
   assert.equal(a.criteria.B.oracle_status,'VERIFIED');
  }
  return {id:q.id,content_hash:hash,bank_role:'estudio',origin:r?'HISTORICAL_RETAINED':'NATIVE_SUCCESSOR',scope:{area:q.area,topic:q.topic,subtopic:q.subtopic,level:q.level},semantic_status:a?'PASS_SEMANTIC':'REVIEW',oracle_status:a?'VERIFIED':s.oracle_status,publication:a?.publication??null};
 });
 const count=records.filter(r=>r.semantic_status==='PASS_SEMANTIC').length;
 assert.equal(count,prepared.active_study_semantic_pass);
 return {schema:1,authority:'NATIVE_STUDY_SELECTOR_OBSERVATION_NO_NEW_PASS',repository:'c2melendez/academia-paa-phuma',checkout,scope:'MAT-ARIT-01',inventory:study.length,semantic_pass:count,retained:retained.size,successors:successors.size,held:held.size,held_ids:[...held.keys()],records,new_pass:0,exclusive_union_verified:false};
}
