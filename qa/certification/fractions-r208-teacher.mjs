// Only the public teacher projection. Neither the live bank nor the exam changes.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {digest} from './incremental-index.mjs';
import {readNativeAdmissionSegment} from './native-admission-segment-current.mjs';
import {decideNativeDossier} from './native-dossier-gate-current.mjs';
import {studyProjection,recoverFractions} from './fractions-r208-dossiers.mjs';
import {validateTeacherBundle} from '../../src/revision-docente.js';

export function projectReviewedFractions(bundle,read){
 validateTeacherBundle(bundle);
 const segment=readNativeAdmissionSegment('MATEMATICAS-01-FRACCIONES','estudio',read);
 const {short_forms_28:forms,...source}=segment.source;
 const firstHundred={...segment,source,records:segment.records.slice(0,100)};
 assert.equal(digest(firstHundred),'28c44aa2ea425ca70893c1ac278a4f0591a7aae43607b934617d40f68b58eea8','prior segment drift');
 assert.equal(forms.prior_segment,digest(firstHundred));
 assert.equal(forms.prior_records,100);
 const short=segment.records.slice(100);
 assert.equal(short.length,28);
 assert.equal(digest(short),forms.records_sha256);
 const {equivalence,...previousSource}=source;
 const previous={...segment,source:previousSource,records:segment.records.slice(0,90)};
 assert.equal(digest(previous),'fec9af261b1f24a62f98ffe4124b6e0c3ed64d6f5f0f07e0fd0e25f405e39c8a','historical adjudication drift');
 assert.equal(digest(segment),'54547b6064d3bd13f7049a527284b226bf6c048ff4ee71c4459998ee872fe517','adjudication drift');
 assert.equal(equivalence.prior_segment,digest(previous));
 const added=firstHundred.records.slice(previous.records.length);
 assert.equal(added.length,10);
 assert.equal(digest(added.map(r=>[r.id,r.reviewed_content_hash,r.dossier_sha256])),equivalence.ids_hashes_dossiers);
 const bank=studyProjection(),byId=new Map(bank.map(q=>[q.id,q]));
 assert.equal(digest(bank),segment.source.short_form.study_projection);
 const decisions=new Map(segment.records.map(r=>[r.id,r]));
 const dossiers=new Map(recoverFractions(bank).dossiers.records.map(d=>[d.id,d]));
 const raw=id=>createHash('sha256').update(JSON.stringify(byId.get(id))).digest('hex');
 const g=segment.source.similarity;
 assert.deepEqual([g.hard,g.bilateral_near,g.pairs.length],[0,0,10]);
 for(const pair of g.pairs){
  assert.equal(raw(pair.left),pair.left_hash);
  assert.equal(raw(pair.right),pair.right_hash);
 }
 const rows=bundle.rows.map(row=>{
  const r=decisions.get(row.id);
  if(!r)return row;
  const q=byId.get(row.id),d=dossiers.get(row.id);
  assert.equal(decideNativeDossier(d).decision,'SUBMIT_NATIVE_ADJUDICATION');
  assert.equal(d.decision,'SUBMIT_NATIVE_ADJUDICATION');
  assert.equal(d.browser_paths_observed,8);
  assert.equal(d.criteria.B.oracle_status,'VERIFIED');
  assert.equal([... 'ABCDEFGH'].map(k=>d.criteria[k].score).join(''),r.criteria_scores);
  assert.equal(digest(d),r.dossier_sha256);
  assert.equal(digest(q),r.reviewed_content_hash);
  assert.equal(d.content_hash,r.reviewed_content_hash);
  assert.equal(q.level,r.level);
  assert.deepEqual([row.hash,row.candidate_only,row.subtopic,row.role,row.level,row.prompt],
   [d.prior_hash,true,'Fracciones','estudio',q.level,q.prompt]);
  const {candidateOnly,reviewStatus,...live}=q;
  assert.equal(digest(live),r.proposed_live_content_hash);
  decisions.delete(row.id);
  return {...row,hash:d.content_hash,options:q.options,correct:q.correct,explanation:q.explanation,optionExplanations:q.optionExplanations??{}};
 });
 assert.equal(decisions.size,0,'missing reviewed IDs');
 return validateTeacherBundle({...bundle,rows});
}
