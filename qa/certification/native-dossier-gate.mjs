// Common decision gate for new native cohorts. Historical readers stay pinned.
// A technical signal is not an automatic semantic rejection; a decision must
// cite exact scoped evidence. Never grant PASS or infer an oracle from a score.
const criteria=[...'ABCDEFGH'];
export function decideNativeDossier(d,{identityHold=false,staleCriteria=[]}={}){
 if(!d?.id||!d.criteria||!Array.isArray(staleCriteria)||staleCriteria.some(k=>!criteria.includes(k)))throw Error('Invalid dossier');
 // A stale negative verdict is not a current repair instruction. Revalidate
 // only that criterion; preserve current insufficient findings independently.
 const insufficient=criteria.filter(k=>!staleCriteria.includes(k)&&d.criteria[k]?.status==='ASSESSED_INSUFFICIENT');
 const pending=criteria.filter(k=>{const c=d.criteria[k];return staleCriteria.includes(k)||c?.status!=='ASSESSED_SUFFICIENT'||!Number.isInteger(c.score)||c.score<3||c.score>4||typeof c.reason!=='string'||!c.reason.trim()||!Array.isArray(c.evidence)||c.evidence.length===0||(k==='B'&&c.oracle_status!=='VERIFIED');});
 return {pending,insufficient,decision:identityHold?'ADJUDICATE_IDENTITY_SIGNAL':insufficient.length?'REPAIR':pending.length?'COMPLETE_CRITERIA':'SUBMIT_NATIVE_ADJUDICATION',semantic_status:'REVIEW',new_pass:0};
}
// Near signals need a documented decision, not a fixed cohort size or novelty
// requirement. Exact material duplicates may never be waived by this function.
export function resolveScopedIdentitySignals({exact,compound,near},decisions=new Map(),{itemHash,peerHashes=new Map()}={}){
 if(![exact,compound,near].every(Array.isArray)||!(decisions instanceof Map)||!(peerHashes instanceof Map))throw Error('Invalid identity screen');
 const unresolved=near.filter(s=>{
  const id=typeof s==='string'?s:s.id,d=decisions.get(id);
  return !(d?.decision==='DISTINCT_PEDAGOGICAL_STIMULUS'&&d.peer_id===id&&/^[a-f0-9]{64}$/.test(d.item_hash??'')&&/^[a-f0-9]{64}$/.test(d.peer_hash??'')&&d.item_hash===itemHash&&d.peer_hash===peerHashes.get(id)&&d.item_hash!==d.peer_hash&&String(d.reason??'').trim()&&String(d.evidence_ref??'').trim());
 });
 return {hold:exact.length>0||compound.length>0||unresolved.length>0,unresolved,semantic_status:'REVIEW',new_pass:0};
}
