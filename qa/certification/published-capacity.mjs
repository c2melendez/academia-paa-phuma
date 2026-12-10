import {assembleFreshExam,assembleFreshStudy,measureFiveSessions} from '../../src/certification/freshExam.js';
import {stimulusKey} from '../../src/certification/identity.js';
import {digest} from './incremental-index.mjs';
import {AREAS,LEVELS} from '../../src/catalog.js';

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
 // The reconciled native receipt must still bind to this exact live payload.
 // Preserve the native A-H scale and independent B; do not infer a PASS.
 need(accepted.every(r=>byId.has(r.id)&&r.content_hash===digest(byId.get(r.id))&&
  r.oracle_status==='VERIFIED'&&r.criteria?.B?.oracle_status==='VERIFIED'&&
  [...'ABCDEFGH'].every(k=>r.criteria?.[k]?.status==='ASSESSED_SUFFICIENT'&&
   Number.isInteger(r.criteria[k].score)&&r.criteria[k].score>=3&&r.criteria[k].score<=4)),
 'invalid native admission');
 const certified=accepted.map(r=>byId.get(r.id));
 need(certified.every(q=>!q.candidateOnly&&!q.reviewStatus),'candidate in certified projection');
 return {authority:'CAPACITY_OBSERVATION_ONLY_NO_NEW_PASS',catalog_subtopics:scopes.length,exam_target_positions:1800,selector_limit:'strict candidate selector; bounded search, no assertion of impossibility or UI activation',published:project(liveBank),native_certified_minimum:project(certified)};
}
