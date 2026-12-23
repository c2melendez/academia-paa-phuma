// Only the public teacher projection. Neither the live bank nor the exam changes.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {digest} from './incremental-index.mjs';
import {readNativeAdmissionSegment} from './native-admission-segment-current.mjs';
import {decideNativeDossier} from './native-dossier-gate-current.mjs';
import {checkFraction,inspectFractionRankCausal} from './fractions-r208-oracle.mjs';
import {studyProjection,recoverFractions,reviewShortForm} from './fractions-r208-dossiers.mjs';
import {validateTeacherBundle} from '../../src/revision-docente.js';

// Check the keyed result and every feedback path independently of the stored score.
export function verifySuccessorFeedback(q){
 const {key}=checkFraction(q);
 if(q.familyId!=='r208-comparacion'){
  assert.equal(inspectFractionRankCausal(q).wrong.length,3);
  assert.equal(reviewShortForm(q,{objective:q.level==='basico'?'FR-01':'FR-05'}).rangeClue,false);
  return;
 }
 const [,a,b,c]=/^Dos fracciones del mismo entero: (\d+)\/(\d+) y (\d+)\/\2\. ¿Qué afirmación es correcta\?$/.exec(q.prompt).map(Number);
 const hi=Math.max(a,c),lo=Math.min(a,c);
 assert(0<lo&&lo<hi&&hi<b);
 const x=hi+'/'+b,y=lo+'/'+b;
 assert.equal(key,x+' es mayor que '+y);
 const solution='Cada parte mide 1/'+b+' del mismo entero. Como '+hi+' supera a '+lo+', la fracción con más partes es mayor. Resultado: '+key+'.';
 assert.equal(q.explanation,solution);assert.equal(q.wrongExplanation,solution);
 const reasons=new Map([[key,''],[y+' es mayor que '+x,'Se invirtió el orden de los numeradores. '],[a+'/'+b+' y '+c+'/'+b+' son iguales','El denominador común iguala el tamaño de cada parte, no la cantidad de partes. '],['No se puede saber sin conocer el tamaño del entero','La comparación es relativa al mismo entero y no exige medirlo. ']]);
 for(const [i,s] of q.options.entries()){assert(reasons.has(s));assert.equal(q.optionExplanations[i],reasons.get(s)+solution)}
}

export function reviewedStudy(segment,bank=studyProjection()){
 const {final_study:delta,...source}=segment.source;
 const prior={...segment,source,records:segment.records.slice(0,128)};
 assert.equal(digest(prior),'54547b6064d3bd13f7049a527284b226bf6c048ff4ee71c4459998ee872fe517','prior 128 drift');
 assert.equal(delta.prior_segment,digest(prior));
 assert.equal(delta.prior_records,128);
 assert.equal(digest(segment),'452ddee4dd0ce9cbc97969efd5c5623387b43e55601ed320e7ef20d0c57a4124','adjudication drift');
 const patches=new Map(delta.successors.map(x=>[x.id,x]));
 assert.equal(patches.size,22);
 const updated=bank.map(old=>{
  const entry=patches.get(old.id);
  if(!entry)return old;
  assert.equal(entry.prior,digest(old));
  const allowed=['options','optionExplanations'];
  if(old.familyId==='r208-comparacion')allowed.push('prompt','explanation','wrongExplanation');
  assert(Object.keys(entry.patch).every(k=>allowed.includes(k)));
  const q={...old,...entry.patch};
  verifySuccessorFeedback(q);
  patches.delete(old.id);
  return q;
 });
 assert.equal(patches.size,0);
 assert.equal(digest(updated),delta.bank);
 return updated;
}

export function projectReviewedFractions(bundle,read){
 validateTeacherBundle(bundle);
 const segment=readNativeAdmissionSegment('MATEMATICAS-01-FRACCIONES','estudio',read);
 const {final_study:delta,short_forms_28:forms,...source}=segment.source;
 const firstHundred={...segment,source,records:segment.records.slice(0,100)};
 assert.equal(digest(firstHundred),'28c44aa2ea425ca70893c1ac278a4f0591a7aae43607b934617d40f68b58eea8','prior segment drift');
 assert.equal(forms.prior_segment,digest(firstHundred));
 assert.equal(forms.prior_records,100);
 const short=segment.records.slice(100,128);
 assert.equal(short.length,28);
 assert.equal(digest(short),forms.records_sha256);
 const {equivalence,...previousSource}=source;
 const previous={...segment,source:previousSource,records:segment.records.slice(0,90)};
 assert.equal(digest(previous),'fec9af261b1f24a62f98ffe4124b6e0c3ed64d6f5f0f07e0fd0e25f405e39c8a','historical adjudication drift');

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
 const finalBank=new Map(reviewedStudy(segment,bank).map(q=>[q.id,q]));
 const replacements=new Map(delta.successors.map(x=>[x.id,x]));
 const rows=bundle.rows.map(row=>{
  const r=decisions.get(row.id);
  if(!r)return row;
  const q=finalBank.get(row.id),old=byId.get(row.id),d=dossiers.get(row.id);
  assert.deepEqual([row.hash,row.candidate_only,row.subtopic,row.role,row.level,row.prompt],
   [d.prior_hash,true,'Fracciones','estudio',q.level,old.prompt]);
  assert.equal(digest(q),r.reviewed_content_hash);
  const {candidateOnly,reviewStatus,...live}=q;
  assert.equal(digest(live),r.proposed_live_content_hash);
  const replacement=replacements.get(row.id);
  if(replacement){
   assert.notEqual(d.decision,'SUBMIT_NATIVE_ADJUDICATION');
   assert.equal(replacement.prior,d.content_hash);
   assert.equal(q.level,r.level);
   const paths=[1365,320,390].flatMap(n=>[0,1,2,3].map(i=>n+'/'+i));
   assert.equal(digest({id:q.id,content_hash:digest(q),paths}),replacement.view);
   const evidence=[q.id,digest(q),replacement.view,delta.screen,d.review_nodes];
   const criteria=Object.fromEntries([...'ABCDEFGH'].map((k,i)=>[k,{
    status:'ASSESSED_SUFFICIENT',score:Number(r.criteria_scores[i]),
    reason:replacement.reasons[k],evidence,...(k==='B'?{oracle_status:r.oracle_status}:{})
   }]));
   assert.equal(digest(criteria),r.dossier_sha256);
   assert.equal(decideNativeDossier({id:q.id,criteria}).decision,'SUBMIT_NATIVE_ADJUDICATION');
   decisions.delete(row.id);
   return {...row,hash:digest(q),prompt:q.prompt,options:q.options,correct:q.correct,
    explanation:q.explanation,optionExplanations:q.optionExplanations};
  }
  assert.equal(decideNativeDossier(d).decision,'SUBMIT_NATIVE_ADJUDICATION');
  assert.equal(d.decision,'SUBMIT_NATIVE_ADJUDICATION');
  assert.equal(d.browser_paths_observed,8);
  assert.equal(d.criteria.B.oracle_status,'VERIFIED');
  assert.equal([... 'ABCDEFGH'].map(k=>d.criteria[k].score).join(''),r.criteria_scores);
  assert.equal(digest(d),r.dossier_sha256);
  assert.equal(d.content_hash,r.reviewed_content_hash);
  assert.equal(q.level,r.level);
  decisions.delete(row.id);
  return {...row,hash:d.content_hash,options:q.options,correct:q.correct,explanation:q.explanation,optionExplanations:q.optionExplanations??{}};
 });
 assert.equal(decisions.size,0,'missing reviewed IDs');
 return validateTeacherBundle({...bundle,rows});
}
