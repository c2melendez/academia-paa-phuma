// ADM 7.11: resolve only scoped similarity subchecks with demonstrably distinct
// tasks. Never turn a hash screen into a complete G adjudication or PASS.
import {resolveScopedIdentitySignals} from './native-dossier-gate.mjs';
// Ten pair decisions from the exact R214 artifact 16895957872, 49571482262.
// Each direction binds both actual content hashes, not just family/ID.
// First task subtracts and divides by 2/5 (5/n); second subtracts products (2/n).
// Distinct operations; same denominator is legitimate consolidation. No PASS.
const reviewedFractionPairPins=[
  [
    "de4e9e8793e2936cc43c008b576f57ebcaee570ae27afa235087e4d3cc088d6f",
    "f7ee002dfd14f93193eb63fdb348c9e1159b494347bb63b315d8e477e7ab5efa"
  ],
  [
    "d94709378d7733d5c6224877910022be83feb8366470830702e9e3c2ba54fd72",
    "fc67885efc3418c3deb1c3627a2988f56059c5f34e148649946db0ccd0de6571"
  ],
  [
    "afd699d377dbb2e6f75b981b9e55567bddf7eacca0756fb63161c09d7fca4fb6",
    "759439a17c9ae4c846c349928ec27f4b890321084a33a3543d8969fb0b612ae1"
  ],
  [
    "38af0786568e14993a4f88c4377b7dcd09149ea4258df292c07dcaf469de6216",
    "b234467fb7dc598d914eed780cad5261d6842a04c18a1b55c37eff6b27477cd2"
  ],
  [
    "ee2337c703b59589d20dea001c349ce883a03191d17f8dbb1d352a44566765d3",
    "f735b14dc0a084f41a39e6fd602adfa560a26c4524ddbbdf79bb9c8511132886"
  ],
  [
    "7e9300d4baa30d0de0f3b2b900d2c1c84e06770c9ba639bd6a2dc39b877b42dc",
    "63689c62e48fdbde2c62c6bd7633c8b05d883e41648665b0494064d3a445f3bd"
  ],
  [
    "0d98df5bdd4bd0485c8154f8308be5659abdf5a3c1fbacc4353f8ba573a90ce4",
    "db16433213589e2bd2cbd992b20af9cf80d988efc9db69997dbc260e34c1dd25"
  ],
  [
    "89490afa952a8966331a51bbf6ca5b826f44c66098d866ba24ff0aabee552c0e",
    "0a015f3cd93a8cbfe642a6cd9999eda6cdc51e70d5ae6702e5f3cfbd289d646d"
  ],
  [
    "f7fd987452419608618c77f0ebc7f76b730cb925f634048002489265afcdfa38",
    "51fc58b4a84a460410ff96e62daacbd83c6fbb97d1374f65670020eb6b078fce"
  ],
  [
    "9c458f9dfaf9987fa7da136e5f7d77e237053f7c682dffaaae1cc0ff4ccdd6f5",
    "ce866d5e3158096b0dd26f3db3ce9d9c0365a48e061a0dc0d1e79c4bdeefe167"
  ]
];
export function reviewedFractionPairDecisions(){
 const result=new Map();
 for(const [k,[a,b]] of reviewedFractionPairPins.entries()){
  const left='adm-r208-fracciones-avanzado-1-'+k,right='adm-r208-fracciones-avanzado-4-'+k,n=k+5;
  const reason='Con denominador '+n+', la primera tarea resta y divide por 2/5 (5/'+n+'); la segunda resta dos productos (2/'+n+'). Cambian las operaciones y la decisión, no solo la representación.';
  for(const [id,peer_id,item_hash,peer_hash] of [[left,right,a,b],[right,left,b,a]])result.set(id,new Map([[peer_id,{decision:'DISTINCT_PEDAGOGICAL_STIMULUS',peer_id,item_hash,peer_hash,reason,evidence_ref:'R214 artifact 16895957872; PHUMA p.57 ejercicio 39; inspección individual del par'}]]));
 }
 return result;
}
const hard=x=>x.exact.length>0||x.compound.length>0;
const need=(x,m)=>{if(!x)throw Error(m);};
const nearId=x=>typeof x==='string'?x:x?.id;
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
const bound=(row,id)=>nonempty(id)&&row?.id===id&&nonempty(row.hash);
const distinctPeer=(q,peer,id)=>bound(peer,id)&&peer.id!==q.id&&peer.hash!==q.hash;
const pairValid=p=>Array.isArray(p)&&p.length===2&&p.every(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x))&&p[0]!==p[1];
export function resolveSimSignal(r,cohortById,reviewedPairs=new Map()){
 const q=cohortById.get(r.id);need(bound(q,r.id)&&q.hash===r.hash,'candidate hash mismatch');
 const local=r.local,bilateral=r.bilateral;
 const accepted=[],held=[];
 for(const signal of local.near){
  const peer=cohortById.get(nearId(signal));
  const same=distinctPeer(q,peer,nearId(signal))&&nonempty(q.scope)&&nonempty(q.level)&&nonempty(q.structure)&&peer.scope===q.scope&&peer.level===q.level&&typeof q.family==='string'&&q.family.trim()&&peer.family===q.family&&peer.structure===q.structure&&typeof q.visible==='string'&&q.visible.trim()&&typeof peer.visible==='string'&&peer.visible.trim()&&peer.visible!==q.visible&&typeof q.numbers==='string'&&q.numbers.trim()&&typeof peer.numbers==='string'&&peer.numbers.trim()&&peer.numbers!==q.numbers&&Number.isSafeInteger(q.family_size)&&q.family_size>=2&&peer.family_size===q.family_size;
  if(same&&!local.exact.includes(peer.id)&&!local.compound.includes(peer.id))accepted.push({id:peer.id,reason:'Same controlled family and level; distinct visible numeric inputs, distinct stimulus, no exact task or compound-expression match for this peer.'});
  else {
   const id=nearId(signal),decision=reviewedPairs.get(r.id)?.get(id);
   const reviewed=distinctPeer(q,peer,id)&&q.scope===peer.scope&&q.level===peer.level&&nonempty(q.visible)&&nonempty(peer.visible)&&q.visible!==peer.visible&&!resolveScopedIdentitySignals({exact:local.exact,compound:local.compound,near:[signal]},new Map([[id,decision]]),{itemHash:q.hash,peerHashes:new Map([[id,peer.hash]])}).hold;
   if(reviewed)accepted.push({id,reason:decision.reason,evidence_ref:decision.evidence_ref});
   else held.push({id,reason:'Cross-family or unverified legacy similarity; individual decision required.'});
  }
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
