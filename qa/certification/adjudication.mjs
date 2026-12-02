// Advisory native Sim dossier projection; no Play receipts and no semantic promotion.
import {readDisciplinaryReview,assessDisciplinary,readSuccessorReview,assessSuccessor} from './disciplinary-adjudication.mjs';
import {assessOperation,assessR128Operation} from './operations-adjudication.mjs';
import {readHReceipt,assessH} from './browser-h-receipts.mjs';
import {readR128GH,assessR128GH} from './r128-gh-receipts.mjs';
import {CHECK,digest,fingerprint} from './incremental-index.mjs';
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const hex=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const criteria=[...'ABCDEFGH'];
export function projectDossiers(index,bank,receipts,dependencies,{includeR128GH=true}={}){
 need(index?.semanticPromotionAuthorized===false&&Array.isArray(index.entries)&&Array.isArray(bank)&&Array.isArray(receipts)&&hex(dependencies),'invalid native inputs');
 const byId=new Map(bank.map(q=>[q.id,q])),byReceipt=new Map(receipts.map(r=>[r.id,r])),seen=new Set();
 need(byId.size===bank.length&&byReceipt.size===receipts.length&&index.entries.length===bank.length,'duplicate or incomplete cohort');
 const hReceipt=readHReceipt(),disciplinary=readDisciplinaryReview(),successors=readSuccessorReview();
 const gh=includeR128GH&&bank.some(q=>q.id.startsWith('adm-r128-operaciones-'))?readR128GH():null;
 const records=index.entries.map(e=>{
  const q=byId.get(e.id);
  need(q&&!seen.has(e.id)&&e.semantic_status==='REVIEW'&&e.content_hash===digest(q)&&e.check_hash===fingerprint(q),'invalid current native identity');
  seen.add(e.id);
  const rubric=Object.fromEntries(criteria.map(c=>[c,{status:'MISSING',score:null,evidence:[]}]));
  const r=byReceipt.get(e.id);
  if(e.technical_check==='REUSE_VERIFIED_CHECK'){
   need(r&&r.repository==='c2melendez/academia-paa-phuma'&&r.check===CHECK&&r.status==='VERIFIED_CHECK'&&r.evidence_kind==='E1_CI_EXECUTED_NUMERIC_CHECK'&&r.result==='success'&&r.dependencies===dependencies&&r.check_hash===e.check_hash&&/^[0-9a-f]{40}$/.test(r.checkout)&&Number.isSafeInteger(r.run_id)&&r.run_id>0&&Number.isSafeInteger(r.job_id)&&r.job_id>0,'invalid numeric receipt provenance');
   rubric.B={status:'PARTIAL',score:null,evidence:[{check:CHECK,check_hash:r.check_hash,receipt_content_hash:r.content_hash,dependencies:r.dependencies,checkout:r.checkout,run_id:r.run_id,job_id:r.job_id}]};
  }else if(e.technical_check==='EXECUTE_CHECK'||e.technical_check==='REVALIDATE_CHECK'){
   rubric.B.status=e.technical_check==='REVALIDATE_CHECK'?'STALE_SUBCHECK':'MISSING';
  }else need(e.technical_check==='NOT_APPLICABLE_TO_PILOT','unknown technical state');
  need(Array.isArray(e.reasons),'invalid native reasons');
  if(e.reasons.includes('STIMULUS_COLLISION')||e.reasons.includes('STRUCTURAL_REVIEW')||e.reasons.includes('COSMETIC_REFRAME')){
   rubric.G={status:'SIGNAL_REVIEW',score:null,evidence:e.reasons.filter(s=>['STIMULUS_COLLISION','STRUCTURAL_REVIEW','COSMETIC_REFRAME'].includes(s))};
  }
  const assessed=assessOperation(q,e);
  if(assessed)for(const [k,v] of Object.entries(assessed))rubric[k]=v;
  const candidate=assessR128Operation(q,e);if(candidate)for(const [k,v] of Object.entries(candidate))rubric[k]=v;
  const h=assessH(q,e,hReceipt);if(h)rubric.H=h;
  const discipline=assessDisciplinary(q,e,disciplinary);if(discipline)for(const [k,v] of Object.entries(discipline))rubric[k]=v;
  const successor=assessSuccessor(q,e,successors);if(successor)for(const [k,v] of Object.entries(successor))rubric[k]=v;
  const ghAssessment=gh?assessR128GH(q,e,gh):null;if(ghAssessment)for(const [k,v] of Object.entries(ghAssessment))rubric[k]=v;
  const pending=criteria.filter(k=>rubric[k].status!=='ASSESSED_SUFFICIENT');
  const insufficient=criteria.filter(k=>rubric[k].status==='ASSESSED_INSUFFICIENT');
  return {id:e.id,scope:{area:q.area,topic:q.topic,subtopic:q.subtopic,level:q.level},content_hash:e.content_hash,criteria:rubric,pending,insufficient,semantic_status:'REVIEW',decision:e.reasons.includes('STIMULUS_COLLISION')||e.reasons.includes('COSMETIC_REFRAME')?'ADJUDICATE_IDENTITY_SIGNAL':insufficient.length?'REPAIR':e.technical_check==='REVALIDATE_CHECK'?'REVALIDATE_B_SUBCHECK':ghAssessment&&pending.length===0&&rubric.B.oracle_status==='VERIFIED'?'SUBMIT_NATIVE_ADJUDICATION':'COMPLETE_CRITERIA'};
 });
 return {authority:'DOSSIER_ASSEMBLY_ONLY_NO_PASS_NO_REUSE',repository:'c2melendez/academia-paa-phuma',inventory:records.length,partial_B:records.filter(r=>r.criteria.B.status==='PARTIAL').length,verified_B:records.filter(r=>r.criteria.B.oracle_status==='VERIFIED').length,identity_signals:records.filter(r=>r.criteria.G.status==='SIGNAL_REVIEW').length,records,new_pass:0,activation_authorized:false,limitations:'Current native numeric receipt checks only; full B and A-H require independent semantic adjudication; no approved macro bank target inferred.'};
}

