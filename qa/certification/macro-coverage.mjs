import {digest} from './incremental-index.mjs';
import {createHash} from "node:crypto";
const hash=value=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
const require=(ok,msg)=>{if(!ok)throw Error(msg);};
/** Projection of the current bank, not a certification ledger or approved target.
 * Keep overlapping diagnostic signals separate and use unique IDs per stratum.
 */
export function macroCoverage(entries,capacity){
 require(Array.isArray(entries)&&Array.isArray(capacity),'Invalid macro inputs');
 const ids=new Set(),groups=new Map();
 for(const e of entries){
  require(typeof e.id==='string'&&e.id&&!ids.has(e.id),'Duplicate or invalid macro ID');ids.add(e.id);
  require(e.semantic_status==='REVIEW'&&Array.isArray(e.reasons),'Unsupported semantic authority; review new ledger schema');
  const scope={area:e.area??null,topic:e.topic??null,subtopic:e.subtopic??null,level:e.level??null};
  const key=JSON.stringify(scope);
  if(!groups.has(key))groups.set(key,{...scope,inventory:0,review:0,semantic_pass:0,collision_ids:0,structural_ids:0,cosmetic_ids:0,numeric_reuse:0});
  const row=groups.get(key);row.inventory++;row.review++;
  if(e.reasons.includes('STIMULUS_COLLISION'))row.collision_ids++;
  if(e.reasons.includes('STRUCTURAL_REVIEW'))row.structural_ids++;
  if(e.reasons.includes('COSMETIC_REFRAME'))row.cosmetic_ids++;
  if(e.technical_check==='REUSE_VERIFIED_CHECK')row.numeric_reuse++;
 }
 const levels=new Set();
 for(const c of capacity){
  require(typeof c.level==='string'&&!levels.has(c.level)&&Number.isSafeInteger(c.forms)&&c.forms>=0&&c.distinctQuestions===120*c.forms,'Invalid capacity observation');levels.add(c.level);
 }
 return {authority:'OBSERVATION_ONLY_NO_PASS_NO_REUSE',approved_bank_target:null,inventory:ids.size,semantic_pass:0,review:ids.size,global_completion:null,remaining_to_target:null,official_form:{questions:120,minutes:170},candidate_capacity:capacity.map(c=>({...c})),strata:[...groups.values()].sort((a,b)=>JSON.stringify([a.area,a.topic,a.subtopic,a.level]).localeCompare(JSON.stringify([b.area,b.topic,b.subtopic,b.level]))),unmapped_ids:entries.filter(e=>[e.area,e.topic,e.subtopic,e.level].some(v=>typeof v!=='string'||!v.trim())).length};
}
// STEM-08: local productivity view over observed windows. PASS netos,
// integrados y publicados remain separate; candidates and green CI never add.
export function productivityReview({windows=[],current=null}={}){
 if(current===null&&Array.isArray(windows)&&!windows.length)return {
  authority:'PRODUCTIVITY_OBSERVATION_ONLY_NO_PASS',status:'MEASURE',windows_observed:0,
  net_semantic_pass:null,integrated:null,published:null,eligible_to_published:null,
  consecutive_windows_without_advance:null,intervention_required:null,new_pass:0};
 require(Array.isArray(windows),'Invalid productivity windows');
 const row=(value,label)=>{
  require(value&&typeof value==='object'&&!Array.isArray(value),'Invalid productivity '+label);
  for(const k of ['integrated','published'])require(Number.isSafeInteger(value[k])&&value[k]>=0,'Invalid productivity '+k);
  for(const k of ['candidates','ci_green'])if(value[k]!==undefined&&value[k]!==null)require(Number.isSafeInteger(value[k])&&value[k]>=0,'Invalid productivity '+k);
  const {eligible,eligible_published,eligible_admitted,revoked=0}=value;
  require(Number.isSafeInteger(revoked)&&revoked>=0,'Invalid productivity revocations');
  // pace.py records additions minus revocations. A loss needs matching withdrawals.
  const net=value.net_semantic_pass;
  require(Number.isSafeInteger(net)&&net>=-revoked&&Number.isSafeInteger(net+revoked),
   'Invalid productivity net_semantic_pass');
  const measured=eligible!==undefined||eligible_published!==undefined;
  if(measured)require(Number.isSafeInteger(eligible)&&Number.isSafeInteger(eligible_published)&&
   eligible>=eligible_published&&eligible_published>=0&&eligible_published<=value.published,'Invalid productivity conversion');
  if(eligible_admitted!==undefined)require(measured&&Number.isSafeInteger(eligible_admitted)&&
   eligible_published<=eligible_admitted&&eligible_admitted<=eligible,'Invalid productivity admission conversion');
  const {active_seconds,window_id,comparison_scope}=value;
  // A missing duration must not bypass identity or cohort checks.
  // Preserve historical anonymous counts, never infer their rate.
  if(active_seconds!=null||window_id!==undefined||comparison_scope!==undefined){
   require((active_seconds==null||(Number.isFinite(active_seconds)&&active_seconds>0))&&
    typeof window_id==='string'&&window_id.trim()&&window_id===window_id.trim()&&typeof comparison_scope==='string'&&comparison_scope.trim()&&comparison_scope===comparison_scope.trim(),
    'Invalid productivity window identity or duration');
  }
  return {window_id,comparison_scope,rate:active_seconds==null?null:net*3600/active_seconds,
   eligible,eligible_admitted,eligible_published,revoked,eligible_to_published:measured&&eligible>0?eligible_published/eligible:null,
   net_semantic_pass:value.net_semantic_pass,integrated:value.integrated,published:value.published,
   candidates:value.candidates??null,ci_green:value.ci_green??null,checkout:typeof value.checkout==='string'&&/^[a-f0-9]{40}$/.test(value.checkout)?value.checkout:null};
 };
 const history=windows.map((w,i)=>row(w,'window '+i)),observed=row(current,'current');
 const sequence=[...history,observed];
 let trailing=0;
 for(let i=sequence.length-1;i>=0;i--){
  const w=sequence[i];if(w.net_semantic_pass>0)break;trailing++;
 }
 // A rate is comparable only inside a single reviewed cohort. Legacy
 // observations still contribute to the existing no-progress check.
 const identified=sequence.filter(w=>w.window_id!==undefined);
 const measured=identified.filter(w=>w.rate!==null);
 require(new Set(identified.map(w=>w.window_id)).size===identified.length&&
  new Set(identified.map(w=>w.comparison_scope)).size<=1&&measured.every(w=>Number.isFinite(w.rate)),
  'Invalid productivity duplicate or mixed windows');
 // Match pace.py: choose the last three gains BEFORE checking durations.
 // Never substitute an older timed observation for a missing active clock.
 const prior=history.filter(w=>w.net_semantic_pass>0).slice(-3);
 const median=prior.length===3&&prior.every(w=>w.rate!==null)
  ?prior.map(w=>w.rate).sort((a,b)=>a-b)[1]:null;
 const slow=median!==null&&observed.rate!==null?observed.rate<0.7*median:null;
 const status=observed.revoked>0||trailing>=2||slow?'INTERVENTION_REQUIRED':sequence.length<2?'MEASURE':'CONTINUE';
 return {authority:'PRODUCTIVITY_OBSERVATION_ONLY_NO_PASS',net_semantic_pass:observed.net_semantic_pass,
  ...(identified.length?{rate_action:slow===null?'MEASURE_AND_CONTINUE':slow?'DIAGNOSE':'CONTINUE',
   net_pass_per_active_hour:observed.rate,prior_positive_median:median,below_70_percent:slow}:{}),
  ...(observed.eligible_admitted!==undefined?{
   eligible_to_admitted:observed.eligible?observed.eligible_admitted/observed.eligible:null,
   admitted_to_published:observed.eligible_admitted?observed.eligible_published/observed.eligible_admitted:null}:{}),
  revoked:observed.revoked,eligible_to_published:observed.eligible_to_published,
  integrated:observed.integrated,published:observed.published,candidates:observed.candidates,
  ci_green:observed.ci_green,candidates_included_in_pass:false,ci_green_included_in_pass:false,
  windows_observed:sequence.length,consecutive_windows_without_advance:trailing,status,
  intervention_required:status==='INTERVENTION_REQUIRED',new_pass:0};
}

