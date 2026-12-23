import {createHash} from 'node:crypto';
import {publicExam} from './public-c09.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readNativeAdmissionSegment,checkReservedProjection} from './native-admission-segment-current.mjs';
import {digest} from './incremental-index.mjs';
import {allocateExclusiveSubtopic} from '../../src/certification/exclusiveSubtopic.js';
import {prepareContractualPlan} from '../../src/certification/contractualExam.js';
import {validateTeacherBundle,FRACTIONS_PROFILE,PROPORTIONS_PROFILE} from '../../src/revision-docente.js';

export function fractionBatch(items=JSON.parse(readFileSync(new URL('./fractions-release.json',import.meta.url)))){
 const s=readNativeAdmissionSegment('MATEMATICAS-01-FRACCIONES','simulacro');
 assert.deepEqual([s.activation,s.full_exam_enabled,s.publication_pending,s.new_pass],[false,false,true,0]);
 assert.equal(s.records.length,24);
 const byId=new Map(items.map(q=>[q.id,q]));
 assert.equal(items.length,24);
 assert.equal(byId.size,24);
 return s.records.map(r=>{
  const q=byId.get(r.id);
  assert.equal(q.subtopic,'Fracciones');
  assert.equal(r.decision,'ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION');
  assert.match(r.criteria_scores,/^[34]{8}$/);
  assert.equal(digest(q),r.proposed_live_content_hash);
  return checkReservedProjection({...q,candidateOnly:true,reviewStatus:'REVIEW',semantic_status:'REVIEW'},r);
 });
}

// First public observation. Only a subsequent E1 reconciliation can add admissions.
export async function projectFractions(contract,existing,admissions,previous,excluded){
 const batch=fractionBatch();
 assert.equal(validateTeacherBundle(previous).profile,PROPORTIONS_PROFILE);
 const quota=contract.areas.find(a=>a.id==='matematicas').subtopics.find(s=>s.subtopic==='Fracciones');
 for(const level of contract.levels){
  const rows=batch.filter(q=>q.level===level);
  assert.equal(rows.length,quota.per_level);
  const result=allocateExclusiveSubtopic(rows,{...quota,area:'matematicas',level},{candidatePreview:true});
  assert.deepEqual(result.forms.map(f=>f.length),quota.reference_forms);
 }
 const bank=[...existing,...batch];
 assert.ok(batch.every(q=>!admissions.some(a=>a.id===q.id)));
 await assert.rejects(()=>prepareContractualPlan(bank,contract,admissions,{excluded}),/Déficit/);
 const rows=batch.map(q=>{
  const {id,subtopic,level,objective,prompt,options,correct,explanation,optionExplanations}=q;
  return {id,hash:digest(q),subtopic,level,objective,prompt,options,correct,explanation,optionExplanations,role:'simulacro',review_status:'REVIEW_DOCENTE'};
 });
 const bundle=validateTeacherBundle({...previous,profile:FRACTIONS_PROFILE,rows:[...previous.rows,...rows]});
 return {bank,bundle};
}

// E1 consumes the public E0 projection. The historical segment remains immutable.
export function fractionAdmissions(items,teacher){
 const bytes=readFileSync(new URL('./evidence/ADM-MATEMATICAS-01-FRACCIONES-c09-pages-e1.json',import.meta.url));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'e9601a2d73063d8a11ee3f9776b865bdba5104985a2030b4fe1645f7b2e9d2ba');
 const e=JSON.parse(bytes);
 const s=readNativeAdmissionSegment(e.scope,'simulacro');
 const contract=JSON.parse(readFileSync(new URL('./contracts/ADM-SIM-EXAM-001_v1.0.json',import.meta.url)));
 const rows=publicExam(s,items,teacher,contract,e.coverage.map(x=>x.objective));
 assert.deepEqual(rows,e.rows);
 return rows.map(({id,content_hash,dossier_sha256})=>{
  const record=s.records.find(x=>x.id===id);
  return {id,content_hash,bank_role:'simulacro',semantic_status:'PASS_SEMANTIC',oracle_status:record.oracle_status,
   criteria:Object.fromEntries(Array.from('ABCDEFGH',(key,i)=>[key,{score:Number(record.criteria_scores[i])}])),
   teacher_status:e.teacher_status,empirical_status:e.empirical_status,
   publication:{checkout:e.checkout,ci_run:e.ci.run,pages_run:e.pages.run,pages_deploy_job:e.pages.deploy_job,
    artifact:e.pages.artifact,adjudication_dossier_sha256:dossier_sha256}};
 });
}
