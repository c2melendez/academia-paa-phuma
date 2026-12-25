// STEM-05 7.11 evidence planner: bind each criterion to real source bytes
// and a reviewed dependency preimage. Historical synthetic source hashes are
// retained as history only; they are never treated as source evidence.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {isAbsolute,relative,resolve} from 'node:path';
import {digest,fingerprint} from './incremental-index.mjs';

const CRITERIA=[...'ABCDEFGH'];
const hex=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const sha40=v=>typeof v==='string'&&/^[0-9a-f]{40}$/.test(v);
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const sourceIdentity=(entry,k)=>digest({
 repository:'c2melendez/academia-paa-phuma',
 id:entry.id,
 scope:[entry.area,entry.topic,entry.subtopic,entry.level],
 criterion:k
});
function safeSourceRef(ref){
 return typeof ref==='string'&&ref.length>0&&!ref.includes('\\')&&!isAbsolute(ref)&&
  !ref.split('/').some(part=>!part||part==='.'||part==='..');
}
function readSourceBytes(ref,options){
 const reader=typeof options.readSource==='function'?options.readSource:
  path=>readFileSync(resolve(process.cwd(),path));
 const value=reader(ref);
 return Buffer.isBuffer(value)?value:Buffer.from(value);
}
function sourceEvidenceFor(entry,k,options){
 const identity=sourceIdentity(entry,k);
 const rows=(Array.isArray(options.source_receipts)?options.source_receipts:[])
  .filter(row=>row&&row.id===entry.id&&row.criterion===k&&row.criteria_revision==='7.11');
 if(!rows.length)return {
  source_status:'MISSING_7.11',source_files:[],source_sha256:null,
  source_receipt_sha256:null,source_identity_sha256:identity,source_errors:[]
 };
 const refs=rows.map(row=>row.source_ref);
 if(new Set(refs).size!==refs.length)return {
  source_status:'UNAUTHENTICATED_7.11',source_files:[],source_sha256:null,
  source_receipt_sha256:null,source_identity_sha256:identity,source_errors:['DUPLICATE_SOURCE_REF']
 };
 const files=[],errors=[];
 let status='BOUND_7.11';
 for(const row of rows){
  const metadataValid=row.repository==='c2melendez/academia-paa-phuma'&&
   row.evidence_kind==='E1_CRITERION_SOURCE_FINGERPRINT'&&row.result==='success'&&
   row.id===entry.id&&row.criterion===k&&row.criteria_revision==='7.11'&&
   row.check_hash===entry.check_hash&&safeSourceRef(row.source_ref)&&
   hex(row.source_sha256)&&sha40(row.checkout)&&
   Number.isSafeInteger(row.run_id)&&row.run_id>0&&
   Number.isSafeInteger(row.job_id)&&row.job_id>0;
  if(!metadataValid){status='UNAUTHENTICATED_7.11';errors.push('INVALID_SOURCE_RECEIPT');continue;}
  try{
   const actual=createHash('sha256').update(readSourceBytes(row.source_ref,options)).digest('hex');
   if(actual!==row.source_sha256){status='STALE_7.11';errors.push('SOURCE_HASH_MISMATCH');continue;}
   files.push({source_ref:row.source_ref,source_sha256:row.source_sha256});
  }catch{
   status='STALE_7.11';errors.push('SOURCE_UNREADABLE');
  }
 }
 if(status!=='BOUND_7.11'||files.length!==rows.length)return {
  source_status:status,source_files:[],source_sha256:null,source_receipt_sha256:null,
  source_identity_sha256:identity,source_errors:[...new Set(errors)].sort()
 };
 files.sort((a,b)=>a.source_ref.localeCompare(b.source_ref));
 const orderedRows=[...rows].sort((a,b)=>String(a.source_ref).localeCompare(String(b.source_ref)));
 return {
  source_status:'BOUND_7.11',source_files:files,
  source_sha256:digest(files),source_receipt_sha256:digest(orderedRows),
  source_identity_sha256:identity,source_errors:[]
 };
}
function policyOf(options={}){
 need(options&&typeof options==='object'&&!Array.isArray(options),'Invalid criterion policy');
 need(hex(options.dependencies),'Missing criterion base dependency');
 const map=options.criterion_dependencies;
 if(map===undefined)return {
  base:options.dependencies,map:null,hashes:null,complete:false,mode:'BASE_ONLY'
 };
 need(map&&typeof map==='object'&&!Array.isArray(map)&&
  CRITERIA.every(k=>Object.hasOwn(map,k)&&Array.isArray(map[k])&&
   new Set(map[k]).size===map[k].length&&map[k].every(v=>typeof v==='string'&&v.trim())),
  'Invalid criterion dependency map');
 const hashes=options.dependency_hashes;
 need(hashes&&typeof hashes==='object'&&!Array.isArray(hashes)&&
  Object.values(hashes).every(hex),'Invalid criterion dependency hashes');
 for(const k of CRITERIA)for(const name of map[k])
  need(Object.hasOwn(hashes,name),'Missing criterion dependency '+name);
 return {
  base:options.dependencies,map,hashes,
  complete:options.dependency_policy_complete===true,
  mode:typeof options.dependency_policy_mode==='string'?
   options.dependency_policy_mode:'EXPLICIT_CRITERION_MAP'
 };
}
function depsFor(policy,k){
 if(!policy.map)return policy.base;
 const names=Object.fromEntries([...policy.map[k]].sort().map(name=>[name,policy.hashes[name]]));
 return digest({base:policy.base,mode:policy.mode,names});
}
function evidenceHash(row){
 return digest({
  content_sha256:row.content_sha256,
  source_status:row.source_status,
  source_files:row.source_files,
  source_sha256:row.source_sha256,
  source_receipt_sha256:row.source_receipt_sha256,
  source_identity_sha256:row.source_identity_sha256,
  source_errors:row.source_errors,
  dependencies:row.dependencies
 });
}
function sameSource(a,b){
 return a.source_status===b.source_status&&
  digest(a.source_files)===digest(b.source_files)&&
  a.source_sha256===b.source_sha256&&
  a.source_receipt_sha256===b.source_receipt_sha256&&
  a.source_identity_sha256===b.source_identity_sha256&&
  digest(a.source_errors)===digest(b.source_errors);
}
function validCurrentEvidence(entry,options,policy){
 if(!entry||!hex(entry.content_hash)||!hex(entry.check_hash)||!entry.criterion_evidence)return false;
 return CRITERIA.every(k=>{
  const row=entry.criterion_evidence[k];
  if(!row||row.content_sha256!==entry.check_hash||!hex(row.dependencies)||
   !hex(row.hash)||row.hash!==evidenceHash(row))return false;
  const expected=sourceEvidenceFor(entry,k,options);
  return sameSource(row,expected);
 });
}
function validHistoricalEvidence(entry,options){
 if(!entry||!hex(entry.content_hash)||!hex(entry.check_hash)||!entry.criterion_evidence)return false;
 return CRITERIA.every(k=>{
  const row=entry.criterion_evidence[k];
  if(!row||row.content_sha256!==entry.check_hash||!hex(row.dependencies))return false;
  // Original 7.11 index entries used a deterministic identity digest in the
  // source_sha256 slot. Preserve their exact hash as historical evidence, but
  // never count it as a verified source-byte fingerprint.
  if(row.source_status===undefined){
   return hex(row.source_sha256)&&
    row.hash===digest({content_sha256:row.content_sha256,source_sha256:row.source_sha256,dependencies:row.dependencies});
  }
  if(!hex(row.hash)||row.hash!==evidenceHash(row)||
   row.source_identity_sha256!==sourceIdentity(entry,k)||
   !Array.isArray(row.source_files)||!Array.isArray(row.source_errors))return false;
  if(row.source_status==='BOUND_7.11'){
   return row.source_files.length>0&&hex(row.source_sha256)&&hex(row.source_receipt_sha256)&&
    row.source_sha256===digest(row.source_files)&&
    row.source_files.every(source=>safeSourceRef(source.source_ref)&&hex(source.source_sha256));
  }
  return ['MISSING_7.11','UNAUTHENTICATED_7.11','STALE_7.11'].includes(row.source_status)&&
   row.source_files.length===0&&row.source_sha256===null&&row.source_receipt_sha256===null;
 });
}
// Attach authentic source-byte and dependency fingerprints to the existing
// native index. Missing 7.11 source receipts stay explicitly unbound.
export function attachCriterionEvidence(entries,bank,options={}){
 need(Array.isArray(entries)&&Array.isArray(bank),'Invalid criterion evidence inputs');
 const policy=policyOf(options),items=new Map(bank.map(q=>[q.id,q])),seen=new Set();
 need(items.size===bank.length,'Duplicate criterion bank ID');
 return entries.map(entry=>{
  need(entry&&typeof entry.id==='string'&&!seen.has(entry.id),'Duplicate criterion index ID');seen.add(entry.id);
  const q=items.get(entry.id);
  need(q&&entry.content_hash===digest(q)&&entry.check_hash===fingerprint(q),'Stale criterion index identity');
  const content_sha256=fingerprint(q);
  const criterion_evidence=Object.fromEntries(CRITERIA.map(k=>{
   const source=sourceEvidenceFor({...entry,...q},k,options);
   const dependencies=depsFor(policy,k);
   const row={content_sha256,...source,dependencies};
   return [k,{...row,hash:evidenceHash(row)}];
  }));
  return {...entry,criterion_evidence};
 });
}
// Advisory impact only. New IDs receive the complete A-H review; removed IDs
// are recorded, never silently ignored. Incomplete dependency policy or
// unbound source bytes blocks reuse without granting PASS or publication.
export function criterionImpact(currentEntries,previousEntries,options={}){
 need(Array.isArray(currentEntries)&&Array.isArray(previousEntries),'Invalid criterion impact inputs');
 const policy=policyOf(options);
 const previous=new Map(previousEntries.map(e=>[e.id,e])),seen=new Set();
 need(previous.size===previousEntries.length,'Duplicate criterion impact baseline');
 const records=currentEntries.map(entry=>{
  need(typeof entry?.id==='string'&&!seen.has(entry.id)&&hex(entry.content_hash)&&hex(entry.check_hash),
   'Invalid criterion impact identity');
  seen.add(entry.id);
  need(validCurrentEvidence(entry,options,policy),'Invalid per-criterion current evidence');
  const base=previous.get(entry.id);
  if(base)need(validHistoricalEvidence(base,options),'Invalid per-criterion baseline evidence');
  const contentChanged=entry.content_hash!==base?.content_hash;
  const stimulusChanged=!base||entry.check_hash!==base.check_hash;
  const feedbackChanged=!!base&&contentChanged&&!stimulusChanged;
  const stale=base?CRITERIA.filter(k=>{
   const current=entry.criterion_evidence[k],prior=base.criterion_evidence[k];
   const sourceBound=current.source_status==='BOUND_7.11'&&prior.source_status==='BOUND_7.11'&&
    current.source_sha256===prior.source_sha256&&
    digest(current.source_files)===digest(prior.source_files);
   const dependencyBound=policy.complete&&current.dependencies===depsFor(policy,k)&&
    prior.dependencies===depsFor(policy,k);
   return stimulusChanged||(k==='E'&&feedbackChanged)||!sourceBound||!dependencyBound;
  }):[...CRITERIA];
  const sourceBoundCriteria=CRITERIA.filter(k=>entry.criterion_evidence[k].source_status==='BOUND_7.11');
  return {
   id:entry.id,content_changed:contentChanged,
   baseline_status:base?'MATCHED_HISTORICAL':'NEW_ID',
   source_bound_criteria:sourceBoundCriteria,
   source_missing_criteria:CRITERIA.filter(k=>entry.criterion_evidence[k].source_status!=='BOUND_7.11'),
   stale_criteria:stale,
   preserved_criteria:CRITERIA.filter(k=>!stale.includes(k)),
   semantic_status:'REVIEW',new_pass:0
  };
 });
 const removed_ids=[...previous.keys()].filter(id=>!seen.has(id)).sort();
 return {
  authority:'CRITERION_IMPACT_PLANNING_ONLY_NO_PASS',
  records,
  stale_ids:records.filter(r=>r.stale_criteria.length>0).map(r=>r.id),
  new_ids:records.filter(r=>r.baseline_status==='NEW_ID').map(r=>r.id),
  removed_ids,
  dependency_policy_complete:policy.complete,
  dependency_policy_mode:policy.mode,
  source_bound_criteria:records.reduce((n,r)=>n+r.source_bound_criteria.length,0),
  source_missing_criteria:records.reduce((n,r)=>n+r.source_missing_criteria.length,0),
  new_pass:0,reuse_authorized:false,publication_authorized:false
 };
}


