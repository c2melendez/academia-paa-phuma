// Native dossier work batching: no ledger writes, no semantic promotion.
const need=(v,m)=>{if(!v)throw Error(m)};
const hex=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const criteria=[...'ABCDEFGH'];
const priority=['G','H','E','F'];
const orderedCriteria=values=>[...values].sort((a,b)=>{const ai=priority.indexOf(a),bi=priority.indexOf(b);return (ai<0?priority.length:ai)-(bi<0?priority.length:bi)||a.localeCompare(b)});
const stageRank=stage=>stages.indexOf(stage);
const stages=['RESOLVE_BLOCKERS','RESOLVE_CONFLICT','COMPLETE_CRITERIA','REPAIR','REVALIDATE','SUBMIT_NATIVE_ADJUDICATION','RECONCILE_CANDIDATE'];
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
  need(t.stage!=='REPAIR'||t.criteria.length>0,'missing repair criterion');
  need(t.stage!=='RESOLVE_BLOCKERS'||t.criteria.every(c=>c==='G'),'invalid blocker criterion');
  need(t.stage!=='SUBMIT_NATIVE_ADJUDICATION'||t.criteria.length===0,'incomplete submission');
  const family=typeof t.family==='string'&&t.family.trim()?t.family.trim().normalize('NFC'):null;
  need(family===null||!/\p{Cc}/u.test(family),'invalid task family');
  const ordered=orderedCriteria(t.criteria);
  const key=JSON.stringify([t.scope,t.stage,family,ordered]);
  if(!groups.has(key))groups.set(key,{scope:t.scope,stage:t.stage,family,criteria:ordered,items:[]});
  groups.get(key).items.push({id:t.id,content_sha256:t.hash});
 }
 const ordered=[...groups.values()].sort((a,b)=>stageRank(a.stage)-stageRank(b.stage)||a.scope.localeCompare(b.scope)||String(a.family).localeCompare(String(b.family))||a.criteria.join('').localeCompare(b.criteria.join('')));
 const batches=ordered.flatMap(g=>{
  g.items.sort((a,b)=>a.id.localeCompare(b.id));
  const out=[];for(let i=0;i<g.items.length;i+=limit)out.push({...g,items:g.items.slice(i,i+limit)});
  return out;
 });
 return {authority:'WORK_BATCHES_ONLY_NO_PASS_NO_REUSE',unique_ids:seen.size,batch_limit:limit,priority_criteria:[...priority],batches,new_pass:0};
}

export function simBatches(index,dossiers,bank){
 need(index.semanticPromotionAuthorized===false&&dossiers.new_pass===0&&dossiers.authority==='DOSSIER_ASSEMBLY_ONLY_NO_PASS_NO_REUSE','invalid native authority');
 const rows=new Map(index.entries.map(e=>[e.id,e])),items=new Map(bank.map(q=>[q.id,q])),seen=new Set();
 need(rows.size===index.entries.length&&items.size===bank.length&&rows.size===items.size&&dossiers.records.length===rows.size,'cohort mismatch');
 return buildBatches(dossiers.records.map(r=>{
  const e=rows.get(r.id),q=items.get(r.id);
  need(e&&q&&!seen.has(r.id)&&r.content_hash===e.content_hash&&r.semantic_status==='REVIEW'&&e.semantic_status==='REVIEW','invalid native dossier');
  seen.add(r.id);
  const scope=JSON.stringify([q.area,q.topic,q.subtopic,q.level]);
  const stage=r.decision==='ADJUDICATE_IDENTITY_SIGNAL'?'RESOLVE_BLOCKERS':r.decision==='REVALIDATE_B_SUBCHECK'?'REVALIDATE':r.decision==='REPAIR'?'REPAIR':r.decision==='SUBMIT_NATIVE_ADJUDICATION'?'SUBMIT_NATIVE_ADJUDICATION':'COMPLETE_CRITERIA';
  need(['ADJUDICATE_IDENTITY_SIGNAL','REVALIDATE_B_SUBCHECK','COMPLETE_CRITERIA','REPAIR','SUBMIT_NATIVE_ADJUDICATION'].includes(r.decision),'unknown native decision');
  return {id:r.id,hash:r.content_hash,scope,stage,family:q.familyId,criteria:stage==='RESOLVE_BLOCKERS'?['G']:stage==='REVALIDATE'?['B']:stage==='REPAIR'?r.insufficient:r.pending};
 }));
}
