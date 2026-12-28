// Native dossier work batching: no ledger writes, no semantic promotion.
import {decideNativeDossier as decideCurrent} from './native-dossier-gate-current.mjs';
import {digest} from './incremental-index.mjs';
const need=(v,m)=>{if(!v)throw Error(m)};
const hex=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const criteria=[...'ABCDEFGH'];
// Total order: locale collation may equate distinct group keys or IDs.
const textOrder=(a,b)=>a.localeCompare(b)||(a<b?-1:a>b?1:0);
const familyOrder=(a,b)=>String(a).localeCompare(String(b))||(a===b?0:a===null?-1:b===null?1:textOrder(a,b));
const stages=['SUBMIT_NATIVE_ADJUDICATION','COMPLETE_CRITERIA','REPAIR','RESOLVE_CONFLICT','RESOLVE_BLOCKERS','REVALIDATE','RECONCILE_CANDIDATE'];
// Each ID has one active task. A batch shares a work operation, not a score.
// An explicit family label is a scheduling hint only, never acceptance evidence.
export function buildBatches(tasks,limit=450){
 need(Array.isArray(tasks)&&Number.isSafeInteger(limit)&&limit>0&&limit<=450,'invalid batch limit');
 const seen=new Set(),groups=new Map();
 for(const t of tasks){
  need(typeof t.id==='string'&&t.id&&!seen.has(t.id)&&hex(t.hash)&&typeof t.scope==='string'&&t.scope&&stages.includes(t.stage),'invalid task identity/stage');
  seen.add(t.id);
  need(Array.isArray(t.criteria)&&new Set(t.criteria).size===t.criteria.length&&t.criteria.every(c=>criteria.includes(c)),'invalid criterion set');
  need(t.stage!=='COMPLETE_CRITERIA'||t.criteria.length>0,'missing review criterion');
  need(t.stage!=='SUBMIT_NATIVE_ADJUDICATION'||t.criteria.length===0,'incomplete submission');
  const family=typeof t.family==='string'&&t.family.trim()?t.family:null;
  const key=JSON.stringify([t.scope,t.stage,family,[...t.criteria].sort()]);
  if(!groups.has(key))groups.set(key,{scope:t.scope,stage:t.stage,family,criteria:[...t.criteria].sort(),items:[]});
  groups.get(key).items.push({id:t.id,content_sha256:t.hash});
 }
 const ordered=[...groups.values()].sort((a,b)=>stages.indexOf(a.stage)-stages.indexOf(b.stage)||textOrder(a.scope,b.scope)||familyOrder(a.family,b.family)||textOrder(a.criteria.join(''),b.criteria.join('')));
 const batches=ordered.flatMap(g=>{
  g.items.sort((a,b)=>textOrder(a.id,b.id));
  const out=[];for(let i=0;i<g.items.length;i+=limit)out.push({...g,items:g.items.slice(i,i+limit)});
  return out;
 });
 const ready=batches.filter(b=>b.stage==='SUBMIT_NATIVE_ADJUDICATION');
 // Scope is area/topic/subtopic/level in the native Sim adapter; levels and
 // family labels do not create independent writer scopes.
 const front=b=>{try{const s=JSON.parse(b.scope);if(Array.isArray(s)&&s.length===4)return JSON.stringify(s.slice(0,3));}catch{}return b.scope;};
 const eligible=new Set(batches.filter(b=>['SUBMIT_NATIVE_ADJUDICATION','COMPLETE_CRITERIA','REPAIR'].includes(b.stage)).map(front));
 // All batches remain in the native inventory. Expose just one initial batch
 // per curricular writer, including same-stage, same-family split batches.
 // The ordered indices identify the rest of its serial work without copying
 // tasks or introducing a second ledger. Independent fronts remain eligible.
 const writers=new Map();
 for(let i=0;i<batches.length;i++){
  const key=front(batches[i]);
  if(!writers.has(key))writers.set(key,[]);
  writers.get(key).push(i);
 }
 const writerLanes=[...writers].map(([writer_scope,serial_batch_indices])=>({writer_scope,serial_batch_indices}));
 const firstWave=writerLanes.map(l=>batches[l.serial_batch_indices[0]]);
 return {authority:'WORK_BATCHES_ONLY_NO_PASS_NO_REUSE',unique_ids:seen.size,batch_limit:limit,batches,new_pass:0,
  adm_operational:{revision:'1.8',ordinary_moments:2,admission_candidates:ready.reduce((n,b)=>n+b.items.length,0),proposal_allowed_in_observed_scope:ready.length===0,eligible_fronts:eligible.size,front_target:5,front_gap:Math.max(0,5-eligible.size),first_wave:firstWave,writer_lanes:writerLanes,writer_lane_contract:'One writer per curricular scope; process listed batch indices serially, recheck current native state after each write. Independent fronts may proceed. No actual lock or concurrency authorization.',scope_limit:'Native observed dossiers only; Repaso and open PR candidates in both products must be reconciled before proposing. No global proposal permission.',new_pass:0}};
}

