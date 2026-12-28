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
// E1 archive 17705578438 (sha256 01cdd185025d8ffebba6df9a9ade1b12eb4eb40507bc3a86a764f949ece7c8bb).
// Only fingerprints of the 48 individual dossiers already reviewed by the
// 7.11 consumer. No scores, answers or new adjudications are stored here.
const dossierPins=Object.freeze({
 "matematicas-v2-avanzado-0": "a9415d99c6e267050f28274baed379a67c82634f5f38ca17f73a1aba86f74ac2",
 "matematicas-v2-avanzado-15": "8843ba5f14e81a34788bfc503d7095ef52a82785d887977cc137467871115792",
 "matematicas-v2-avanzado-30": "94483c94495617bb698c9e57faed63bae47d350bdbb784bca7b49722d729d177",
 "matematicas-v2-avanzado-45": "ee49d3414e970688005364749ee2929f6c51b33a4380a1d57e3567c5b769c2d0",
 "matematicas-v2-avanzado-60": "525a0fc206bb576890174be25d565d22893cb9bf8d8c78059162b124f85de5e0",
 "matematicas-v2-avanzado-75": "9927a74d257b4c973bac5dda6635dcb1338fe42a5a04e862cdf025fed0e5fafb",
 "matematicas-v2-basico-0": "dfeffa5013720e80e74d7599d6c8e5217a595414978d6dd99c50d1e629225d61",
 "matematicas-v2-basico-15": "ea0871a9661354d4c5251753b84fb8c52e727c4e457e23ca910af178ae97f412",
 "matematicas-v2-basico-30": "77d990f168d2a9350e65e44203b5aad3d2f79b684b5b90878b309435511f9483",
 "matematicas-v2-basico-45": "734af90c3952a8da8105c7bd6abe2fee5ed5fb87962cac3d6e8e7b5445ee2552",
 "matematicas-v2-basico-60": "ccf45888b45a03f1a52717d3bcbf41d6cb28983af50f9f1379dce95a9dfa2070",
 "matematicas-v2-basico-75": "30e6da9991849fea92cf423048f7d625a6e1616afd0ada2fee075c078904a25f",
 "matematicas-v2-intermedio-0": "13cdfb55d4905c6db3911596741d401495426b392e54fb81016fc02836a0afcf",
 "matematicas-v2-intermedio-15": "4fcca1e903f0d70ff4414014081906be963e3309f84092bf0cf2c84aab8b74cb",
 "matematicas-v2-intermedio-30": "4cdfb1c4cf6189f7ddc0f8becf1d13569ff7ea64d0600142676cef332422a237",
 "matematicas-v2-intermedio-45": "822e0753f230297145408d27ea194f9a3f40d18699d387741ccd41a37b5ee3a7",
 "matematicas-v2-intermedio-60": "2fd257d6bbf25764e1de1921b1433511f9cbf4d5ff212575ad65ea57629797c0",
 "matematicas-v2-intermedio-75": "0525733bc2984e87379b7e9f491a322121cdf81fcb05fd32d5735de73f93d8b8",
 "disciplinary-avanzado-naturales-12": "9426fd44fcaebd60c97abc8472e87f204e1e25a3d78f7e9c030f8552050e2b00",
 "disciplinary-avanzado-naturales-13": "c1306569d47b301233407da13c3608b8eef407cd521ac5f49ab9c0e313cf5e62",
 "disciplinary-avanzado-naturales-14": "f1f66fc5be408b4956809b0e3e6d09861e4ab7d978470f22df9db428da35e9ac",
 "disciplinary-avanzado-naturales-15": "64c88d7d8b9c9d2abaabfafcc990b4fd9751d84f638b49c13052e50f04358422",
 "disciplinary-avanzado-naturales-16": "b680cf5a3b59595506baa33094e8d9b6b7eae80d1bc32306410772dc621e0a45",
 "disciplinary-avanzado-naturales-17": "dfecb17326ea7a427719d2e29e732e3a042884d79c489cb2fba418b9826545f3",
 "disciplinary-intermedio-naturales-0": "10a60d69fe9cd911a63853d458657675fbbd3afb9cd66dacc1650bcbb01dead8",
 "disciplinary-intermedio-naturales-1": "e4ccf10ba3beee2218f75015bf97a6c0abb625eac030fe2f0b968deafb01e918",
 "disciplinary-intermedio-naturales-2": "863aa3d7e4e8d42fe9ab80211ca71161bdc6c0b593905411da11b1ad5ac4f8e6",
 "disciplinary-intermedio-naturales-3": "5e985e891d5afb3c7f2265d7365f85b9db9608a7244e591745345828a86baed2",
 "disciplinary-intermedio-naturales-4": "e28e75e158e92f55a492efc5bb3bc4f8127bf7d6c92ae8e0c99f6cca054c3d6a",
 "disciplinary-intermedio-naturales-5": "12f81ec10ef64fd42ac21ef4a3878516ca75fa446d2de53fe4ae8bc281f3ffba",
 "spanish-editorial-avanzado-14": "6810761a7cbfc112368a748f5a7e1c7095588fb75208791034382af397c295c6",
 "spanish-editorial-avanzado-15": "b32d7bc1a39536f0efb04cb169b84de458c0f14ac203146b309f8c7ddb58c178",
 "spanish-editorial-avanzado-16": "38fa5988a426ab701fc3a196391e68c51ea45511c2b92300140b96b554228dbd",
 "spanish-editorial-avanzado-17": "c6ab48c89d366ff0f5030a7c4183427228a8ede9f74a772f5383503691fcee24",
 "spanish-editorial-avanzado-18": "070b86008424ccc1fabd550193d25d10e37cb6f5e6782c35dea5f42d2917bd31",
 "spanish-editorial-avanzado-19": "419f58ffd9d0d319389f5f412afb4c947e61e12e0850816315d0b535ca44ff5e",
 "spanish-editorial-intermedio-0": "c0ed351dffce3f7f905710a4b9c948f73036ee7a73d2355385e6100ed236ccf9",
 "spanish-editorial-intermedio-1": "9c6e6f268a196213be8c2c93dc394656c6a1c174d2f3386967c2130348b4ea31",
 "spanish-editorial-intermedio-10": "c44e331dfbbc725047a43e73580a9e6515c68e88441ccd27b5d47d21e036a63e",
 "spanish-editorial-intermedio-11": "022aedfb8643528a302a7b70c60332fb5f757d8b272e9842d9ebaab30fd068c7",
 "spanish-editorial-intermedio-2": "96890b78c789673c8242a5ecc1624f72258efb86714d4092f6cb644cf1470ee9",
 "spanish-editorial-intermedio-3": "5a2a2c9f95a0130493b54f50b39313b23266434820b2ce09b40b1b26bc891e8b",
 "spanish-editorial-intermedio-4": "76c83552497d8c3fda386f64ec6ea2f20a3b3bcf44379fc1a3e1c40ed67d137b",
 "spanish-editorial-intermedio-5": "6b684326c43b6fd900d418ad43a4085627aa0f84cd4e323397f89a8a808e4c70",
 "spanish-editorial-intermedio-6": "71f82b5f03198587e4e2175f944cc5008c1f54c8fe41ce0932906193898a6af7",
 "spanish-editorial-intermedio-7": "62eeb51d8f7f42b12fabb31d7b64f948e6da8890673665cb32ab068d59ed1708",
 "spanish-editorial-intermedio-8": "f6e834fab432da3e0e7e087fbd243bc3b3508527bda37ab70c5003d6d1678f15",
 "spanish-editorial-intermedio-9": "5e35877750b02a0085ca0f2eb335c88e9a2b9da67de987c97b1be93cc907c8f4"
});
const reviewedSources=Object.freeze({
 "qa/certification/operations-adjudication.mjs": "46e7018146f7642514e1de20b8c1683016cce06e469e10c9aa31f187d68f8dde",
 "tests/operationsR1-oracle.mjs": "d15d4c4369d859c02d24ee116aa7ff812612e21e73690ad31b02226afcd43775",
 "qa/certification/MAT-ARIT-01-objective-map.json": "d2a5742615ff184210a07ee54ebe8429b7b8e64ea009bd0703ae8ee4b8d4b316",
 "qa/certification/evidence/MAT-ARIT-01-R89-H.json": "ac39dfe9553e41047a68681438863e7750df13331e640b6100608f2e24fc2c9c",
 "qa/certification/browser-h-receipts.mjs": "3fb05ed0dcec56912ad7e5689cdb14d0b3b02d83a8fe8ed27bf15a9afd17af6a",
 "qa/certification/evidence/ADM-R106-disciplinary-individual.json": "7e991ee4424b265b305e67677307466c4e1a111ef277a099a99ec7fbb1c4b3ae",
 "qa/certification/disciplinary-adjudication.mjs": "ca1afd42f78f8a5ca6030fcb907ef49c24a8aea64024d7003cf467272f67b07b"
});