// Native v7.11 migration preserves compatible evidence but reopens only F/G.
// It is an adapter for existing dossiers, never a promotion path.
export function migrateCriteria711(dossier){
 need(dossier?.authority==='DOSSIER_ASSEMBLY_ONLY_NO_PASS_NO_REUSE'&&Array.isArray(dossier.records)&&dossier.inventory===dossier.records.length,'invalid native dossier');
 const ids=new Set();
 const records=dossier.records.map(record=>{
  need(typeof record.id==='string'&&!ids.has(record.id)&&hex(record.content_hash)&&record.semantic_status==='REVIEW'&&record.criteria&&Array.isArray(record.pending),'invalid dossier record');
  ids.add(record.id);
  const criteria=Object.fromEntries(Object.entries(record.criteria).map(([criterion,value])=>[criterion,{...value,evidence:[...value.evidence]}]));
  for(const criterion of ['F','G']){
   const prior=criteria[criterion];
   need(prior&&typeof prior.status==='string'&&Array.isArray(prior.evidence),'invalid F/G criterion');
   criteria[criterion]={...prior,status:'REVIEW_7_11',score:null,evidence:[...prior.evidence],migration:{from:'7.10-or-earlier',to:'7.11',reason:'adaptive F/G adjudication requires individual review'}};
  }
  need(record.pending.every(criterion=>Object.hasOwn(record.criteria,criterion)),'invalid migration pending criterion');
  const pending=[...new Set([...record.pending,'F','G'])].sort();
  need(!record.pending.includes('PASS_SEMANTIC'),'invalid migration promotion state');
  return {...record,criteria,pending,semantic_status:'REVIEW',decision:'REVIEW_7_11_FG',criteria_revision:'7.11'};
 });
 return {authority:'DOSSIER_MIGRATION_7_11_NO_PASS_NO_REUSE',repository:dossier.repository,inventory:records.length,records,new_pass:0,activation_authorized:false,limitations:'F/G require v7.11 individual adjudication. A–E/H evidence is preserved only for review and no record is promoted by migration.'};
}
