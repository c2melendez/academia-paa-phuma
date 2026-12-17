// STEM-05 extension for the existing 7.11 index and planner.
// Historical checkDependencies() pins qa/certification/incremental-index.mjs;
// extending it here preserves the exact historical numeric receipts.
import {digest,fingerprint} from './incremental-index.mjs';
const CRITERIA=[...'ABCDEFGH'];
const hex=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
function policyOf(options={}){
 need(options&&typeof options==='object'&&!Array.isArray(options),'Invalid criterion policy');
 need(hex(options.dependencies),'Missing criterion base dependency');
 const map=options.criterion_dependencies;
 if(map===undefined)return {base:options.dependencies,map:null,hashes:null};
 need(map&&typeof map==='object'&&!Array.isArray(map)&&CRITERIA.every(k=>Object.hasOwn(map,k)&&Array.isArray(map[k])&&new Set(map[k]).size===map[k].length&&map[k].every(v=>typeof v==='string'&&v.trim())),'Invalid criterion dependency map');
 const hashes=options.dependency_hashes;
 need(hashes&&typeof hashes==='object'&&!Array.isArray(hashes)&&Object.values(hashes).every(hex),'Invalid criterion dependency hashes');
 for(const k of CRITERIA)for(const name of map[k])need(Object.hasOwn(hashes,name),'Missing criterion dependency '+name);
 return {base:options.dependencies,map,hashes};
}
function depsFor(policy,k){
 if(!policy.map)return policy.base;
 return digest({base:policy.base,names:Object.fromEntries(policy.map[k].map(name=>[name,policy.hashes[name]]))});
}
// Attach per-criterion content, source and dependency fingerprints to the
// existing index entries. Raw receipts and the historical index remain intact.
export function attachCriterionEvidence(entries,bank,options){
 need(Array.isArray(entries)&&Array.isArray(bank),'Invalid criterion evidence inputs');
 const policy=policyOf(options),items=new Map(bank.map(q=>[q.id,q])),seen=new Set();
 need(items.size===bank.length,'Duplicate criterion bank ID');
 return entries.map(entry=>{
  need(entry&&typeof entry.id==='string'&&!seen.has(entry.id),'Duplicate criterion index ID');seen.add(entry.id);
  const q=items.get(entry.id);
  need(q&&entry.content_hash===digest(q)&&entry.check_hash===fingerprint(q),'Stale criterion index identity');
  const content_sha256=fingerprint(q);
  const criterion_evidence=Object.fromEntries(CRITERIA.map(k=>{
   const source_sha256=digest({repository:'c2melendez/academia-paa-phuma',id:q.id,scope:[q.area,q.topic,q.subtopic,q.level],criterion:k});
   const dependencies=depsFor(policy,k);
   return [k,{content_sha256,source_sha256,dependencies,hash:digest({content_sha256,source_sha256,dependencies})}];
  }));
  return {...entry,criterion_evidence};
 });
}
// Advisory impact only: compare the per-criterion fingerprints already in the
// native index against the dependency policy that produced them. It never
// grants PASS or authorizes omitting a required gate. The policy preimage is
// required: a well-formed 64-hex digest that does not derive from the declared
// dependencies must not preserve a criterion.
export function criterionImpact(currentEntries,previousEntries,options){
 need(Array.isArray(currentEntries)&&Array.isArray(previousEntries),'Invalid criterion impact inputs');
 const policy=policyOf(options);
 const previous=new Map(previousEntries.map(e=>[e.id,e])),seen=new Set();
 need(previous.size===previousEntries.length,'Duplicate criterion impact baseline');
 const validEvidence=e=>e&&hex(e.content_hash)&&hex(e.check_hash)&&e.criterion_evidence&&CRITERIA.every(k=>{
  const row=e.criterion_evidence[k];
  if(!row)return false;
  const {content_sha256,source_sha256,dependencies,hash}=row;
  return content_sha256===e.check_hash&&hex(dependencies)&&
   source_sha256===digest({repository:'c2melendez/academia-paa-phuma',id:e.id,
    scope:[e.area,e.topic,e.subtopic,e.level],criterion:k})&&
   hash===digest({content_sha256,source_sha256,dependencies});
 });
 const records=currentEntries.map(entry=>{
  need(typeof entry?.id==='string'&&!seen.has(entry.id)&&hex(entry.content_hash),'Invalid criterion impact identity');
  seen.add(entry.id);
  const base=previous.get(entry.id);
  need(validEvidence(entry)&&validEvidence(base),'Invalid per-criterion evidence hash');
  // Recompute the dependency preimage instead of trusting the declared digest.
  // A mismatch invalidates only that criterion; unrelated criteria are kept.
  const derived=k=>depsFor(policy,k);
  const stale=CRITERIA.filter(k=>entry.criterion_evidence[k].hash!==base.criterion_evidence[k].hash||
   entry.criterion_evidence[k].dependencies!==derived(k)||
   base.criterion_evidence[k].dependencies!==derived(k));
  return {id:entry.id,content_changed:entry.content_hash!==base.content_hash,
   stale_criteria:stale,preserved_criteria:CRITERIA.filter(k=>!stale.includes(k)),semantic_status:'REVIEW',new_pass:0};
 });
 need([...previous.keys()].every(id=>seen.has(id)),'Criterion impact baseline ID missing from current index');
 return {authority:'CRITERION_IMPACT_PLANNING_ONLY_NO_PASS',records,
  stale_ids:records.filter(r=>r.stale_criteria.length>0).map(r=>r.id),
  new_pass:0,publication_authorized:false};
}

// Reviewed index of the native continuity report (job 153506686180).
// This is an observation baseline, never an accepted A-H ledger.
export function planAgainstReviewedIndex(entries,previous,options){
 const baseline={checkout:'5771f2b497352605dc75e086fb2f85b9bf0a124c',run:49822018770,artifact:17012826874,
  index_sha256:'3cfc116fa454b70861e2caa734dfa080aa3756a335ef18e76712de5467843641'};
 const unchanged=digest(entries)===baseline.index_sha256;
 if(!unchanged&&(!previous||previous.checkout!==baseline.checkout||
    digest(previous.criterion_evidence_index)!==baseline.index_sha256))
  return {baseline,status:'RECOVER_BASELINE',new_pass:0,publication_authorized:false,records:[],stale_ids:null};
 const impact=criterionImpact(entries,unchanged?entries:previous.criterion_evidence_index,options);
 return {...impact,baseline,status:unchanged?'EXACT_INDEX_MATCH':'COMPARED'};
}
