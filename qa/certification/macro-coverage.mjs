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