// Consume a reviewed pace.py result only while both the fixed cohort and
// accepted identities match. Re-reading it never creates another window.
export function cellPaceAction(cell,proof,pages,receipt,recent){
 const review={action:'MEASURE',scope:'NATURALES-01/SIM',published:null,eligible_to_published:null,
  authority:'OBSERVATION_ONLY_NO_DISPATCH',new_pass:0};
 if(!proof||hash(proof)!=='b7777c832860913903e9ac38a3e5da6dd85df5b1122b97454ac73e337e2f3acb'||
    cell?.authority!=='NATIVE_CELL_PARTIAL_BUILD_OBSERVATION_NO_PASS'||
    !Array.isArray(cell.records)||!Array.isArray(cell.held_ids))return review;
 const cohort=[...cell.records.map(r=>r.id),...cell.held_ids].sort();
 const accepted=cell.records.map(r=>[r.id,r.content_hash,r.reviewed_content_hash,r.criteria_revision]).sort();
 if(hash(cohort)!==proof.cohort_sha256||hash(accepted)!==proof.receipts.at(-1).accepted_sha256||
    cell.records.some(r=>r.semantic_status!=='PASS_SEMANTIC'||r.oracle_status!=='VERIFIED'||r.bank_role!=='simulacro'))return review;
 const d=proof.diagnosis;
 const partial={...review,action:d.decision,signals:d.signals,windows_observed:d.comparable_windows,
  historical_through:d.after_sha,net_semantic_pass:d.net,revoked:d.revoked,
  integrated:d.accepted_count,denominator:d.denominator,active_hours:null,wall_hours:d.wall_hours,
  next:'RECONCILE_PARTIAL_BUILD_WITH_PAGES',partial_build_held_ids:[...cell.held_ids].sort()};
 // The native Pages publisher adds the adjudicated successors AFTER M0.
 // Never enqueue the six again or count the join as six new semantic gains.
 if(!pages||digest(pages)!=='02b08609e63f7e0bc19a8a0fa01b8876d29fd2e2be8f5a6152141a573c1fd6b5'||
    !receipt||digest(receipt)!==pages.proof_sha256||pages.checkout!==d.after_sha)return partial;
 const published=receipt.rows.filter(r=>r.bank_role==='simulacro');
 const pairs=published.map(r=>[r.id,r.content_hash]).sort();
 if(digest(pairs)!==pages.published_sha256||hash(pairs.map(r=>r[0]))!==proof.cohort_sha256||
    !cell.records.every(r=>published.some(q=>q.id===r.id&&q.content_hash===r.content_hash&&
      q.reviewed_content_hash===r.reviewed_content_hash)))return partial;
 // Historical windows only. Keep the previous receipt as a separate fallback.
 const bound=recent&&hash(recent)==='a22c43f8d2cbac901220691c4d67e386c6358d2168896124ceea8b996af0e896'&&
  recent.last.published_sha256===pages.published_sha256&&recent.last.marker===recent.last.checkout;
 if(bound){
  const x=recent.partial;
  Object.assign(partial,{historical_through:x.after_sha,wall_hours:x.wall_hours,windows_observed:x.comparable_windows});
 }
 return {...review,action:'REVIEW_CURRENT_PAGES',next:'PRESERVE_HISTORICAL_PAGES_OBSERVATION',
  partial_build:partial,observed_checkout:pages.checkout,windows_observed:d.comparable_windows,
  integrated:published.length,published:published.length,eligible:published.length,eligible_to_published:1,
  denominator:d.denominator,net_semantic_pass:null,live_verified_now:false,active_hours:null,
  ...(bound?{observed_checkout:recent.last.checkout,net_semantic_pass:recent.diagnosis.net,
   windows_observed:recent.diagnosis.comparable_windows,wall_hours:recent.diagnosis.wall_hours,
   published_cohort_action:recent.diagnosis.decision,revoked:recent.diagnosis.revoked}:{})};

}

