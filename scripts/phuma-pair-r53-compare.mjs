import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {BANK} from '../data/questionBank.js';
import {operationsR3Candidates} from '../data/operationsR3Candidates.js';
import {canonicalPrompt} from '../src/certification/identity.js';
const sha=s=>createHash('sha256').update(s).digest('hex');
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
export function expressionSignals(s){
 const expressions=[...new Set((canonicalPrompt(s).match(/[0-9√□()+\-×÷*/^\[\]\s]+/g)??[]).map(x=>x.trim().replace(/\s+/g,'').replace(/\[/g,'(').replace(/\]/g,')').replace(/\*/g,'×').replace(/\//g,'÷')).filter(x=>/\d.*\d/.test(x)&&/[+\-×÷^]/.test(x)))];
 return expressions.map(x=>({exact:sha(x),structure:sha(x.replace(/\d+/g,'#')),kind:/^[-+]?\d+$/.test(x)?'SIGNED_ATOM':/^[-+]?\d+÷\d+$/.test(x)?'FRACTION_OR_SIMPLE_DIVISION':'COMPOUND_EXPRESSION'}));
}
export function taskHashes(prompt){
 const task=canonicalPrompt(prompt);
 if(!task)throw Error('empty visible task');
 return {task_sha256:sha(task),structure_sha256:sha(task.replace(/\d+(?:[.,]\d+)?/g,'#'))};
}
export function compare(play,sim){
 if(play.schema!==1||play.scope!=='MAT-ARIT-01'||play.authority!=='SCREEN_ONLY_NO_PASS'||!/^[a-f0-9]{40}$/.test(play.checkout)||!Array.isArray(play.records))throw Error('invalid play index');
 const ids=new Set(),decisions=new Set();
 for(const x of play.records){
  if(!x.id||!Number.isInteger(x.decision)||x.decision<0||!hex(x.task_sha256)||!hex(x.structure_sha256))throw Error('invalid visible record');
  const key=x.id+'|'+x.decision;if(decisions.has(key))throw Error('duplicate decision');decisions.add(key);ids.add(x.id);
 }
 if(ids.size!==450)throw Error('incomplete play scope');
 const exact=[],structural=[],expressionExact=[],expressionStructural=[],signalDetails=[];
 const current=play.bank_revision==='ACTIVE_MANIFEST_R64';
 if(current){
  const repaired=play.records.filter(r=>r.r64_transfer===true);
  if(repaired.length!==51||new Set(repaired.map(r=>r.id)).size!==51||play.records.some(r=>!hex(r.content_sha256)||!Array.isArray(r.expression_signals)||r.expression_signals.some(e=>!hex(e.exact)||!hex(e.structure))))throw Error('invalid active revision evidence');
  const hashes=new Map();for(const r of play.records){if(hashes.has(r.id)&&hashes.get(r.id)!==r.content_sha256)throw Error('inconsistent active hash');hashes.set(r.id,r.content_sha256);}
 }
 for(const q of sim){
  const h=taskHashes(q.prompt),expressions=expressionSignals(q.prompt);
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
  }
 }
 return {authority:'SCREEN_ONLY_NO_PASS',play_checkout:play.checkout,play_items:ids.size,play_decisions:decisions.size,sim_items:sim.length,exact,structural,expressionExact,expressionStructural,signalDetails,bank_revision:play.bank_revision??'LEGACY',r64_transfers:current?51:null,semantic_pass:0,limitations:'Normalized text, numeric skeleton and maximal symbolic expression signals only; no proof of semantic originality. Review paraphrases and cross-format equivalent decisions separately.'};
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