export function simBatches(index,dossiers,bank,impact=null,observe=null){
 need(index.semanticPromotionAuthorized===false&&dossiers.new_pass===0&&dossiers.authority==='DOSSIER_ASSEMBLY_ONLY_NO_PASS_NO_REUSE','invalid native authority');
 const impacted=new Map();
 if(impact!==null){
  need(impact.authority==='CRITERION_IMPACT_PLANNING_ONLY_NO_PASS'&&impact.new_pass===0&&impact.publication_authorized===false&&Array.isArray(impact.records),'invalid criterion impact authority');
  for(const row of impact.records){
   need(typeof row.id==='string'&&row.id&&!impacted.has(row.id)&&Array.isArray(row.stale_criteria)&&row.stale_criteria.every(k=>criteria.includes(k)),'invalid criterion impact record');
   impacted.set(row.id,row.stale_criteria);
  }
 }
 const rows=new Map(index.entries.map(e=>[e.id,e])),items=new Map(bank.map(q=>[q.id,q])),seen=new Set();
 need(rows.size===index.entries.length&&items.size===bank.length&&rows.size===items.size&&dossiers.records.length===rows.size,'cohort mismatch');
 const tasks=dossiers.records.map(r=>{
  const e=rows.get(r.id),q=items.get(r.id);
  need(e&&q&&!seen.has(r.id)&&r.content_hash===e.content_hash&&r.semantic_status==='REVIEW'&&e.semantic_status==='REVIEW','invalid native dossier');
  // Index and dossier agreement alone does not establish current bank identity.
  // Do not dispatch an old task or admission candidate against a changed item.
  need(digest(q)===e.content_hash,'stale native bank identity: '+r.id);
  seen.add(r.id);
  const scope=JSON.stringify([q.area,q.topic,q.subtopic,q.level]);
  // Only explicitly versioned criterion-level evidence uses current routing.
  // The legacy projection keeps its exact historic decisions.
  if(r.criteria_revision==='7.11'||dossiers.criteria_revision==='7.11'||Object.hasOwn(r,'stale_criteria')){
   need(r.criteria_revision==='7.11'&&Object.hasOwn(r,'stale_criteria'),'incomplete current routing projection');
   const declared=r.stale_criteria;
   need(Array.isArray(declared)&&new Set(declared).size===declared.length&&declared.every(k=>criteria.includes(k)),'invalid current stale criteria');
   // Combine independent native invalidation signals before assessing any criterion.
   const stale=[...new Set([...declared,...(e.technical_check==='REVALIDATE_CHECK'?['B']:[]),...(impacted.get(r.id)??[])])];
   need(Array.isArray(e.reasons),'invalid current identity reasons');
   // Derive the hold from current evidence, never an obsolete decision label.
   const assessed=decideCurrent(r,{staleCriteria:stale});
   const hold=e.reasons.includes('STIMULUS_COLLISION')||
    (e.reasons.includes('COSMETIC_REFRAME')&&assessed.pending.includes('G'));
   const current=decideCurrent(r,{identityHold:hold,staleCriteria:stale});
   const stage=current.decision==='ADJUDICATE_IDENTITY_SIGNAL'?'RESOLVE_BLOCKERS':current.decision==='REPAIR'?'REPAIR':e.technical_check==='REVALIDATE_CHECK'||stale.length?'REVALIDATE':current.decision;
   const affected=stage==='RESOLVE_BLOCKERS'?['G']:stage==='REPAIR'?current.insufficient:stage==='REVALIDATE'?stale:current.pending;
   return {id:r.id,hash:r.content_hash,scope,stage,family:q.familyId,criteria:affected};
  }
  const stage=r.decision==='ADJUDICATE_IDENTITY_SIGNAL'?'RESOLVE_BLOCKERS':r.decision==='REVALIDATE_B_SUBCHECK'?'REVALIDATE':r.decision==='REPAIR'?'REPAIR':r.decision==='SUBMIT_NATIVE_ADJUDICATION'?'SUBMIT_NATIVE_ADJUDICATION':'COMPLETE_CRITERIA';
  need(['ADJUDICATE_IDENTITY_SIGNAL','REVALIDATE_B_SUBCHECK','COMPLETE_CRITERIA','REPAIR','SUBMIT_NATIVE_ADJUDICATION'].includes(r.decision),'unknown native decision');
  return {id:r.id,hash:r.content_hash,scope,stage,family:q.familyId,criteria:stage==='RESOLVE_BLOCKERS'?['G']:stage==='REVALIDATE'?['B']:stage==='REPAIR'?r.insufficient:r.pending};
 });
 const plan=buildBatches(tasks);
 if(observe)observe(reconcileWork(tasks,plan,dossiers.records,id=>['simulacro',items.get(id).level]).receipt);
 return plan;
}
const SHA40=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
// Reconcile the native snapshot before any observation, claim or transition.
// OBSERVED moves the checkout without consuming a moment or writer version.
function matchesHistory(state){
 const owners=new Map();
 let version=1,count=0,last;
 for(const event of state.history){
  if(event?.event==='WRITER_CLAIMED'){
   const {scope,writer,resources,expectedVersion}=event;
   const clean=x=>typeof x==='string'&&x.length>0&&x===x.trim();
   if(expectedVersion!==version||!clean(scope)||!clean(writer)||
    !Array.isArray(resources)||resources[0]!==scope||new Set(resources).size!==resources.length)return false;
   let added=false;
   for(const key of resources){
    if(!clean(key)||(owners.has(key)&&owners.get(key)!==writer))return false;
    if(!owners.has(key))added=true;
    owners.set(key,writer);
   }
   if(!added)return false;
   version++;
   continue;
  }
  if(event?.attempt!==state.attempt||event.restarted!==false||!SHA40(event.checkout)||
   typeof event.branch!=='string'||!event.branch.trim())return false;
  last=event;
  if(event.event==='OBSERVED')continue;
  const moment=state.moments[count++];
  if(!moment||event.event!=='MOMENT_'+moment.kind||
   event.checkout!==moment.checkout||event.branch!==moment.branch)return false;
  version++;
 }
 return count===state.moments.length&&version===state.version&&
  (!last||(last.checkout===state.checkout&&last.branch===state.branch))&&
  owners.size===Object.keys(state.writers).length&&
  Object.entries(state.writers).every(([key,owner])=>owners.get(key)===owner);
}
export const validAttempt=state=>state&&state.repository==='c2melendez/academia-paa-phuma'&&state.authority==='CONTINUITY_ATTEMPT_ONLY_NO_PASS'&&
 typeof state.scope==='string'&&state.scope.trim()&&Number.isSafeInteger(state.attempt)&&state.attempt>0&&
 SHA40(state.checkout)&&typeof state.branch==='string'&&state.branch.trim()&&
 Array.isArray(state.moments)&&state.moments.length<=2&&
 state.moments.every((moment,index)=>moment?.kind===(index===0?'M1':'M2')&&
  moment.attempt===state.attempt&&SHA40(moment.checkout)&&
  typeof moment.branch==='string'&&moment.branch.trim())&&
 Number.isSafeInteger(state.version)&&state.version>state.moments.length&&
 state.writers&&typeof state.writers==='object'&&!Array.isArray(state.writers)&&Array.isArray(state.history)&&matchesHistory(state);
