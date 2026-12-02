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

// Advisory routing only, deliberately outside the frozen numeric-check dependencies.
// Each active ID appears in one lane/action; signals may overlap but work does not.
export function productionDispatch(entries){
 const order=['REVIEW_COLLISION_OR_COSMETIC','REVALIDATE_NUMERIC_CHECK','EXECUTE_NUMERIC_CHECK','REVIEW_STRUCTURAL_SIGNAL','REVIEW_CHECK_SCOPE','ADJUDICATE_INDIVIDUAL','RESOLVE_UNMAPPED_SCOPE'];
 const checks=['NOT_APPLICABLE_TO_PILOT','REUSE_VERIFIED_CHECK','REVALIDATE_CHECK','EXECUTE_CHECK'];
 const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 require(Array.isArray(entries),'Invalid dispatch entries');
 const ids=new Set(),lanes=new Map();
 for(const e of entries){
  require(typeof e.id==='string'&&e.id.trim()&&!ids.has(e.id)&&hex(e.content_hash)&&e.semantic_status==='REVIEW'&&Array.isArray(e.reasons)&&checks.includes(e.technical_check),'Invalid dispatch ID/hash/authority');
  ids.add(e.id);
  const mapped=[e.area,e.topic,e.subtopic,e.level].every(v=>typeof v==='string'&&v.trim());
  const scope=mapped?{area:e.area,topic:e.topic,subtopic:e.subtopic}:{area:null,topic:null,subtopic:null};
  const key=JSON.stringify(scope);
  if(!lanes.has(key))lanes.set(key,{scope,groups:new Map(order.map(a=>[a,[]]))});
  let action;
  if(!mapped)action='RESOLVE_UNMAPPED_SCOPE';
  else if(e.reasons.includes('STIMULUS_COLLISION')||e.reasons.includes('COSMETIC_REFRAME'))action='REVIEW_COLLISION_OR_COSMETIC';
  else if(e.technical_check==='REVALIDATE_CHECK')action='REVALIDATE_NUMERIC_CHECK';
  else if(e.technical_check==='EXECUTE_CHECK')action='EXECUTE_NUMERIC_CHECK';
  else if(e.reasons.includes('STRUCTURAL_REVIEW'))action='REVIEW_STRUCTURAL_SIGNAL';
  else if(e.reasons.includes('CHECK_STALE'))action='REVIEW_CHECK_SCOPE';
  else action='ADJUDICATE_INDIVIDUAL';
  lanes.get(key).groups.get(action).push({id:e.id,content_hash:e.content_hash,level:e.level??null});
 }
 const compare=(a,b)=>a<b?-1:a>b?1:0;
 const result=[...lanes.values()].map(l=>({scope:l.scope,groups:order.filter(a=>l.groups.get(a).length).map(action=>{
  const items=l.groups.get(action).sort((a,b)=>compare(a.id,b.id));return {action,count:items.length,items};
 })})).sort((a,b)=>compare(JSON.stringify(a.scope),JSON.stringify(b.scope)));
 // Next action per area, not a global priority that can starve other areas.
 const byArea=new Map();
 for(const l of result){
  const group=l.groups[0],key=l.scope.area;
  const next={scope:l.scope,action:group.action,count:group.count};
  if(!byArea.has(key)||order.indexOf(group.action)<order.indexOf(byArea.get(key).action))byArea.set(key,next);
 }
 return {authority:'DISPATCH_ONLY_NO_PASS_NO_REUSE',inventory:ids.size,lanes:result,first_wave:[...byArea.values()],new_pass:0,semanticPromotionAuthorized:false,
  limitations:'Active legacy inventory only; independent candidate banks and full semantic originality require separate evidence. Routing is not acceptance or a stopping quota.'};
}
