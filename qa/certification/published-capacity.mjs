import {assembleFreshExam,assembleFreshStudy,measureFiveSessions} from '../../src/certification/freshExam.js';
import {stimulusKey} from '../../src/certification/identity.js';
import {AREAS,LEVELS} from '../../src/catalog.js';
import {isDeepStrictEqual} from 'node:util';
import {digest} from './incremental-index.mjs';

const rngFor=()=>{let seed=206;return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);};
const need=(ok,message)=>{if(!ok)throw Error(message);};
const scopes=AREAS.flatMap(a=>Object.entries(a.topics).flatMap(([topic,subs])=>subs.map(subtopic=>({area:a.id,topic,subtopic}))));
function observe(bank,selector,expected,validate){
 const rng=rngFor(),byId=new Map(bank.map(q=>[q.id,q]));
 return measureFiveSessions(bank,(b,history)=>{
  const r=selector(b,history,rng);
  need(r.questions.length===expected&&r.questions.every(q=>byId.get(q.id)===q)&&validate(r.questions),'invalid actual form');
  return r;
 });
}
function project(bank){
 const exam=LEVELS.map(({id:level})=>{
  const r=observe(bank,(b,h,rng)=>assembleFreshExam(b,AREAS,level,h,rng),120,
   qs=>qs.every(q=>q.level===level)&&AREAS.every(a=>qs.filter(q=>q.area===a.id).length===a.count));
  return {level,target_forms:5,complete_forms:r.forms.length,distinct:r.distinct,block:r.error,form_ids:r.forms};
 });
 const study=scopes.flatMap(scope=>LEVELS.map(({id:level})=>{
  const full={...scope,level};
  const r=observe(bank,(b,h,rng)=>assembleFreshStudy(b,full,h,rng),10,
   qs=>qs.every(q=>Object.entries(full).every(([k,v])=>q[k]===v)));
  const distinct=new Set(bank.filter(q=>!q.reusedBasic&&Object.entries(full).every(([k,v])=>q[k]===v)).map(stimulusKey)).size;
  return {...full,target:50,distinct_inventory:distinct,missing_at_least:Math.max(0,50-distinct),complete_sessions:r.forms.length,block:r.error,session_ids:r.forms};
 }));
 return {inventory:bank.length,exam,study,study_target:scopes.length*150,study_distinct_slots:study.reduce((n,r)=>n+Math.min(r.distinct_inventory,50),0),study_missing_at_least:study.reduce((n,r)=>n+r.missing_at_least,0)};
}
// Only a caller that has already reconciled native publication receipts may
// supply those records. This projection cannot create semantic evidence.
export function publishedCapacity(liveBank,nativeRecords){
 const byId=new Map(liveBank.map(q=>[q.id,q]));
 need(byId.size===liveBank.length,'duplicate live ID');
 need(new Set(nativeRecords.map(r=>r.id)).size===nativeRecords.length,'duplicate native admission');
 const accepted=nativeRecords.filter(r=>r.semantic_status==='PASS_SEMANTIC');
 need(accepted.every(r=>byId.has(r.id)&&r.oracle_status==='VERIFIED'&&[...'ABCDEFGH'].every(k=>r.criteria?.[k]?.score>=3)),'invalid native admission');
 const certified=accepted.map(r=>byId.get(r.id));
 need(certified.every(q=>!q.candidateOnly&&!q.reviewStatus),'candidate in certified projection');
 return {authority:'CAPACITY_OBSERVATION_ONLY_NO_NEW_PASS',catalog_subtopics:scopes.length,exam_target_positions:1800,selector_limit:'strict candidate selector; bounded search, no assertion of impossibility or UI activation',published:project(liveBank),native_certified_minimum:project(certified)};
}

// Read-only exact projection of the actual exclusive production build.
// Reuse native decisions; do not infer admissions from inventory or old shared banks.
export function exclusivePublicationObservation(liveBank,liveAdmissions,expected,legacyBank,checkout){
 need(/^[a-f0-9]{40}$/.test(checkout)&&Array.isArray(liveBank)&&Array.isArray(liveAdmissions)&&Array.isArray(legacyBank),'invalid exclusive observation');
 need(isDeepStrictEqual(liveBank,expected.bank)&&isDeepStrictEqual(liveAdmissions,expected.admissions),'exclusive projection mismatch');
 const byId=new Map(liveBank.map(q=>[q.id,q])),legacyIds=new Set(legacyBank.map(q=>q.id)),legacyStimuli=new Set(legacyBank.map(stimulusKey));
 need(byId.size===liveBank.length&&liveBank.every(q=>q.bankRole==='simulacro'&&!q.candidateOnly&&!q.reviewStatus&&!legacyIds.has(q.id)&&!legacyStimuli.has(stimulusKey(q))),'exclusive role or legacy identity overlap');
 need(new Set(liveBank.map(stimulusKey)).size===liveBank.length&&new Set(liveAdmissions.map(r=>r.id)).size===liveAdmissions.length,'duplicate exclusive identity');
 const records=liveAdmissions.map(r=>{
  const q=byId.get(r.id);
  need(q&&r.bank_role==='simulacro'&&r.content_hash===digest(q)&&r.semantic_status==='PASS_SEMANTIC'&&r.oracle_status==='VERIFIED'&&[...'ABCDEFGH'].every(k=>r.criteria?.[k]?.status==='ASSESSED_SUFFICIENT'&&Number.isInteger(r.criteria[k].score)&&r.criteria[k].score>=3&&r.criteria[k].score<=4),'invalid exclusive admission');
  need(/^[a-f0-9]{40}$/.test(r.publication?.checkout??'')&&Number.isSafeInteger(r.publication.ci_run)&&r.publication.ci_run>0&&/^dep-[a-z0-9]+$/.test(r.publication.render_deploy??''),'missing exclusive publication provenance');
  return {id:r.id,content_hash:r.content_hash,level:q.level,bank_role:r.bank_role,semantic_status:r.semantic_status,oracle_status:r.oracle_status,publication:r.publication};
 });
 return {authority:'EXCLUSIVE_PUBLICATION_OBSERVATION_NO_NEW_PASS',checkout,bank_role:'simulacro',inventory:liveBank.length,semantic_pass:records.length,pending:liveBank.length-records.length,contract_target:1800,legacy_identity_overlap:0,records,new_pass:0};
}
