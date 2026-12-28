// Operational pointer only. Preserve the historical index and native work
// inventory; do not treat a cursor as acceptance, execution or a stopping cap.
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
const need=(ok,m)=>{if(!ok)throw Error(m)};
// Independently validate the producer's total order.
const textOrder=(a,b)=>a.localeCompare(b)||(a<b?-1:a>b?1:0);
const familyOrder=(a,b)=>String(a).localeCompare(String(b))||(a===b?0:a===null?-1:b===null?1:textOrder(a,b));
export function currentContinuityCursor(plan,limit=80){
 need(plan?.authority==='WORK_BATCHES_ONLY_NO_PASS_NO_REUSE'&&plan.new_pass===0&&
  plan.adm_operational?.new_pass===0&&Array.isArray(plan.batches)&&
  Array.isArray(plan.adm_operational.first_wave),'invalid current cursor authority');
 need(Number.isSafeInteger(limit)&&limit>0&&limit<=80,'invalid initial cursor limit');
 // Independently validate the batch contract before exposing any work pointer.
 const stages=['SUBMIT_NATIVE_ADJUDICATION','COMPLETE_CRITERIA','REPAIR','RESOLVE_CONFLICT','RESOLVE_BLOCKERS','REVALIDATE','RECONCILE_CANDIDATE'];
 need(Number.isSafeInteger(plan.batch_limit)&&plan.batch_limit>0&&plan.batch_limit<=450,'invalid native batch limit');
 need(Number.isSafeInteger(plan.unique_ids)&&plan.unique_ids>=0,'invalid native cursor inventory');
 // Native precedence is part of the producer contract, not just a property
 // of the supplied writer partition. A self-consistent reordered plan must
 // not conceal an admission or another earlier batch in a serial lane.
 const compare=(a,b)=>stages.indexOf(a.stage)-stages.indexOf(b.stage)||textOrder(a.scope,b.scope)||familyOrder(a.family,b.family)||textOrder(a.criteria.join(''),b.criteria.join(''));
 const all=new Map();
 let previous=null;
 for(const batch of plan.batches){
  need(batch&&Array.isArray(batch.items)&&batch.items.length>0&&batch.items.length<=plan.batch_limit,'invalid native batch');
  need(stages.includes(batch.stage)&&Array.isArray(batch.criteria)&&
   new Set(batch.criteria).size===batch.criteria.length&&batch.criteria.every(k=>typeof k==='string'&&/^[A-H]$/.test(k))&&
   isDeepStrictEqual(batch.criteria,[...batch.criteria].sort())&&
   (batch.stage!=='COMPLETE_CRITERIA'||batch.criteria.length>0)&&
   (batch.stage!=='SUBMIT_NATIVE_ADJUDICATION'||batch.criteria.length===0),'invalid native batch criteria/stage');
  need(batch.family===null||(typeof batch.family==='string'&&!!batch.family.trim()),'invalid native batch family');
  need(typeof batch.scope==='string'&&batch.scope.length>0,'invalid native writer scope');
  if(previous){
   const order=compare(previous,batch);
   need(order<=0,'invalid native batch priority order');
   // Collation can compare different group keys as equal (e.g. null
   // versus the literal family "null"). Split constraints apply only to
   // the exact producer group, not to a collation tie.
   if(isDeepStrictEqual([previous.scope,previous.stage,previous.family,previous.criteria],
                        [batch.scope,batch.stage,batch.family,batch.criteria])){
    need(previous.items.length===plan.batch_limit,'invalid native batch partition');
    need(textOrder(previous.items.at(-1).id,batch.items[0]?.id??'')<0,'invalid native item order');
   }
  }
  let priorId=null;
  for(const row of batch.items){
   need(typeof row.id==='string'&&row.id&&!all.has(row.id)&&typeof row.content_sha256==='string'&&/^[a-f0-9]{64}$/.test(row.content_sha256),'invalid native cursor identity');
   need(priorId===null||textOrder(priorId,row.id)<0,'invalid native item order');
   priorId=row.id;
   all.set(row.id,batch);
  }
  previous=batch;
 }
 need(all.size===plan.unique_ids,'incomplete native cursor inventory');
 const admissions=plan.batches.filter(b=>b.stage==='SUBMIT_NATIVE_ADJUDICATION').reduce((n,b)=>n+b.items.length,0);
 need(plan.adm_operational.admission_candidates===admissions&&
  plan.adm_operational.proposal_allowed_in_observed_scope===(admissions===0),'inconsistent native admission priority');
 const first=plan.adm_operational.first_wave,seen=new Set(),ordered=[];
 for(const batch of first){
  need(Array.isArray(batch.items)&&batch.items.length>0,'invalid initial batch');
  const native=all.get(batch.items[0].id);
  need(native&&isDeepStrictEqual(native,batch),'initial batch not in native work inventory');
  for(const row of batch.items){
   need(!seen.has(row.id),'overlapping initial cursor IDs');
   seen.add(row.id);ordered.push(row.id);
  }
 }
 need(all.size===0||ordered.length>0,'missing current first wave');
 // Reconstruct the writer partition independently from the complete ordered
 // native batches. Matching IDs alone cannot prove exclusion or completeness.
 const writers=new Map(),productive=new Set();
 for(const [i,batch] of plan.batches.entries()){
  need(typeof batch.scope==='string'&&batch.scope.length>0,'invalid native writer scope');
  let front=batch.scope;
  try{const s=JSON.parse(front);if(Array.isArray(s)&&s.length===4)front=JSON.stringify(s.slice(0,3));}catch{}
  if(['SUBMIT_NATIVE_ADJUDICATION','COMPLETE_CRITERIA','REPAIR'].includes(batch.stage))productive.add(front);
  if(!writers.has(front))writers.set(front,[]);
  writers.get(front).push(i);
 }
 // Validate native capacity; resolution-only lanes are not productive fronts.
 need(plan.adm_operational.revision==='1.8'&&plan.adm_operational.ordinary_moments===2&&
  plan.adm_operational.front_target===5&&plan.adm_operational.eligible_fronts===productive.size&&
  plan.adm_operational.front_gap===Math.max(0,5-productive.size),'inconsistent native front capacity');
 const lanes=[...writers].map(([writer_scope,serial_batch_indices])=>({writer_scope,serial_batch_indices}));
 need(isDeepStrictEqual(plan.adm_operational.writer_lanes,lanes),'invalid native writer lanes');
 const expected=lanes.map(l=>plan.batches[l.serial_batch_indices[0]]);
 need(isDeepStrictEqual(first,expected),'first wave does not match native writer heads');
 // Reserve one visible head per independent writer where capacity permits.
 // Fill remaining positions in native priority order, then preserve that order
 // in the returned IDs. This is a pointer, not a new scheduling authority.
 const selected=new Set(first.slice(0,limit).map(b=>b.items[0].id));
 for(const id of ordered){if(selected.size>=limit)break;selected.add(id);}
 const ids=ordered.filter(id=>selected.has(id));
 // Keep the bounded initial pointer. Expose every other item in the
 // validated first wave in the same attempt, without splitting writer
 // ownership or promoting a later batch to the head of a lane.
 const recovery=first.map((batch,i)=>({
  batch_index:lanes[i].serial_batch_indices[0],
  remaining_ids:batch.items.filter(item=>!selected.has(item.id)).map(item=>item.id)
 })).filter(group=>group.remaining_ids.length);
 need(ids.length+recovery.reduce((n,g)=>n+g.remaining_ids.length,0)===seen.size,'incomplete first wave');
 // Share only preparation of the work checklist. A family hint never
 // establishes item equivalence. Lane heads keep their own ID/hash lists.
 const groups=[],open=new Map();
 for(const [i,batch] of first.entries()){
  let scope;
  try{scope=JSON.parse(batch.scope);}catch{scope=null;}
  const {writer_scope,serial_batch_indices:[index]}=lanes[i];
  const key=Array.isArray(scope)&&scope.length===4&&scope.every(v=>typeof v==='string'&&v.trim())?
   JSON.stringify([scope[0],scope[1],scope[3],batch.stage,batch.family,batch.criteria]):null;
  let group=key&&open.get(key);
  if(!group||group.size+batch.items.length>plan.batch_limit){
   group={stage:batch.stage,criteria:[...batch.criteria],size:0,heads:[]};
   groups.push(group);
   if(key)open.set(key,group);
  }
  group.size+=batch.items.length;
  group.heads.push({writer_scope,batch_index:index});
 }
 // Freeze all native batches, including serial tails. Before an M2 write,
 // recompute on the current plan and validate the independent checkout CAS.
 const preparation={inventory_sha256:createHash('sha256').update(JSON.stringify(
  [plan.batch_limit,plan.batches.map(b=>[b.scope,b.stage,b.family,b.criteria,
   b.items.map(item=>[item.id,item.content_sha256])])])).digest('hex'),
  groups,shared_decisions:false,new_pass:0};
 const initialFronts=first.filter(b=>selected.has(b.items[0].id)).length;
 return {action:ordered.length?'RECOVER_NATIVE_FIRST_WAVE':'RECONCILE_NATIVE_CONTINUITY',
  same_attempt_recovery:recovery,preparation,
  ids,initial_limit:limit,initial_fronts:initialFronts,eligible_writer_fronts:first.length,
  deferred_writer_fronts:first.length-initialFronts,
  native_productive_fronts:productive.size,native_front_gap:plan.adm_operational.front_gap,
  initial_eligible_ids:ordered.length,remaining_native_ids:all.size,
  authority:'CURRENT_NATIVE_CURSOR_ONLY_NO_PASS_NO_REUSE',
  source:'production_batches.adm_operational.first_wave',
  limitation:'Initial cursor only. One head per independent writer when capacity permits; native order and full batches remain authoritative; recheck current state before writing. Not a stop condition, lock, acceptance or global proposal permission.'};
}

// Bind the operational receipt to one observed checkout and native evidence input.
// This detects endpoint drift, not arbitrary worktree mutations or authorization.
export function assertContinuitySnapshot(expected,observed){
 for(const v of [expected,observed]){
  need(v&&typeof v.checkout==='string'&&/^[a-f0-9]{40}$/.test(v.checkout)&&
   typeof v.dependencies==='string'&&/^[a-f0-9]{64}$/.test(v.dependencies)&&
   typeof v.ledger==='string'&&/^[a-f0-9]{64}$/.test(v.ledger),'invalid native continuity snapshot');
 }
 const criterionSnapshotPresent=Object.hasOwn(expected,'criterion_dependencies')||
  Object.hasOwn(observed,'criterion_dependencies');
 if(criterionSnapshotPresent)for(const v of [expected,observed])
  need(typeof v.criterion_dependencies==='string'&&/^[a-f0-9]{64}$/.test(v.criterion_dependencies),
   'invalid criterion dependency snapshot');
 const fields=criterionSnapshotPresent?
  ['checkout','dependencies','ledger','criterion_dependencies']:
  ['checkout','dependencies','ledger'];
 for(const field of fields)
  need(expected[field]===observed[field],'native continuity snapshot changed: '+field);
}
