import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readNativeAdmissionSegment,recoverPercentagesExam,observeNativeSegments} from '../qa/certification/native-admission-segment-current.mjs';
const scope='MATEMATICAS-01-PORCENTAJES',role='simulacro';
test('PC: reserved identities only, no public answers or activation',()=>{
 const a=readNativeAdmissionSegment(scope,role);
 const contract=JSON.parse(readFileSync('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json'));
 const quota=contract.areas.find(x=>x.id==='matematicas').subtopics.find(x=>x.subtopic==='Porcentajes');
 assert.deepEqual([a.new_pass,a.activation,a.full_exam_enabled,a.publication,a.publication_pending],[0,false,false,null,true]);
 assert.equal(a.records.length,quota.total);
 for(const l of contract.levels)assert.equal(a.records.filter(x=>x.level===l).length,quota.per_level);
 for(const field of ['reviewed_content_hash','proposed_live_content_hash','dossier_sha256']){
  assert.equal(new Set(a.records.map(r=>r[field])).size,quota.total);
  for(const r of a.records)assert.match(r[field],/^[a-f0-9]{64}$/);
 }
 const fields='bank_role criteria_scores decision dossier_sha256 empirical_status id level oracle_status proposed_live_content_hash reviewed_content_hash semantic_status teacher_status'.split(' ');
 for(const r of a.records){
  assert.deepEqual(Object.keys(r).sort(),fields);
  assert.equal(r.semantic_status,'REVIEW');
  assert.match(r.criteria_scores,/^[34]{8}$/);
  assert.equal(r.decision,'ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION');
 }
 assert.throws(()=>recoverPercentagesExam([],[],()=>Buffer.from('{}')),/private evidence drift/);
 const reg=['MATEMATICAS-01-FRACCIONES',scope].flatMap(scope=>['estudio',role].map(role=>({scope,role})));
 assert.equal(observeNativeSegments(reg).distinct_ids,348);
});

import {percentageExamFingerprints} from '../scripts/adm92-successors.mjs';
test('Pages PC exposes only unique reviewed hashes and rejects drift',()=>{
 const a=readNativeAdmissionSegment(scope,role);
 const expected=a.records.map(r=>r.reviewed_content_hash).sort();
 a.records[0].prompt='private sentinel';
 a.records[0].correct=2;
 assert.deepEqual(percentageExamFingerprints(a),expected);
 for(const mutate of [x=>x.activation=true,x=>x.records.pop(),x=>x.records[0].reviewed_content_hash=x.records[1].reviewed_content_hash,x=>x.records[0].reviewed_content_hash='invalid',x=>x.records[0].bank_role='estudio']){
  const copy=structuredClone(a);mutate(copy);assert.throws(()=>percentageExamFingerprints(copy));
 }
});
