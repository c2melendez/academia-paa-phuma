import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {BANK} from '../data/questionBank.js';
import {operationsR3Candidates} from '../data/operationsR3Candidates.js';
import {canonicalPrompt,stimulusKey,structuralSignal} from '../src/certification/identity.js';
const sha=s=>createHash('sha256').update(s).digest('hex');
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const text=s=>typeof s==='string'&&s.trim().length>0;
const levelKey=s=>s==='principiante'?'basico':s;
const scopeKey=q=>JSON.stringify([q.area,q.topic,q.subtopic]);
const familyKey=q=>text(q.familyId)?q.familyId:text(q.family)?q.family:null;
const fullPrompt=q=>[q.passage,q.prompt].filter(text).join(' ');
export function expressionSignals(s){
 const expressions=[...new Set((canonicalPrompt(s).match(/[0-9√□()+\-×÷*\/^\[\]\s]+/g)??[]).map(x=>x.trim().replace(/\s+/g,'').replace(/\[/g,'(').replace(/\]/g,')').replace(/\*/g,'×').replace(/\//g,'÷')).filter(x=>/\d.*\d/.test(x)&&/[+\-×÷^]/.test(x)))];
 return expressions.map(x=>({exact:sha(x),structure:sha(x.replace(/\d+/g,'#')),kind:/^[-+]?\d+$/.test(x)?'SIGNED_ATOM':/^[-+]?\d+÷\d+$/.test(x)?'FRACTION_OR_SIMPLE_DIVISION':'COMPOUND_EXPRESSION'}));
}
export function taskHashes(prompt){
 const task=canonicalPrompt(prompt);
 if(!task)throw Error('empty visible task');
 return {task_sha256:sha(task),structure_sha256:sha(task.replace(/\d+(?:[.,]\d+)?/g,'#'))};
}
function identityRecord(q){
 const visualPresent=q.visual!==undefined&&q.visual!==null;
 return {id:q.id,state:q.candidateOnly?'CANDIDATE':'ACTIVE',scope:scopeKey(q),level:q.level,level_key:levelKey(q.level),
  family:familyKey(q),prompt_sha256:sha(canonicalPrompt(fullPrompt(q))),visual_present:visualPresent,
  visual_sha256:sha(JSON.stringify(q.visual??null)),stimulus_sha256:sha(stimulusKey(q)),
  structural_sha256:sha(String(structuralSignal({...q,familyId:familyKey(q)})??'')),expression_signals:expressionSignals(q.prompt)};
}
const pairMapAdd=(map,p,s,decision)=>{
 const key=p.id+'|'+s.id;
 if(!map.has(key))map.set(key,{play_id:p.id,sim_id:s.id,decisions:[],decision,semantic_status:'REVIEW'});
 const row=map.get(key);if(Number.isInteger(p.decision)&&!row.decisions.includes(p.decision))row.decisions.push(p.decision);
};
const pairRows=map=>[...map.values()].map(x=>({...x,decisions:x.decisions.sort((a,b)=>a-b)}));
export function compare(play,sim){
 if(play.schema!==1||play.scope!=='MAT-ARIT-01'||play.authority!=='SCREEN_ONLY_NO_PASS'||!/^[a-f0-9]{40}$/.test(play.checkout)||!Array.isArray(play.records))throw Error('invalid play index');
 const ids=new Set(),decisions=new Set();
 for(const x of play.records){
  if(!x.id||!Number.isInteger(x.decision)||x.decision<0||!hex(x.task_sha256)||!hex(x.structure_sha256))throw Error('invalid visible record');
  const key=x.id+'|'+x.decision;if(decisions.has(key))throw Error('duplicate decision');decisions.add(key);ids.add(x.id);
 }
 if(ids.size!==450)throw Error('incomplete play scope');
 const exact=[],structural=[],expressionExact=[],expressionStructural=[],signalDetails=[];
 const stimulusExact=new Map(),visualMatches=new Map(),promptMatches=new Map(),gCandidates=new Map();
 const current=play.bank_revision==='ACTIVE_MANIFEST_R64';
 if(current){
  const repaired=play.records.filter(r=>r.r64_transfer===true);
  if(repaired.length!==51||new Set(repaired.map(r=>r.id)).size!==51||play.records.some(r=>!hex(r.content_sha256)||!Array.isArray(r.expression_signals)||r.expression_signals.some(e=>!hex(e.exact)||!hex(e.structure))))throw Error('invalid active revision evidence');
  const hashes=new Map();for(const r of play.records){if(hashes.has(r.id)&&hashes.get(r.id)!==r.content_sha256)throw Error('inconsistent active hash');hashes.set(r.id,r.content_sha256);}
 }
 const identity_index_complete=play.identity_revision==='d85040f0457a6411b3e1e9e44b42ed78d11ad4b6'&&play.records.every(r=>
  text(r.scope)&&text(r.level_key)&&(r.family===null||text(r.family))&&typeof r.visual_present==='boolean'&&
  hex(r.visual_sha256)&&hex(r.stimulus_sha256)&&hex(r.structural_sha256)&&hex(r.prompt_sha256));
 if(play.identity_revision&&!identity_index_complete)throw Error('incomplete Play stimulus/visual identity index');
 for(const q of sim){
  const h=taskHashes(q.prompt),expressions=expressionSignals(q.prompt),s=identityRecord(q);
  for(const x of play.records){
   const ref={play_id:x.id,decision:x.decision,sim_id:q.id,sim_state:q.candidateOnly?'CANDIDATE':'ACTIVE'};
   if(x.task_sha256===h.task_sha256)exact.push(ref);
   else if(x.structure_sha256===h.structure_sha256)structural.push(ref);
   if(current){
    const same=expressions.filter(a=>x.expression_signals.some(b=>a.exact===b.exact));
    const similar=expressions.filter(a=>x.expression_signals.some(b=>a.structure===b.structure));
    const matches=same.length?same:similar;
    if(matches.length){
     (same.length?expressionExact:expressionStructural).push(ref);
     signalDetails.push({...ref,match:same.length?'EXACT':'STRUCTURAL',kinds:[...new Set(matches.map(m=>m.kind))],r64_transfer:x.r64_transfer===true,play_content_sha256:x.content_sha256,disposition:matches.some(m=>m.kind==='COMPOUND_EXPRESSION')?'REVIEW_COMPOUND':'REVIEW_OPERAND_CONTEXT'});
    }
   }
   if(identity_index_complete){
    if(x.stimulus_sha256===s.stimulus_sha256)pairMapAdd(stimulusExact,x,s,'BLOCK_MATERIAL_DUPLICATE');
    if(x.prompt_sha256===s.prompt_sha256)pairMapAdd(promptMatches,x,s,'REVIEW_SHARED_PROMPT');
    if(x.visual_present&&s.visual_present&&x.visual_sha256===s.visual_sha256)pairMapAdd(visualMatches,x,s,'REVIEW_SHARED_VISUAL');
    if(x.scope===s.scope&&x.level_key===s.level_key&&x.family&&x.family===s.family&&
       x.structural_sha256===s.structural_sha256&&x.stimulus_sha256!==s.stimulus_sha256)
      pairMapAdd(gCandidates,x,s,'ALLOW_PARAMETRIC_CONSOLIDATION_G');
   }
  }
 }
 return {authority:'SCREEN_ONLY_NO_PASS',play_checkout:play.checkout,play_items:ids.size,play_decisions:decisions.size,sim_items:sim.length,
  exact,structural,expressionExact,expressionStructural,signalDetails,
  identity_revision:play.identity_revision??null,identity_index_complete,
  material_duplicate_pairs:pairRows(stimulusExact),shared_prompt_pairs:pairRows(promptMatches),shared_visual_pairs:pairRows(visualMatches),
  g_candidates:pairRows(gCandidates),bank_revision:play.bank_revision??'LEGACY',r64_transfers:current?51:null,
  semantic_pass:0,new_pass:0,reuse_authorized:false,publication_authorized:false,
  limitations:'Fingerprint comparison only. Exact stimulus collisions are material-duplicate blocks; shared prompt/visual and structural signals require individual review. G candidates require equal scope, normalized level, declared family and structural fingerprint; no PASS or content adjudication is granted.'};
}
export function simulatorScope(){
 const rows=[...BANK,...operationsR3Candidates].filter(q=>q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Operaciones');
 if(!rows.length||new Set(rows.map(q=>q.id)).size!==rows.length||rows.filter(q=>q.candidateOnly).length!==operationsR3Candidates.length)throw Error('invalid simulator scope');
 return rows;
}
if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href){
 const file=process.argv[2];if(!file)throw Error('Usage: node scripts/phuma-pair-r53-compare.mjs <play-index.json>');
 const result=compare(JSON.parse(readFileSync(file,'utf8')),simulatorScope());
 console.log(JSON.stringify({...result,sim_checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()},null,2));
}