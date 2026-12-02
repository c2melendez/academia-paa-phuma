import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {BANK} from '../data/questionBank.js';
import {percentagesR207Candidates} from '../data/percentagesR207Candidates.js';
import {fractionsR208Candidates} from '../data/fractionsR208Candidates.js';
import {candidateBank} from './phuma-pair-preventive-screen.mjs';
import {projectR116} from '../data/disciplinaryR116Successors.js';
import {activateReviewedR128,readActivation} from '../qa/certification/r128-admission.mjs';
import {prepareProportions} from '../qa/certification/proportions-r183-admission.mjs';
import {fingerprintVisible} from './adm-r140-bilateral-g.mjs';
const play=JSON.parse(readFileSync(process.argv[2],'utf8'));
assert.equal(play.authority,'FINGERPRINTS_ONLY_NO_PASS');assert.equal(play.checkout,'11979cbdf433e93feb1b1271dde715e77f574854');
assert.equal(play.math.length,900);assert.equal(play.cell.length,450);
const hash=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
const row=q=>({id:q.id,scope:q.subtopic,hash:hash(q),fields:[...new Set([q.prompt,q.passage,[q.passage,q.prompt].filter(Boolean).join(' ')].filter(s=>typeof s==='string'&&s.trim()))].map(fingerprintVisible)});
const live=[...BANK,...activateReviewedR128(readActivation()).map(r=>r.live),...prepareProportions().records.map(r=>r.live)];
assert.equal(live.length,1289);assert.equal(new Set(live.map(q=>q.id)).size,live.length);
const cohort=[...percentagesR207Candidates,...fractionsR208Candidates];
assert.equal(cohort.length,300);assert.equal(new Set(cohort.map(q=>q.id)).size,300);
const refs=[...live,...candidateBank(),...projectR116(BANK).filter(q=>q.editorialRevision==='ADM-R116'),...cohort].map(row);
function signals(q,peers){
 const exact=[],compound=[],structural=[],near=[];
 for(const peer of peers){
  let e=false,c=false,s=false,j=0;
  for(const x of q.fields)for(const y of peer.fields){
   e ||= x.task_sha256===y.task_sha256;
   c ||= x.expression_signals.some(v=>v.kind==='COMPOUND_EXPRESSION'&&y.expression_signals.some(w=>w.kind==='COMPOUND_EXPRESSION'&&v.exact===w.exact));
   s ||= x.structure_sha256===y.structure_sha256;
   if(x.grams.length>=5&&y.grams.length>=5){const b=new Set(y.grams),n=x.grams.filter(g=>b.has(g)).length;j=Math.max(j,n/(x.grams.length+b.size-n));}
  }
  if(e)exact.push(peer.id);if(c)compound.push(peer.id);if(s)structural.push(peer.id);if(j>=.45)near.push({id:peer.id,score:Math.round(j*1e4)/1e4});
 }
 return {exact,compound,structural,near};
}
const sim=cohort.map(q=>{const r=row(q);return {id:r.id,hash:r.hash,scope:r.scope,local:signals(r,refs.filter(x=>x.id!==r.id)),bilateral:signals(r,play.math.filter(x=>x.scope===r.scope)),semantic_status:'REVIEW'};});
const cell=play.cell.filter(r=>r.kind==='REPAIRED_CANDIDATE').map(r=>({id:r.id,hash:r.hash,local:signals(r,play.cell.filter(x=>x.id!==r.id)),reserved:signals(r,play.reserved),bilateral:signals(r,refs),semantic_status:'REVIEW'}));
assert.equal(cell.length,75);
const hasSignal=r=>[r.local,r.reserved,r.bilateral].filter(Boolean).some(x=>x.exact.length||x.compound.length||x.near.length);
const report={authority:'CURRENT_SCOPED_IDENTITY_SCREEN_NO_PASS',play_checkout:play.checkout,sim_checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),sim_live:live.length,sim,cell,new_pass:0,limitations:'Full visible prompts only; signals require individual interpretation, especially shared subdecisions and variants. No proof of semantic originality or activation.'};
writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n');
console.log('ADM_R214_CURRENT_SCREEN '+JSON.stringify({play_checkout:report.play_checkout,sim_checkout:report.sim_checkout,sim:sim.length,sim_signals:sim.filter(hasSignal).length,cell:cell.length,cell_signals:cell.filter(hasSignal).length,new_pass:0}));
