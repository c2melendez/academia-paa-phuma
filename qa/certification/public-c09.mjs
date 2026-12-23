import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';
import {allocateExclusiveSubtopic} from '../../src/certification/exclusiveSubtopic.js';
import {checkReservedProjection} from './native-admission-segment-current.mjs';

// Inputs are the native segment, current public questions and observed teacher projection.
// No archive, filename or private projection enters the decision.
export function publicExam(segment,questions,teacher,contract,objectives){
 const {area,topic,subtopic}=questions[0];
 const quota=contract.areas.find(a=>a.id===area).subtopics.find(s=>s.topic===topic&&s.subtopic===subtopic);
 assert.equal(questions.length,quota.total);
 assert.equal(segment.records.length,quota.total);
 assert.equal(new Set(questions.map(q=>q.id)).size,quota.total);
 assert.equal(new Set(segment.records.map(r=>r.id)).size,quota.total);
 const rows=questions.map(q=>{
  const r=segment.records.find(x=>x.id===q.id);
  assert.equal(r.decision,'ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION');
  assert.equal(r.oracle_status,'VERIFIED');
  assert.match(r.criteria_scores,/^[34]{8}$/);
  assert.match(r.dossier_sha256,/^[a-f0-9]{64}$/);
  assert.deepEqual(checkReservedProjection({...q,candidateOnly:true,reviewStatus:'REVIEW',semantic_status:'REVIEW'},r),q);
  assert.ok(objectives.includes(q.objective)&&q.familyId);
  assert.equal(new Set(q.options).size,4);
  assert.ok(q.options[q.correct]&&q.explanation&&q.options.every((_,i)=>q.optionExplanations[i]?.trim()));
  const matches=teacher.filter(t=>t.id===q.id);
  assert.equal(matches.length,1);
  const [t]=matches;
  assert.equal(t.role,'simulacro');
  assert.equal(t.hash,digest(q));
  for(const k of ['level','objective','subtopic','prompt','options','correct','explanation','optionExplanations'])assert.deepEqual(t[k],q[k]);
  return {id:q.id,level:q.level,objective:q.objective,reviewed_content_hash:r.reviewed_content_hash,
   dossier_sha256:r.dossier_sha256,content_hash:digest(q)};
 });
 for(const level of contract.levels){
  const group=questions.filter(q=>q.level===level);
  assert.equal(group.length,quota.per_level);
  const result=allocateExclusiveSubtopic(group,{...quota,area,level},{candidatePreview:true});
  assert.deepEqual(result.forms.map(f=>f.length),quota.reference_forms);
 }
 return rows;
}
