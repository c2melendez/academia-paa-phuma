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
import {assertBilateralInventory} from './adm-bilateral-inventory.mjs';
import {fingerprintVisible} from './adm-r140-bilateral-g.mjs';
import {resolveSimSignal,resolveCellSignal,reviewedFractionPairDecisions} from '../qa/certification/adm-r216-adaptive-g.mjs';
const play=JSON.parse(readFileSync(process.argv[2],'utf8'));
assert.equal(play.authority,'FINGERPRINTS_ONLY_NO_PASS');assert.equal(play.checkout,'baf7517635342ff52e0755b827ef598d6286a2c7');
assert.equal(play.math.length,900);assert.equal(play.cell.length,450);
const hash=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
const row=q=>({id:q.id,scope:q.subtopic,hash:hash(q),fields:[...new Set([q.prompt,q.passage,[q.passage,q.prompt].filter(Boolean).join(' ')].filter(s=>typeof s==='string'&&s.trim()))].map(fingerprintVisible)});
const live=[...BANK,...activateReviewedR128(readActivation()).map(r=>r.live),...prepareProportions().records.map(r=>r.live)];
assertBilateralInventory(live,300);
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
const familySize=new Map();for(const q of cohort){const k=q.subtopic+'|'+q.level+'|'+q.familyId;familySize.set(k,(familySize.get(k)||0)+1);}
const meta=new Map(cohort.map(q=>{const f=fingerprintVisible(q.prompt);return [q.id,{id:q.id,hash:hash(q),scope:q.subtopic,level:q.level,family:q.familyId,family_size:familySize.get(q.subtopic+'|'+q.level+'|'+q.familyId),structure:f.structure_sha256,visible:f.task_sha256,numbers:JSON.stringify(q.prompt.match(/\d+(?:[.,]\d+)?/g)??[])}];}));
const reviewedPairs=reviewedFractionPairDecisions();
const simG=sim.map(r=>resolveSimSignal(r,meta,reviewedPairs));
const cellG=cell.map(r=>resolveCellSignal(r,new Map(play.cell.map(q=>[q.id,q]))));
report.adaptive_g={authority:'SCOPED_SIMILARITY_SUBCHECK_NO_PASS',sim:simG,cell:cellG};
const aggregate=rows=>({ids:rows.length,resolved:rows.filter(r=>r.status==='SCOPED_SIMILARITY_SUBCHECK_RESOLVED').length,held:rows.filter(r=>r.status==='EXCEPTION_REVIEW').length,accepted_near_pairs:rows.reduce((n,r)=>n+r.accepted_local_near.length,0)});
console.log('ADM_R216_ADAPTIVE_G '+JSON.stringify({sim:aggregate(simG),cell:aggregate(cellG),new_pass:0}));
for(const r of [...simG,...cellG])console.log('ADM_R216_G_ID '+JSON.stringify({id:r.id,hash:r.hash,status:r.status,accepted:r.accepted_local_near.length,held:r.held_local_near.length,semantic_status:r.semantic_status}));
writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n');
console.log('ADM_R214_CURRENT_SCREEN '+JSON.stringify({play_checkout:report.play_checkout,sim_checkout:report.sim_checkout,sim:sim.length,sim_signals:sim.filter(hasSignal).length,cell:cell.length,cell_signals:cell.filter(hasSignal).length,new_pass:0}));
