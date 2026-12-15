// Recover the routing portion of PR #103 on the current native consumer.
// Historical adjudication and receipt sources stay byte-for-byte unchanged.
import {projectDossiers as historicalProjectDossiers} from './adjudication.mjs';
import {decideNativeDossier} from './native-dossier-gate-current.mjs';
import {digest,CHECK} from './incremental-index.mjs';

// STEM-05 source review, not a second PASS ledger. Each pin binds the complete
// native receipt (including its run/job/checkout) to the already authenticated
// historical E1 result. The coordinator's PR #303 recovered the actual TAP
// receipt and its checkout; 18 individual records matched. A change in one
// record must not discard the other 17. New sources require local review.
// No claim of complete transitively equivalent execution environment or
// new v2.2 REUSE authority; the existing legacy partial-B path is preserved.
const reviewedNumericSource=Object.freeze({
 repository:'c2melendez/academia-paa-phuma',
 run_id:46118505409,job_id:140897572511,
 checkout:'c50575b87af40857f6d9d5fef60174ed76273b2f',
 reviewed_ledger_blob:'3e0bb87b8ec0d3b0fd463cd81c8617bb8b6b1bc6',
 coordinator_review:'https://github.com/c2melendez/Academia_Play/actions/runs/49466266364'
});
const reviewedNumericPins=Object.freeze({
 "matematicas-v2-basico-0": "8a63f8db9878be437e2f5b9a5f5ed5d0239ab5fe0a28138e972e4a34a2f6e009",
 "matematicas-v2-basico-15": "66f9786ce057c6c61c22edded3fffa7c192bb9deff037651e87aa81ea9c011c2",
 "matematicas-v2-basico-30": "207ee7a3c358ae893af2403a69609ba573fdac23a33224ed67953da878554873",
 "matematicas-v2-basico-45": "34186367bf3abf2fde717df0ec699286cdac3db2a84c2db686b420e4617abe33",
 "matematicas-v2-basico-60": "602ab0582630637565f93b2a89fb9007264ea5b849892321699e2d2917df0f45",
 "matematicas-v2-basico-75": "9584b99224b3465eb0e5117aa5c69c81e864b4cbfb0fa4054b2fe871c4232269",
 "matematicas-v2-intermedio-0": "bfa1c1550edbff15f988926b85ba7dc2820fb077fc8f49a00da52e3c8174fa25",
 "matematicas-v2-intermedio-15": "6a33da3e86dc75e94f6a60aaa129e1975a21e618370079749aa78bea05cfd07e",
 "matematicas-v2-intermedio-30": "c068a6d5ab436dd28fa4805bb8a0d7e7f38359f55c67b8e87eded338bf7e5466",
 "matematicas-v2-intermedio-45": "7fe910f8651f15e40b670a761cb426fd999b6cf1115c83cdadaa5f1d798fd8d0",
 "matematicas-v2-intermedio-60": "5a09ba4d628ab6d65297e5a4bd147d855425eab0a8c0eb99964f52cab14d67d7",
 "matematicas-v2-intermedio-75": "9c70cbbf63a4e22a81967fa1593858cb45a0d3e6e0b93f81dc19c00a466670d4",
 "matematicas-v2-avanzado-0": "202f6193510c33d6245c5aceb6e1afb3297b86c853619a5660979223ecb3342d",
 "matematicas-v2-avanzado-15": "e2d9ea5ebd93323e134b8060381335b5181766dc60dcfd49c0fcec952c3d452f",
 "matematicas-v2-avanzado-30": "06cd6e17419a765d4af1b4e01d8f1b331b103542160e1a66fa9cd09d801b8d3f",
 "matematicas-v2-avanzado-45": "d0294e1023c5287eac7554e93e442b54232bc532cbb6d0b18fdfec2178040a0d",
 "matematicas-v2-avanzado-60": "aed536604aee9fecff3a948bbf99f8b601ba31574b49d0c2dc8560f404a406d8",
 "matematicas-v2-avanzado-75": "e735f6aaec5809a139da39b650ead5c9aaea51c39cb5c5c93c16e4b3931b3398"
});
const needSource=(ok,message)=>{if(!ok)throw Error(message)};
export function reviewNumericReceiptSources(index,receipts){
 needSource(index?.semanticPromotionAuthorized===false&&Array.isArray(index.entries)&&Array.isArray(receipts),
  'Invalid current numeric source review inputs');
 const byId=new Map(receipts.map(r=>[r.id,r])),seen=new Set();
 needSource(byId.size===receipts.length,'Duplicate numeric receipt source');
 const observations=[];
 const entries=index.entries.map(e=>{
  needSource(typeof e.id==='string'&&e.id&&!seen.has(e.id),'Duplicate current numeric source identity');
  seen.add(e.id);
  const r=byId.get(e.id);
  if(!r&&e.technical_check!=='REUSE_VERIFIED_CHECK')return e;
  needSource(e.semantic_status==='REVIEW','Numeric source review cannot adjudicate semantic status');
  // The exact pin is external to the caller's ledger. Do not trust a
  // self-declared source hash, successful-looking metadata or another ID.
  const reviewed=!!r&&Object.hasOwn(reviewedNumericPins,e.id)&&
   r.check===CHECK&&r.repository===reviewedNumericSource.repository&&
   r.run_id===reviewedNumericSource.run_id&&r.job_id===reviewedNumericSource.job_id&&
   r.checkout===reviewedNumericSource.checkout&&digest(r)===reviewedNumericPins[e.id];
  const held=e.technical_check==='REUSE_VERIFIED_CHECK'&&!reviewed;
  const action=held?'REVIEW_UNAUTHENTICATED_SOURCE':reviewed?
   (e.technical_check==='REUSE_VERIFIED_CHECK'?'PRESERVE_LEGACY_PARTIAL_B':'REVIEW_CURRENT_IMPACT'):
   'REVIEW_UNAUTHENTICATED_SOURCE';
  observations.push({id:e.id,source_review:reviewed?'EXACT_REVIEWED_HISTORICAL_RECEIPT':'REVIEW_REQUIRED',
   action,receipt_sha256:r?digest(r):null,content_hash:e.content_hash,check_hash:e.check_hash});
  if(!held)return e;
  // Keep the current native queue vocabulary. This is a localized B hold,
  // not a material regression, new PASS, or permission to dispatch tests.
  return {...e,technical_check:'REVALIDATE_CHECK',priority:Math.min(e.priority,1),
   reasons:[...new Set([...e.reasons,'CHECK_STALE','RECEIPT_SOURCE_UNREVIEWED'])]};
 }).sort((a,b)=>a.priority-b.priority||(a.id<b.id?-1:a.id>b.id?1:0));
 needSource([...byId.keys()].every(id=>seen.has(id)),'Receipt outside native index');
 const counts={...index.counts,
  reuse_checks:entries.filter(e=>e.technical_check==='REUSE_VERIFIED_CHECK').length,
  execute_checks:entries.filter(e=>e.technical_check==='EXECUTE_CHECK').length,
  revalidate_checks:entries.filter(e=>e.technical_check==='REVALIDATE_CHECK').length};
 const sourceCounts={};
 for(const o of observations)sourceCounts[o.action]=(sourceCounts[o.action]??0)+1;
 return {...index,entries,counts,next:{...index.next,
  ids:entries.filter(e=>e.priority===entries[0]?.priority).slice(0,80).map(e=>e.id)},
  native_numeric_source_review:{
   authority:'HISTORICAL_SOURCE_REVIEW_ONLY_NO_NEW_PASS_NO_NEW_REUSE_NO_DISPATCH',
   reviewed_source:reviewedNumericSource,counts:sourceCounts,records:observations,
   new_pass:0,reuse_authorized:false,dispatch_authorized:false,
   residual:['complete_transitive_effective_inputs','runtime_equivalence','local_full_criterion_adjudication']
  }};
}


