import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {BANK} from '../data/questionBank.js';
import {proportionsR169Candidates} from '../data/proportionsR169Candidates.js';
import {candidateBank} from './phuma-pair-preventive-screen.mjs';
import {projectR116} from '../data/disciplinaryR116Successors.js';
import {activateReviewedR128,readActivation} from '../qa/certification/r128-admission.mjs';
import {prepareProportions} from '../qa/certification/proportions-r183-admission.mjs';
import {assertBilateralInventory} from './adm-bilateral-inventory.mjs';
import {fingerprintVisible} from './adm-r140-bilateral-g.mjs';
const play=JSON.parse(readFileSync(process.argv[2],'utf8'));
assert.equal(play.authority,'FINGERPRINTS_ONLY_NO_PASS');assert.equal(play.checkout,'02aec82a70136ccc3db6f4ac1bec380759158ba9');
assert.equal(play.candidates.length,13);assert.equal(play.counts.cell_candidates,450);assert.equal(play.counts.math,450);assert.equal(play.counts.sessions,864);
const proportions=prepareProportions();assert.equal(proportions.records.length,150);assert.ok(proportions.records.every(r=>r.pending.length===0&&r.oracle_status==='VERIFIED'));
const live=[...BANK,...activateReviewedR128(readActivation()).map(r=>r.live),...proportions.records.map(r=>r.live)];assertBilateralInventory(live,300);
const refs=[...live,...candidateBank(),...projectR116(BANK).filter(q=>q.editorialRevision==='ADM-R116'),...proportionsR169Candidates].map(q=>({id:q.id,fields:[q.prompt,q.passage,[q.passage,q.prompt].filter(Boolean).join(' ')].filter(s=>typeof s==='string'&&s.trim()).map(fingerprintVisible)}));
function compare(a,rows,lexical=false){
 const exact=[],compound=[],structural=[],near=[];
 for(const r of rows){
  let hit=false,expr=false,shape=false,score=0;
  for(const x of a)for(const y of r.fields){
   hit ||= x.task_sha256===y.task_sha256;
   expr ||= x.expression_signals.some(v=>v.kind==='COMPOUND_EXPRESSION'&&y.expression_signals.some(w=>v.exact===w.exact));
   shape ||= x.structure_sha256===y.structure_sha256;
   if(lexical&&x.grams.length>=5&&y.grams.length>=5){const b=new Set(y.grams),i=x.grams.filter(g=>b.has(g)).length;score=Math.max(score,i/(x.grams.length+b.size-i));}
  }
  if(hit)exact.push(r.id);if(expr)compound.push(r.id);if(shape)structural.push(r.id);if(score>=.45)near.push({id:r.id,score:Math.round(score*10000)/10000});
 }
 return {exact,compound,structural,near};
}
// Raw matches are kept as evidence. A common result does not identify the task.
function reconcileRaw(q,rows){
 const hits=[];
 for(const r of rows)for(const x of q.raw)for(const y of r.raw??[]){
  if(x.fingerprint.task_sha256!==y.fingerprint.task_sha256)continue;
  hits.push({peer_id:r.id,field_sha256:x.fingerprint.task_sha256,disposition:x.disposition==='CONTEXT_BOUND_NUMERIC_RESULT'&&y.disposition==='CONTEXT_BOUND_NUMERIC_RESULT'?'SAME_RESULT_REQUIRES_CONTEXT':'UNRESOLVED_RAW_MATCH'});
 }
 return hits;
}
const records=play.candidates.map(q=>{
 const local=compare(q.fields,play.rows.filter(x=>x.scope==='MAT-ARIT-01'&&x.id!==q.id)),bilateral=compare(q.fields,refs);
 const peers=play.rows.filter(r=>r.scope==='MAT-ARIT-01'&&r.id!==q.id);
 const contextualLocal=compare(q.decision_fields,peers.map(r=>({...r,fields:r.decision_fields}))),contextualBilateral=compare(q.decision_fields,refs);
 const rawMatches=reconcileRaw(q,peers);
 const unresolved=rawMatches.filter(x=>x.disposition!=='SAME_RESULT_REQUIRES_CONTEXT');
 const clean=[contextualLocal,contextualBilateral].every(x=>!x.exact.length&&!x.compound.length)&&!unresolved.length&&!local.compound.length&&!bilateral.exact.length&&!bilateral.compound.length;
 return {...q,fields:undefined,raw:undefined,decision_fields:undefined,local,bilateral,contextualLocal,contextualBilateral,rawMatches,unresolved,G:{status:clean?'REVIEW_DISTRIBUTION_SUPPORTED':'REVIEW_IDENTITY_SIGNAL',score:null,reason:'7.10: conservar señal original y distinguir resultado numérico contextual de tarea independiente; no concede PASS ni puntúa G por coincidencia de hash.'}};
});
const transfers=play.rows.filter(x=>x.kind==='TRANSFER').map(q=>({id:q.id,scope:q.scope,hash:q.hash,local:compare(q.fields,play.rows.filter(r=>r.scope===q.scope&&r.id!==q.id),true),bilateral:compare(q.fields,refs,true),authority:'TRANSFER_SCREEN_NO_RDG_READY'}));
const cellCandidates=play.rows.filter(r=>r.kind==='GAME_CANDIDATE');assert.equal(cellCandidates.length,450);
const cellRecords=cellCandidates.map(q=>{const local=compare(q.decision_fields,cellCandidates.filter(r=>r.id!==q.id).map(r=>({...r,fields:r.decision_fields}))),reserved=compare(q.decision_fields,play.rows.filter(r=>r.scope===q.scope&&['TRANSFER','GUIDED'].includes(r.kind)).map(r=>({...r,fields:r.decision_fields})),true),bilateral=compare(q.decision_fields,refs,true);return {id:q.id,hash:q.hash,local_exact_count:local.exact.length,local_compound_count:local.compound.length,reserved,bilateral,semantic_status:'REVIEW'};});
const out={authority:'INDIVIDUAL_G_AND_TRANSFER_SUBCHECKS_NO_PASS',play_checkout:play.checkout,sim_checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),counts:play.counts,sim_live:live.length,records,transfers,cellRecords,new_pass:0};
writeFileSync(process.argv[3],JSON.stringify(out,null,2)+'\n');
for(const r of records)console.log('ADM_R187_ID '+JSON.stringify(r));
for(const r of transfers)console.log('ADM_R187_TRANSFER '+JSON.stringify(r));
for(const r of cellRecords)console.log('ADM_R187_CELL_ID '+JSON.stringify(r));
console.log('ADM_R187 '+JSON.stringify({candidates:records.length,clean:records.filter(r=>r.G.status==='REVIEW_DISTRIBUTION_SUPPORTED').length,transfer_ids:transfers.length,transfer_holds:transfers.filter(r=>[r.local,r.bilateral].some(x=>x.exact.length||x.compound.length||x.near.length)).length,sim_live:live.length,cell_candidates:cellRecords.length,cell_reserved_signals:cellRecords.filter(r=>r.reserved.exact.length||r.reserved.compound.length||r.reserved.near.length).length,cell_bilateral_signals:cellRecords.filter(r=>r.bilateral.exact.length||r.bilateral.compound.length||r.bilateral.near.length).length,counts:play.counts,new_pass:0}));
