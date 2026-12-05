// ADM 7.11: resolve only scoped similarity subchecks with demonstrably distinct
// tasks. Never turn a hash screen into a complete G adjudication or PASS.
const hard=x=>x.exact.length>0||x.compound.length>0;
const need=(x,m)=>{if(!x)throw Error(m);};
const nearId=x=>typeof x==='string'?x:x?.id;
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
const bound=(row,id)=>nonempty(id)&&row?.id===id&&nonempty(row.hash);
const distinctPeer=(q,peer,id)=>bound(peer,id)&&peer.id!==q.id&&peer.hash!==q.hash;
const pairValid=p=>Array.isArray(p)&&p.length===2&&p.every(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x))&&p[0]!==p[1];
export function resolveSimSignal(r,cohortById){
 const q=cohortById.get(r.id);need(bound(q,r.id)&&q.hash===r.hash,'candidate hash mismatch');
 const local=r.local,bilateral=r.bilateral;
 const accepted=[],held=[];
 for(const signal of local.near){
  const peer=cohortById.get(nearId(signal));
  const same=distinctPeer(q,peer,nearId(signal))&&nonempty(q.scope)&&nonempty(q.level)&&nonempty(q.structure)&&peer.scope===q.scope&&peer.level===q.level&&typeof q.family==='string'&&q.family.trim()&&peer.family===q.family&&peer.structure===q.structure&&typeof q.visible==='string'&&q.visible.trim()&&typeof peer.visible==='string'&&peer.visible.trim()&&peer.visible!==q.visible&&typeof q.numbers==='string'&&q.numbers.trim()&&typeof peer.numbers==='string'&&peer.numbers.trim()&&peer.numbers!==q.numbers&&Number.isSafeInteger(q.family_size)&&q.family_size>=2&&peer.family_size===q.family_size;
  if(same&&!local.exact.includes(peer.id)&&!local.compound.includes(peer.id))accepted.push({id:peer.id,reason:'Same controlled family and level; distinct visible numeric inputs, distinct stimulus, no exact task or compound-expression match for this peer.'});
  else held.push({id:nearId(signal),reason:'Cross-family or unverified legacy similarity; individual decision required.'});
 }
 const blocked=hard(local)||hard(bilateral)||bilateral.near.length>0||held.length>0;
 return {id:r.id,hash:r.hash,accepted_local_near:accepted,held_local_near:held,hard_local:{exact:local.exact,compound:local.compound},hard_bilateral:{exact:bilateral.exact,compound:bilateral.compound},held_bilateral_near:bilateral.near,status:blocked?'EXCEPTION_REVIEW':'SCOPED_SIMILARITY_SUBCHECK_RESOLVED',semantic_status:'REVIEW'};
}
export function resolveCellSignal(r,cellById){
 const q=cellById.get(r.id);need(bound(q,r.id)&&q.hash===r.hash&&pairValid(q.pair),'candidate pair identity');
 const accepted=[],held=[];
 for(const signal of r.local.near){
  const peer=cellById.get(nearId(signal));
  const shared=distinctPeer(q,peer,nearId(signal))&&pairValid(peer.pair)?q.pair.filter(v=>peer.pair.includes(v)).length:0;
  if(shared===1&&!r.local.exact.includes(peer.id)&&!r.local.compound.includes(peer.id))accepted.push({id:peer.id,reason:'One shared observation; second independently visible observation differs. Ordered two-record task is not an identical pair. Full pedagogical G still needs independent decision and coverage.'});
  else held.push({id:nearId(signal),reason:'Pair equivalence or different modality not resolved by visible similarity.'});
 }
 const blocked=[r.local,r.bilateral,r.reserved].some(hard)||r.bilateral.near.length>0||r.reserved.near.length>0||held.length>0;
 return {id:r.id,hash:r.hash,accepted_local_near:accepted,held_local_near:held,hard_local:{exact:r.local.exact,compound:r.local.compound},held_bilateral:r.bilateral,held_reserved:r.reserved,status:blocked?'EXCEPTION_REVIEW':'SCOPED_SIMILARITY_SUBCHECK_RESOLVED',semantic_status:'REVIEW'};
}
