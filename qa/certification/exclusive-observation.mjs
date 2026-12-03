// Read-only STEM projection of the actual exclusive build; never grant admission.
import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';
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
