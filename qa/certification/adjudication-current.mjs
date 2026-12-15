// Recover the routing portion of PR #103 on the current native consumer.
// Historical adjudication and receipt sources stay byte-for-byte unchanged.
import {projectDossiers as historicalProjectDossiers} from './adjudication.mjs';
import {decideNativeDossier} from './native-dossier-gate-current.mjs';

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