// One logical attempt survives branch/SHA changes and waiting; it has exactly
// two ordinary moments (M1/M2) and no new attempt is opened by observation.
export function createContinuityAttempt({scope,checkout,branch,attempt=1}={}){
 need(typeof scope==='string'&&scope.trim()&&SHA40(checkout)&&typeof branch==='string'&&branch.trim()&&Number.isSafeInteger(attempt)&&attempt>0,'invalid continuity attempt');
 return {authority:'CONTINUITY_ATTEMPT_ONLY_NO_PASS',repository:'c2melendez/academia-paa-phuma',scope,attempt,checkout,branch,moments:[],writers:{},version:1,history:[]};
}
export function observeContinuity(state,{checkout,branch}={}){
 need(validAttempt(state)&&SHA40(checkout)&&typeof branch==='string'&&branch.trim(),'invalid continuity observation');
 return {...state,checkout,branch,history:[...state.history,{event:'OBSERVED',checkout,branch,attempt:state.attempt,restarted:false}]};
}
export function recordMoment(state,{checkout,branch,kind}={}){
 need(validAttempt(state)&&SHA40(checkout)&&typeof branch==='string'&&branch.trim(),'invalid continuity moment');
 const expected=state.moments.length===0?'M1':'M2';
 need(kind===expected,'continuity moment must be '+expected);
 need(state.moments.length<2,'continuity attempt already has its two ordinary moments');
 return {...state,checkout,branch,version:state.version+1,moments:[...state.moments,{kind,checkout,branch,attempt:state.attempt}],history:[...state.history,{event:'MOMENT_'+kind,checkout,branch,attempt:state.attempt,restarted:false}]};
}
export function claimWriter(state,{scope,writer,expectedVersion,ids=[],files=[]}={}){
 need(validAttempt(state)&&typeof scope==='string'&&scope.trim()&&typeof writer==='string'&&writer.trim()&&Number.isSafeInteger(expectedVersion),'invalid writer claim');
 need(state.version===expectedVersion,'concurrent writer claim rejected: stale version');
 const resources=(values,prefix)=>{
  need(Array.isArray(values)&&values.every(x=>typeof x==='string'&&x&&x===x.trim()&&
   (prefix!=='file'||(!x.includes('\\')&&x.split('/').every(p=>p&&p!=='.'&&p!=='..')))),'invalid writer resource');
  return values.map(x=>prefix+':'+x);
 };
 need(scope===scope.trim()&&writer===writer.trim(),'invalid writer scope');
 const keys=[...new Set([scope,...resources(ids,'id'),...resources(files,'file')])];
 const writers={...state.writers};
 for(const key of keys){
  if(Object.hasOwn(writers,key)&&writers[key]!==writer)throw Error('concurrent writer claim rejected: scope owned');
 }
 if(keys.every(k=>Object.hasOwn(writers,k)))return state;
 return {...state,version:state.version+1,writers:{...writers,...Object.fromEntries(keys.map(k=>[k,writer]))},
  history:[...state.history,{event:'WRITER_CLAIMED',scope,writer,expectedVersion,resources:keys}]};
}

