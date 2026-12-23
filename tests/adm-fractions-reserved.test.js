import test from 'node:test';
import assert from 'node:assert/strict';
import {readNativeAdmissionSegment,recoverFractionsExam} from '../qa/certification/native-admission-segment-current.mjs';
import {readFileSync} from 'node:fs';
const load=()=>readNativeAdmissionSegment('MATEMATICAS-01-FRACCIONES','simulacro');
const hex=/^[a-f0-9]{64}$/;

test('Fracciones · segment contains only identities and pending decisions',()=>{
 const a=load();
 assert.equal(a.records.length,24);
 assert.equal(a.criteria_revision,'7.11');
 assert.equal(a.new_pass,0);
 assert.equal(a.publication,null);
 assert.equal(a.publication_pending,true);
 assert.equal(a.full_exam_enabled,false);
 assert.equal(a.activation,false);
 const contract=JSON.parse(readFileSync('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json'));
 const quota=contract.areas.find(x=>x.id==='matematicas').subtopics.find(x=>x.subtopic==='Fracciones');
 assert.equal(a.records.length,quota.total);
 for(const l of contract.levels)assert.equal(a.records.filter(x=>x.level===l).length,quota.per_level);
 for(const field of ['reviewed_content_hash','proposed_live_content_hash','dossier_sha256']){
  assert.equal(new Set(a.records.map(r=>r[field])).size,24);
  for(const r of a.records)assert.match(r[field],hex);
 }
 for(const r of a.records){
  assert.deepEqual(Object.keys(r).sort(),['id','bank_role','level','reviewed_content_hash','proposed_live_content_hash','dossier_sha256','criteria_scores','oracle_status','decision','semantic_status','teacher_status','empirical_status'].sort());
  assert.match(r.criteria_scores,/^[34]{8}$/);
  assert.equal(r.decision,'ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION');
  assert.equal(r.semantic_status,'REVIEW');
  assert.equal(r.teacher_status,'PENDING');
  assert.equal(r.empirical_status,'NOT_RUN');
 }
});

test('Fracciones · no private recovery from public hashes or tampered bytes',()=>{
 assert.throws(()=>recoverFractionsExam([],[],()=>Buffer.from('{}')),/private evidence drift/);
 const a=load();
 const read=path=>{
  if(path===a.base_ledger.path)return readFileSync(path);
  return Buffer.from(JSON.stringify(a));
 };
 for(const mutate of [r=>r.records.push(r.records[0]),r=>r.records[0].oracle_status='PENDING',r=>r.records[0].reviewed_content_hash='invalid']){
  const copy=structuredClone(a);
  mutate(a);
  assert.throws(()=>readNativeAdmissionSegment(a.scope,'simulacro',read));
  Object.assign(a,copy);
 }
});
