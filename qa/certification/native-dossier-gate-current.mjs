// ADM 7.11 current dispatch adapter. The original gate is pinned by already
// published native cohorts. Do not edit historical bytes or receipts.
// Delegate all common authority and submission checks to the original gate.
import {decideNativeDossier as historicalDecision} from './native-dossier-gate.mjs';
const criteria=[...'ABCDEFGH'];
export function decideNativeDossier(d,{identityHold=false,staleCriteria=[]}={}){
 // Validate through the common gate before adapting the current evidence view.
 historicalDecision(d,{identityHold,staleCriteria});
 const view={...d,criteria:{...d.criteria}};
 for(const k of criteria){
  const c=d.criteria[k];
  if(staleCriteria.includes(k)||(c?.status==='ASSESSED_SUFFICIENT'&&typeof c.reason!=='string'))
   view.criteria[k]={...c,status:'MISSING'};
 }
 return historicalDecision(view,{identityHold,staleCriteria});
}
