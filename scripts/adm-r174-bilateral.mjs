import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {BANK} from '../data/questionBank.js';
import {proportionsR169Candidates} from '../data/proportionsR169Candidates.js';
import {candidateBank} from './phuma-pair-preventive-screen.mjs';
import {projectR116} from '../data/disciplinaryR116Successors.js';
import {activateReviewedR128,readActivation} from '../qa/certification/r128-admission.mjs';
import {assertBilateralInventory} from './adm-bilateral-inventory.mjs';
import {fingerprintVisible} from './adm-r140-bilateral-g.mjs';
const play=JSON.parse(readFileSync(process.argv[2],'utf8'));
assert.equal(play.authority,'FINGERPRINTS_ONLY_NO_PASS');assert.equal(play.checkout,'0c8aa742860b060e550924c635e539f08c08487f');
assert.equal(play.candidates.length,13);assert.equal(play.counts.math,450);assert.equal(play.counts.sessions,864);
const live=[...BANK,...activateReviewedR128(readActivation()).map(r=>r.live)];assertBilateralInventory(live,150);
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
const records=play.candidates.map(q=>{
 const local=compare(q.fields,play.rows.filter(x=>x.scope==='MAT-ARIT-01'&&x.id!==q.id)),bilateral=compare(q.fields,refs);
 const clean=[local,bilateral].every(x=>!x.exact.length&&!x.compound.length);
 return {...q,fields:undefined,local,bilateral,G:{status:clean?'REVIEW_DISTRIBUTION_SUPPORTED':'REVIEW_IDENTITY_SIGNAL',score:null,reason:'No transferencia de PASS. Contraste exacto/compuesto y distribución ejecutados; revisar señales y pertinencia individual.'}};
});
const transfers=play.rows.filter(x=>x.kind==='TRANSFER').map(q=>({id:q.id,scope:q.scope,hash:q.hash,local:compare(q.fields,play.rows.filter(r=>r.scope===q.scope&&r.id!==q.id),true),bilateral:compare(q.fields,refs,true),authority:'TRANSFER_SCREEN_NO_RDG_READY'}));
const out={authority:'INDIVIDUAL_G_AND_TRANSFER_SUBCHECKS_NO_PASS',play_checkout:play.checkout,sim_checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),counts:play.counts,records,transfers,new_pass:0};
writeFileSync(process.argv[3],JSON.stringify(out,null,2)+'\n');
for(const r of records)console.log('ADM_R174_ID '+JSON.stringify(r));
for(const r of transfers)console.log('ADM_R174_TRANSFER '+JSON.stringify(r));
console.log('ADM_R174 '+JSON.stringify({candidates:records.length,clean:records.filter(r=>r.G.status==='REVIEW_DISTRIBUTION_SUPPORTED').length,transfer_ids:transfers.length,transfer_holds:transfers.filter(r=>[r.local,r.bilateral].some(x=>x.exact.length||x.compound.length||x.near.length)).length,counts:play.counts,new_pass:0}));