// Reconcile the ungrouped work decisions against every native batch, including
// deferred writer lanes. A recovered row skips preparation only, never a gate.
import {createHash as batchHash} from 'node:crypto';
export function reconcileWork(tasks,plan,records,location,prior=[]){
 const started=performance.now();
 const sha=value=>batchHash('sha256').update(JSON.stringify(value)).digest('hex');
 need(plan.authority==='WORK_BATCHES_ONLY_NO_PASS_NO_REUSE'&&plan.new_pass===0&&
  Number.isSafeInteger(plan.batch_limit)&&plan.batch_limit>0&&plan.batch_limit<=450,'invalid work authority');
 const dossiers=new Map(records.map(r=>[r.id,r])),pending=new Map(tasks.map(t=>[t.id,t]));
 need(dossiers.size===records.length&&pending.size===tasks.length&&tasks.length===plan.unique_ids,'duplicate or missing work');
 const resumed=new Map(prior.map(r=>[r.id,r.fingerprint]));
 need(resumed.size===prior.length,'duplicate recovery');
 const prepared=new Map(),rows=[],partitions=[],decisions=[];
 for(const b of plan.batches){
  need(b.items.length>0&&b.items.length<=plan.batch_limit,'invalid batch size');
  const operation=JSON.stringify([b.scope,b.stage,b.family,b.criteria]);
  for(const {id,content_sha256:hash} of b.items){
   const t=pending.get(id),r=dossiers.get(id);
   need(t&&hex(hash)&&t.hash===hash&&r&&(r.content_sha256??r.content_hash)===hash&&
    typeof r.decision==='string'&&r.decision.length>0,'foreign, stale or repeated ID');
   pending.delete(id);
   const family=typeof t.family==='string'&&t.family.trim()?t.family:null;
   need(operation===JSON.stringify([t.scope,t.stage,family,[...t.criteria].sort()]),'incompatible work');
   const [mode,level]=location(id);
   need([mode,level].every(v=>typeof v==='string'&&v.trim()),'missing partition');
   const decision=[id,hash,b.scope,b.stage,b.family,b.criteria,mode,level,r.decision];
   const fingerprint=sha(decision);
   decisions.push(decision);
   rows.push({id,fingerprint});
   if(resumed.has(id)){
    need(resumed.get(id)===fingerprint,'stale recovery');
    resumed.delete(id);
    continue;
   }
   // Only the checklist is shared. Never coalesce writer or dossier decisions.
   const key=JSON.stringify([operation,mode,level]);
   let group=prepared.get(key);
   if(!group||group.size===plan.batch_limit){
    group={mode,level,criteria:[...b.criteria],size:0,ids:[]};
    partitions.push(group);
    prepared.set(key,group);
   }
   group.ids.push(id);group.size++;
  }
 }
 need(!pending.size&&!resumed.size,'incomplete union or foreign recovery');
 return {rows,receipt:{authority:'PREPARATION_ONLY_NO_PASS_NO_REUSE',new_pass:0,
  shared_decisions:false,unique_ids:rows.length,recovered:prior.length,
  decisions_sha256:sha(decisions),partitions,elapsed_ms:performance.now()-started}};
}
