// Operational pointer only. Preserve the historical index and native work
// inventory; do not treat a cursor as acceptance, execution or a stopping cap.
import {isDeepStrictEqual} from 'node:util';
const need=(ok,m)=>{if(!ok)throw Error(m)};
export function currentContinuityCursor(plan,limit=80){
 need(plan?.authority==='WORK_BATCHES_ONLY_NO_PASS_NO_REUSE'&&plan.new_pass===0&&
  plan.adm_operational?.new_pass===0&&Array.isArray(plan.batches)&&
  Array.isArray(plan.adm_operational.first_wave),'invalid current cursor authority');
 need(Number.isSafeInteger(limit)&&limit>0&&limit<=80,'invalid initial cursor limit');
 const all=new Map();
 for(const batch of plan.batches){
  need(Array.isArray(batch.items)&&batch.items.length>0,'invalid native batch');
  for(const row of batch.items){
   need(typeof row.id==='string'&&row.id&&!all.has(row.id)&&/^[a-f0-9]{64}$/.test(row.content_sha256),'invalid native cursor identity');
   all.set(row.id,batch);
  }
 }
 need(all.size===plan.unique_ids,'incomplete native cursor inventory');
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
 const writers=new Map();
 for(const [i,batch] of plan.batches.entries()){
  need(typeof batch.scope==='string'&&batch.scope.length>0,'invalid native writer scope');
  let front=batch.scope;
  try{const s=JSON.parse(front);if(Array.isArray(s)&&s.length===4)front=JSON.stringify(s.slice(0,3));}catch{}
  if(!writers.has(front))writers.set(front,[]);
  writers.get(front).push(i);
 }
 const lanes=[...writers].map(([writer_scope,serial_batch_indices])=>({writer_scope,serial_batch_indices}));
 need(isDeepStrictEqual(plan.adm_operational.writer_lanes,lanes),'invalid native writer lanes');
 const expected=lanes.map(l=>plan.batches[l.serial_batch_indices[0]]);
 need(isDeepStrictEqual(first,expected),'first wave does not match native writer heads');
 return {action:ordered.length?'RECOVER_NATIVE_FIRST_WAVE':'RECONCILE_NATIVE_CONTINUITY',
  ids:ordered.slice(0,limit),initial_limit:limit,
  initial_eligible_ids:ordered.length,remaining_native_ids:all.size,
  authority:'CURRENT_NATIVE_CURSOR_ONLY_NO_PASS_NO_REUSE',
  source:'production_batches.adm_operational.first_wave',
  limitation:'Initial cursor only. Full native batches and independent fronts remain visible; recheck current state before writing. Not a stop condition, lock, acceptance or global proposal permission.'};
}