// STEM-05 dependency fingerprint: conservative superset over the existing
// native producer/consumer graph. A-H selective reuse remains disabled until
// the exact criterion-specific partition is independently reviewed.
const CRITERION_DEPENDENCY_PATHS=[
 'data/questionBank.js','src/catalog.js','src/certification/identity.js',
 'src/certification/freshExam.js','src/feedback.js',
 'qa/certification/incremental-index.mjs','qa/certification/criterion-impact.mjs',
 'qa/certification/check-provenance.mjs','qa/certification/adjudication-current.mjs',
 'qa/certification/adjudication.mjs','qa/certification/native-dossier-gate-current.mjs',
 'qa/certification/native-dossier-gate.mjs','qa/certification/disciplinary-adjudication.mjs',
 'qa/certification/operations-adjudication.mjs','qa/certification/browser-h-receipts.mjs',
 'qa/certification/r128-gh-receipts.mjs','qa/certification/reading-visual-compatibility.mjs',
 'qa/certification/production-batches.mjs','qa/certification/current-continuity-cursor.mjs',
 'qa/certification/verified-checks.json','scripts/phuma-pair-baseline.mjs',
 'tests/operationsR1-oracle.mjs','tests/math-engine.test.js',
 'tests/stem-adm-mechanisms.test.js','.github/workflows/deploy.yml','.github/workflows/stem-audit.yml','.github/workflows/pages-docente.yml','qa/certification/native-admission-segment-current.mjs','package.json'
];
export function criterionDependencySnapshot(){
 const paths=[...CRITERION_DEPENDENCY_PATHS].sort();
 const hashes=Object.fromEntries(paths.map(path=>[
  path,createHash('sha256').update(readFileSync(resolve(process.cwd(),path))).digest('hex')
 ]));
 return {
  schema:1,paths,hashes,sha256:digest({paths,hashes}),graph_complete:false,
  policy_mode:'BROAD_CONSERVATIVE_SUPERSET_NOT_CRITERION_SPECIFIC',
  limitation:'Known local producer, adjudication, oracle, batch, cursor, ledger and runner dependencies are fingerprinted for A-H. The exact A-H partition is not independently mapped; selective reuse is disabled.'
 };
}
export function criterionDependencyPolicy(snapshot){
 if(!snapshot||snapshot.schema!==1||!Array.isArray(snapshot.paths)||!snapshot.hashes||
  snapshot.sha256!==digest({paths:snapshot.paths,hashes:snapshot.hashes}))
  throw Error('Invalid criterion dependency snapshot');
 return {
  criterion_dependencies:Object.fromEntries(CRITERIA.map(k=>[k,[...snapshot.paths]])),
  dependency_hashes:snapshot.hashes,
  dependency_policy_complete:snapshot.graph_complete===true,
  dependency_policy_mode:snapshot.policy_mode
 };
}