// STEM-15. A prior pace diagnosis is a baseline, never a second observation
// of the current checkout. Match the complete cohort before selecting work.
function paceDigest(value){return createHash('sha256').update(JSON.stringify(value)).digest('hex');}
export function selectSacWork(projection,binding,checkout,writers,scope,ids){
 const base={checkout,authority:'DIAGNOSTIC_ONLY_NO_PASS_NO_REUSE_NO_DISPATCH',
  new_pass:0,active_hours:null,savings_seconds:null,measurement:'MEASURE_AND_CONTINUE'};
 const hold={...base,action:'RECOVER_EVIDENCE',ids:[]};
 if(!projection||paceDigest(projection)!=='61d2a668977fc23d8e2c285797d61e782319188385f2a9672ce4091c1a78060a'||
    projection.binding!==binding||!/^[a-f0-9]{40}$/.test(checkout)||!Array.isArray(ids)||
    ids.some(id=>typeof id!=='string'||!id.trim())||new Set(ids).size!==ids.length||
    !ids.length||!scope||!writers||typeof writers!=='object'||Array.isArray(writers))return hold;
 const {advice,window}=projection;
 const observed={...base,source_run:projection.run,through:window.after_sha,signals:advice.signals,
  cohort:window.cohort_sha256,decision:window.decision,advice:advice.action,scope};
 // The native writer owns every level of the curricular lane.
 const resources=[scope,...ids.map(id=>'id:'+id)];
 if(scope==='MAT-ARIT-01')resources.push(JSON.stringify(['matematicas','Aritmética','Operaciones']));
 const occupied=resources.some(key=>Object.hasOwn(writers,key));
 if(occupied)return {...observed,action:'WAIT',recovery:'RECOVER_EXISTING',ids:[]};
 if(advice.action==='INVESTIGATE'&&window.decision==='DIAGNOSE'&&ids.length===window.denominator)
  return {...observed,action:'INVESTIGATE',ids};
 if(advice.action==='CONTINUE'&&window.decision==='COMPLETE_COHORT')
  return {...observed,action:'MEASURE_AND_CONTINUE',ids};
 return hold;
}

export function paceSelection(projection,entries,attempt,checkout){
 const rows=entries.filter(r=>r.area==='matematicas'&&r.topic==='Aritmética'&&r.subtopic==='Operaciones');
 const binding=paceDigest(rows.map(r=>[r.id,r.content_hash,r.semantic_status]).sort());
 return selectSacWork(projection,binding,checkout,attempt?.checkout===checkout?attempt.writers:null,
  'MAT-ARIT-01',rows.map(r=>r.id).sort());
}
