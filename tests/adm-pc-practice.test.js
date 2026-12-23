import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedPercentages} from '../qa/certification/percentages-r207-practice.mjs';
import {readNativeAdmissionSegment} from '../qa/certification/native-admission-segment-current.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {checkPercentage} from '../qa/certification/percentages-r207-oracle.mjs';
import {decideNativeDossier} from '../qa/certification/native-dossier-gate-current.mjs';
import {studySuccessorPublicationState} from '../scripts/adm92-successors.mjs';
test('R207 exact Study decisions, feedback, stale and ambiguous negatives',()=>{
 const a=reviewedPercentages(),s=readNativeAdmissionSegment('MATEMATICAS-01-PORCENTAJES','estudio');
 assert.deepEqual(a.map(x=>x.record),s.records);
 assert.equal(digest(a.map(({q})=>({id:q.id,content_hash:digest(q),paths:s.source.paths_per_id})).sort((a,b)=>a.id.localeCompare(b.id))),s.source.observations);
 for(const {q,criteria} of a){
  assert.throws(()=>checkPercentage({...q,correct:(q.correct+1)%4}));
  assert.throws(()=>checkPercentage({...q,options:q.options.map(()=>q.options[q.correct])}));
  assert.equal(decideNativeDossier({id:q.id,criteria},{staleCriteria:['H']}).decision,'COMPLETE_CRITERIA');
  assert.equal(q.optionExplanations[q.correct],q.explanation);
  assert.ok(Object.values(q.optionExplanations).every(x=>x.endsWith(q.explanation)));
 }
});

import {readFileSync} from 'node:fs';
import {prepareArithmeticTeacherBundle} from '../scripts/export-revision-docente.mjs';
import {projectReviewedFractions} from '../qa/certification/fractions-r208-teacher.mjs';
import {percentageProjection} from '../qa/certification/percentages-r207-practice.mjs';
import {reconcilePercentageStudy} from '../qa/certification/fractions-r208-practice.mjs';
test('R207 Pages: exact published practice only, no exam or teacher approval',()=>{
 const receipt=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-MATEMATICAS-01-PORCENTAJES-estudio-publication-e1.json',import.meta.url)));
 const s=readNativeAdmissionSegment('MATEMATICAS-01-PORCENTAJES','estudio');
 const bank=reviewedPercentages().map(x=>x.q);
 const base=projectReviewedFractions(prepareArithmeticTeacherBundle());
 const other=base.rows.filter(r=>r.subtopic!=='Porcentajes');
 const {bundle}=percentageProjection(base,other);
 const rows=bundle.rows.filter(r=>r.subtopic==='Porcentajes');
 const check=(proof,others=other)=>reconcilePercentageStudy(s,bank,rows,others,proof);
 const result=check(receipt);
 assert.equal(result.semantic_pass,150);
 assert.equal(result.full_exam_enabled,false);
 assert.ok(result.admissions.every(r=>r.teacher_status==='PENDING'&&r.empirical_status==='NOT_RUN'));
 assert.throws(()=>check(receipt,[bank[0]]),/overlap/);
 for(const change of [p=>p.pages.marker='',p=>p.records.pop(),p=>p.records[0].criteria_scores='33333332',p=>p.records[99].content_hash=p.records[98].content_hash,p=>p.ci.run++]){
  const copy=structuredClone(receipt);change(copy);assert.throws(()=>check(copy),/receipt drift/);
 }
});

test('ADM 9.2 holds arithmetic Study successors until exact Proporciones E1 revalidation',()=>{
 const bundle={checkout:'a'.repeat(40)};
 assert.equal(studySuccessorPublicationState(undefined,bundle).status,'BLOCKED_MISSING_E1');
 const pending={authority:'REVALIDATION_PENDING',historical_semantic_pass:150,semantic_pass:147,
  revalidation_pending:3,new_pass:0,admissions:[],pending_records:[{},{},{}],
  impacted_dependencies:[{path:'.github/workflows/pages-docente.yml'},{path:'scripts/publish-cell-c09-pages.mjs'}],
  untracked_dependencies:[{path:'scripts/publish-proportions-exam.mjs'},{path:'scripts/adm92-successors.mjs'}]};
 const held=studySuccessorPublicationState(pending,bundle);
 assert.equal(held.allow,false);assert.equal(held.status,'HELD_REVALIDATION_PENDING');
 const ready={authority:'NATIVE_PROPORTIONS_STUDY_E1_RECONCILED',semantic_pass:150,new_pass:0,
  revalidation_pending:0,checkout:bundle.checkout,
  publication:{marker:bundle.checkout,conclusion:'success',destination:'github-pages',artifact_sha256:'b'.repeat(64)}};
 const segment=(scope,approved)=>({scope,bank_role:'estudio',activation:approved,full_exam_enabled:false,
  new_pass:approved?150:0,records:Array.from({length:150},(_,i)=>({id:scope+'-'+i,
   semantic_status:approved?'PASS_SEMANTIC':'REVIEW',oracle_status:'VERIFIED',
   teacher_status:approved?'APPROVED':'PENDING',empirical_status:approved?'VERIFIED':'NOT_RUN'}))});
 const missing=studySuccessorPublicationState(ready,bundle);
 assert.equal(missing.allow,false);assert.equal(missing.status,'BLOCKED_CANDIDATE_EVIDENCE');
 const candidates=[segment('MATEMATICAS-01-FRACCIONES',false),segment('MATEMATICAS-01-PORCENTAJES',false)];
 const candidateHeld=studySuccessorPublicationState(ready,bundle,candidates);
 assert.equal(candidateHeld.allow,false);assert.equal(candidateHeld.status,'HELD_CANDIDATE_REVIEW');
 assert.equal(candidateHeld.candidate_review_pending,300);assert.equal(candidateHeld.candidate_new_pass,0);
 const approved=[segment('MATEMATICAS-01-FRACCIONES',true),segment('MATEMATICAS-01-PORCENTAJES',true)];
 const accepted=studySuccessorPublicationState(ready,bundle,approved);
 assert.equal(accepted.allow,true);assert.equal(accepted.status,'READY');assert.equal(accepted.candidate_new_pass,300);
 const invalid=studySuccessorPublicationState({...pending,semantic_pass:146},bundle);
 assert.equal(invalid.allow,false);assert.equal(invalid.status,'BLOCKED_INVALID_E1');
});