// Immutable observed baseline from the native M0 artifact. Its old
// source_sha256 fields are identity hashes, not verified source bytes.
export function planAgainstReviewedIndex(entries,previous,options={}){
 const baseline={
  checkout:'5771f2b497352605dc75e086fb2f85b9bf0a124c',
  run:49822018770,
  artifact:17012826874,
  artifact_digest:'sha256:4e977ad6fec9129ef968ad45f89a62fdeea7c1979520be9969f53d2edb24d44b',
  index_sha256:'3cfc116fa454b70861e2caa734dfa080aa3756a335ef18e76712de5467843641',
  source_status:'HISTORICAL_SYNTHETIC_IDENTITY_ONLY'
 };
 if(!previous||previous.checkout!==baseline.checkout||
  !Array.isArray(previous.criterion_evidence_index)||
  digest(previous.criterion_evidence_index)!==baseline.index_sha256)
  return {
   baseline,status:'RECOVER_BASELINE',new_pass:0,publication_authorized:false,
   reuse_authorized:false,records:[],stale_ids:null,dependency_policy_complete:false
  };
 const impact=criterionImpact(entries,previous.criterion_evidence_index,options);
 return {...impact,baseline,status:'COMPARED'};
}

// STEM-08 scope: productivityReview and policy_sentinel are observation-only.
// They are intentionally excluded from planner 7.11 binding; no PASS, REUSE or
// product acceptance. Receipts and bytes remain in qa/stem/STEM-08.md.