export function routeCurrentDossier(entry,record){
 if(!entry||entry.id!==record.id||entry.content_hash!==record.content_hash||
    entry.semantic_status!=='REVIEW'||record.semantic_status!=='REVIEW'||!Array.isArray(entry.reasons))
  throw Error('Invalid current routing identity');
 const staleCriteria=entry.technical_check==='REVALIDATE_CHECK'?['B']:[];
 const assessed=decideNativeDossier(record,{staleCriteria});
 // A documented, sufficient individual G can resolve a cosmetic signal;
 // an exact stimulus collision remains a hold. No rubric values are changed.
 const identityHold=entry.reasons.includes('STIMULUS_COLLISION')||
  (entry.reasons.includes('COSMETIC_REFRAME')&&assessed.pending.includes('G'));
 const routed=decideNativeDossier(record,{identityHold,staleCriteria});
 const decision=routed.decision==='COMPLETE_CRITERIA'&&staleCriteria.length?
  'REVALIDATE_B_SUBCHECK':routed.decision;
 return {...record,criteria_revision:'7.11',stale_criteria:staleCriteria,
  historical_decision:record.decision,decision,pending:routed.pending,insufficient:routed.insufficient};
}

export function projectDossiers(index,bank,receipts,dependencies,options){
 const historical=historicalProjectDossiers(index,bank,receipts,dependencies,options);
 const byId=new Map(index.entries.map(e=>[e.id,e]));
 const records=historical.records.map(r=>routeCurrentDossier(byId.get(r.id),r));
 return {...historical,criteria_revision:'7.11',records,
  routing_authority:'CURRENT_NATIVE_ROUTING_ONLY_NO_PASS_NO_REUSE',
  routing_changes:records.filter(r=>r.decision!==r.historical_decision).length};
}
