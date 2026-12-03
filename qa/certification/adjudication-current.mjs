// Current 7.11 routing; the historical 7.10 projector is pinned by published
// Proporciones evidence. Do not edit it or its immutable receipts.
import {projectDossiers as historicalProjectDossiers} from './adjudication.mjs';
const criteria=[...'ABCDEFGH'];
// Exact collisions remain blockers. A cosmetic signal is not a permanent veto
// once complete individual G has been adjudicated. No subcheck grants PASS.
export function nativeDossierDecision(entry,rubric){
 const sufficient=k=>rubric[k]?.status==='ASSESSED_SUFFICIENT'&&Number.isInteger(rubric[k].score)&&rubric[k].score>=3&&rubric[k].score<=4&&typeof rubric[k].reason==='string'&&rubric[k].reason.trim()&&Array.isArray(rubric[k].evidence)&&rubric[k].evidence.length>0;
 if(entry.reasons.includes('STIMULUS_COLLISION')||entry.reasons.includes('COSMETIC_REFRAME')&&!sufficient('G'))return 'ADJUDICATE_IDENTITY_SIGNAL';
 if(criteria.some(k=>rubric[k]?.status==='ASSESSED_INSUFFICIENT'))return 'REPAIR';
 if(entry.technical_check==='REVALIDATE_CHECK')return 'REVALIDATE_B_SUBCHECK';
 return criteria.every(sufficient)&&rubric.B.oracle_status==='VERIFIED'?'SUBMIT_NATIVE_ADJUDICATION':'COMPLETE_CRITERIA';
}

export function projectDossiers(index,bank,receipts,dependencies,options){
 const report=historicalProjectDossiers(index,bank,receipts,dependencies,options);
 const byId=new Map(index.entries.map(e=>[e.id,e]));
 return {...report,criteria_revision:'7.11',records:report.records.map(r=>{
  const decision=nativeDossierDecision(byId.get(r.id),r.criteria);
  return {...r,decision};
 })};
}