// Reconcile the native evidence before feeding the existing per-criterion
// reader. An insufficient assessment has a source too. A signal does not.
export function reviewedDossierSources(entries,adjudication){
 need(adjudication.criteria_revision==='7.11','Unexpected native source revision');
 const index=new Map(entries.map(e=>[e.id,e])),seen=new Set(),rows=[];
 const repository='c2melendez/academia-paa-phuma';
 for(const r of adjudication.records){
  need(!seen.has(r.id),'Duplicate native dossier source');seen.add(r.id);
  const e=index.get(r.id);
  if(!e||!Object.hasOwn(dossierPins,r.id)||e.content_hash!==r.content_hash||
     digest([r.id,r.content_hash,e.check_hash,r.criteria_revision,r.criteria])!==dossierPins[r.id])continue;
  for(const criterion of CRITERIA){
   const c=r.criteria[criterion];
   if(!['ASSESSED_SUFFICIENT','ASSESSED_INSUFFICIENT'].includes(c.status))continue;
   const primary=c.evidence[0];
   need(primary.content_hash===r.content_hash,'Misbound native criterion source');
   const refs=[primary.source];
   if(primary.source==='qa/certification/operations-adjudication.mjs'){
    refs.push('tests/operationsR1-oracle.mjs','qa/certification/MAT-ARIT-01-objective-map.json');
   }else if(primary.source==='qa/certification/evidence/MAT-ARIT-01-R89-H.json'){
    refs.push('qa/certification/browser-h-receipts.mjs');
   }else if(primary.source==='qa/certification/evidence/ADM-R106-disciplinary-individual.json'){
    refs.push('qa/certification/disciplinary-adjudication.mjs');
   }else throw Error('Unreviewed native criterion source');
   for(const source_ref of refs){
    need(Object.hasOwn(reviewedSources,source_ref),'Missing source pin');
    rows.push({repository,id:r.id,criterion,criteria_revision:'7.11',check_hash:e.check_hash,
     evidence_kind:'E1_CRITERION_SOURCE_FINGERPRINT',source_ref,source_sha256:reviewedSources[source_ref],
     checkout:'1072b4748aab71a0a8e7dfd884155e3b2c5e4dfe',run_id:51437380028,job_id:158945610669,
     result:'success',dossier_sha256:dossierPins[r.id]});
   }
  }
 }
 return rows;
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
 // STEM-03 identity producer and its inputs. Broad invalidation only.
 'data/advancedVisualBank.js',
 'data/capacityR55Candidates.js',
 'data/capacityR56Candidates.js',
 'data/capacityR57Candidates.js',
 'data/curated.js',
 'data/disciplinaryBank.js',
 'data/enrichmentBank.js',
 'data/foundationBank.js',
 'data/gameBank.js',
 'data/gameM1Basic.js',
 'data/gameM1Extended.js',
 'data/gapClosureBank.js',
 'data/geneticsIndependentCandidates.js',
 'data/ideaPrincipalStudyBank.js',
 'data/mathEngine.js',
 'data/operationsR1.js',
 'data/operationsR3Candidates.js',
 'data/precisionBank.js',
 'data/readingBank.js',
 'data/spanishEditorialBank.js',
 'data/spanishExplanations.js',
 'data/spanishR1.js',
 'data/visualBank.js',
 'src/certification/candidateIsolation.js',
 'qa/certification/preventive-originality.mjs',
 'scripts/phuma-pair-r53-compare.mjs',
 'scripts/phuma-pair-preventive-screen.mjs',
 'scripts/phuma-pair-stem03-index.mjs',
 'qa/certification/r71-play-transfer-fingerprints.json',
 'tests/adm-preventive-originality.test.js',
 'tests/r53-bilateral-screen.test.js',
 '.github/workflows/stem03-bilateral.yml',

 'qa/certification/MAT-ARIT-01-objective-map.json','qa/certification/evidence/MAT-ARIT-01-R89-H.json',
 'qa/certification/evidence/ADM-R106-disciplinary-individual.json',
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


// STEM-03 · 7.11. Compare only reviewed job definitions. A declared
// command is not a successful run. Preserve both obligations and all IDs.
const stem03Sources = {
  ".github/workflows/deploy.yml": "60e08d9585de5cc134b3d97b9c8ad9ac884e72828bd4d23e02b461c826fda09a",
  ".github/workflows/stem-audit.yml": "16f89d998b47d7f1cfa12bfd4655a50db1115c74e2a7506982b0058f83d412a3",
  "qa/certification/preventive-originality.mjs": "65c3ee2c444cd6ca21d62422360fa1ba4d93849396ebdbeed7013f72b3560a9c",
  ".github/workflows/stem03-bilateral.yml": "ff8ae4ff7db49ce9845e25875beb357f1d211a6b9b2afd821e324ef0bdb9e4dd"
};
const stem03Jobs = [
  {
    "workflow": ".github/workflows/deploy.yml",
    "job": "validate",
    "obligation": "M0",
    "effect": "publication inputs",
    "inputs": "bank + deployment"
  },
  {
    "workflow": ".github/workflows/stem-audit.yml",
    "job": "stem05",
    "obligation": "7.11",
    "effect": "impact manifest",
    "inputs": "bank + reviewed baseline"
  }
];
export function planStem03Overlap(checkout,entries,read=readFileSync){
 const hash=value=>createHash('sha256').update(value).digest('hex');
 const command='node scripts/phuma-pair-baseline.mjs';
 const ids=new Set(), groups=new Map();
 const inventory=entries.map(row=>{
  const {id,content_hash:content}=row;
  if(typeof id!=='string'||!id||ids.has(id)||!/^[a-f0-9]{64}$/.test(content))
   throw Error('invalid STEM-03 identity');
  ids.add(id);
  groups.set(content,(groups.get(content)??0)+1);
  return [id,content];
 });
 if(!inventory.length||!/^[a-f0-9]{40}$/.test(checkout)) throw Error('invalid STEM-03 checkout');
 const changed=[];
 for(const [path,expected] of Object.entries(stem03Sources)){
  try{if(hash(read(path))!==expected)changed.push(path)}
  catch{changed.push(path)}
 }
 return {checkout,revision:'7.11',authority:'OBSERVATION_ONLY_NO_PASS_NO_REUSE',
  records:ids.size,inventory_sha256:hash(JSON.stringify(inventory)),
  repeated_content_groups:[...groups.values()].filter(n=>n>1).length,
  command,environment:'ubuntu-latest / Node 22',jobs:stem03Jobs.map(job=>({...job})),
  result:'DECLARATIONS_ONLY',changed,decision:changed.length?'REVIEW':'KEEP_DISTINCT_OBLIGATIONS',
  new_pass:0,reuse_authorized:false,saved_seconds:0};
}

// STEM-04 · bind the existing M0 receipt to the 7.11 queue. The reviewed
// sequence includes commands and origins. Only the native verifier closes M0.
export function observeNativeM0(checkout,read=readFileSync){
 const base={revision:'7.11',checkout,authority:'OBSERVATION_ONLY_NO_PASS_NO_REUSE',
  new_pass:0,reuse_authorized:false,dispatch_authorized:false};
 const fallback={...base,decision:'REVIEW_FULL_NATIVE_SCOPE'};
 try{
  const bytes=read('reports/qa-m0.json');
  const r=JSON.parse(bytes);
  if(!(/^[a-f0-9]{40}$/.test(checkout)&&r.module==='M0'&&r.gitSha===checkout&&r.ok===true&&r.failed?.length===0&&r.missing?.length===0&&
   Array.isArray(r.results)&&r.results.length===7&&r.results.every(x=>
    x.status==='PASS'&&x.exitCode===0&&x.error===null&&Number.isFinite(x.durationMs)&&x.durationMs>=0)&&
   r.results.at(-1).syntaxExecutions===1))return fallback;
  const shape=r.results.map(x=>[x.stage,x.sharedSyntaxFrom??null,x.buildCommands??null]);
  const sha=body=>createHash('sha256').update(body).digest('hex');
  const contract=sha(JSON.stringify(shape));
  if(contract!=='6c2ac6f0efbc84da0243483a3134fb36cb7cef8194a49b31cec9a36518e00b62')return fallback;
  return {...base,decision:'OBSERVED_NATIVE_M0',contract,report_sha256:sha(bytes),
   obligations:shape.length,syntax_invocations:1};
 }catch{return fallback}
}

// STEM-05. Preserve the native planner's immutable admissions. This second
// observation compares actual source bytes against the reviewed queue, even
// for criteria whose historical receipts do not authorize selective reuse.
export function planStem05Review(checkout,fronts,read=readFileSync){
 const base={checkout,revision:'7.11',authority:'OBSERVATION_ONLY_NO_PASS_NO_REUSE',
  new_pass:0,reuse_authorized:false,dispatch_authorized:false,graph_complete:false,
  decision:'REVIEW_FULL_NATIVE_SCOPE'};
 const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
 const hash=value=>sha(JSON.stringify(value));
 try{
  const ref=JSON.parse(read('qa/certification/stem-adm-matrix-2026-12-16.json')).stem_revalidation_20261227_05;
  need(/^[a-f0-9]{40}$/.test(checkout)&&ref.repository==='c2melendez/academia-paa-phuma'&&
   ref.checkout==='1f1fee9019f14b2bdde9253d5b1ab5ba891d4a1e'&&ref.reference.sha256==='d93ccae8e186708f170d1a4320e2b2721fca8254e58cccf2b00d788afefc8548'&&fronts.length===ref.groups.length,'reference');
  const cache=new Map(),ids=new Set(),changed=[],states={},dependencies=[];
  for(const [index,front] of fronts.entries()){
   const rows=front.criterion_evidence_index;
   need(rows.length>0&&rows.length===front.entries.length,'inventory');
   const inputs=front.criterion_dependency_snapshot.hashes;
   dependencies.push(Object.keys(inputs).sort().map(p=>[p,inputs[p]]));
   for(const [j,row] of rows.entries()){
    const live=front.entries[j];
    need(row.id&&row.id===live.id&&!ids.has(row.id)&&hex(row.content_hash)&&row.content_hash===live.content_hash&&
     live.check_hash===row.check_hash&& Object.keys(row.criterion_evidence).sort().join('')==='ABCDEFGH','identity');
    ids.add(row.id);
   }
   for(const k of 'ABCDEFGH'){
    const projection=rows.map(row=>{
     const x=row.criterion_evidence[k],state=x.source_status,source=x.source_sha256;
     need(x.content_sha256===row.check_hash&&hex(x.dependencies)&&x.hash===evidenceHash(x),'criterion');
     states[state]=(states[state]??0)+1;
     const files=x.source_files.map(({source_ref:p,source_sha256:h})=>{
      need(typeof p==='string'&&/^[A-Za-z0-9_./-]+$/.test(p)&&!p.startsWith('/')&&!p.split('/').includes('..'),'path');
      if(!cache.has(p))cache.set(p,sha(read(p)));
      need(cache.get(p)===h,'bytes');
      return [p,h];
     });
     need(state!=='BOUND_7.11'||(hex(source)&&files.length>0),'missing source');
     return [row.id,row.content_hash,x.content_sha256,state,source,files];
    });
    if(hash(projection)!==ref.groups[index][k])changed.push([index,k]);
   }
  }
  const dependency_sha256=hash(dependencies);
  const drift=dependency_sha256!==ref.dependency_sha256;
  return {...base,reference:ref.reference.artifact,records:ids.size,states,source_files:cache.size,
   dependency_sha256,changed,dependency_drift:drift,
   reason:drift?'DEPENDENCY_CHANGED':changed.length?'EVIDENCE_CHANGED':'MATCHED_WITH_RESIDUALS'};
 }catch{
  return {...base,reason:'INVALID_OR_MISSING_EVIDENCE'};
 }
}
