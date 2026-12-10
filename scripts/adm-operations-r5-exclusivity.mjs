import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {operationsExamCandidates as exam} from '../data/operationsExamCandidates.js';
import {activateReviewedR128,readActivation} from '../qa/certification/r128-admission.mjs';
import {fingerprintVisible} from './adm-r140-bilateral-g.mjs';
const play=JSON.parse(readFileSync(process.argv[2],'utf8'));
assert.equal(play.authority,'OPERATIONS_R5_FINGERPRINTS_ONLY');assert.equal(play.checkout,'e839225b0e525dec5263496b4afd9d66e6c99278');
const games=play.rows.filter(x=>x.kind==='PLAY'),review=play.rows.filter(x=>x.kind!=='PLAY');
assert.deepEqual([games.length,review.length],[450,46]);
const project=(q,kind)=>({id:q.id,kind,hash:createHash('sha256').update(JSON.stringify(q)).digest('hex'),fields:[fingerprintVisible(q.prompt)]});
const study=activateReviewedR128(readActivation()).map(r=>project(r.live,'STUDY')),sim=exam.map(q=>project(q,'EXAM_CANDIDATE'));
assert.deepEqual([study.length,sim.length],[150,24]);
function compare(a,b){const matches=[];for(const x of a)for(const y of b){
 let exact=false,compound=false,structural=false,near=0;
 for(const p of x.fields)for(const q of y.fields){
  exact||=p.task_sha256===q.task_sha256;
  compound||=p.expression_signals.some(v=>v.kind==='COMPOUND_EXPRESSION'&&q.expression_signals.some(w=>w.kind==='COMPOUND_EXPRESSION'&&v.exact===w.exact));
  structural||=p.structure_sha256===q.structure_sha256;
  if(p.grams.length>=5&&q.grams.length>=5){const k=new Set(q.grams),n=p.grams.filter(g=>k.has(g)).length;near=Math.max(near,n/(p.grams.length+q.grams.length-n));}
 }
 if(exact||compound||near>=.45)matches.push({left:x.id,right:y.id,left_hash:x.hash,right_hash:y.hash,left_kind:x.kind,right_kind:y.kind,exact,compound,structural,near:Math.round(near*10000)/10000,decision:'REVIEW_SIGNAL'});
 }return matches}
const slices={game_study:compare(games,study),game_sim:compare(games,sim),study_sim:compare(study,sim),repaso_study:compare(review,study),repaso_sim:compare(review,sim),transfer_game:compare(review.filter(x=>x.kind==='TRANSFER'),games)};
const summary=Object.fromEntries(Object.entries(slices).map(([k,v])=>[k,{exact:v.filter(x=>x.exact).length,compound:v.filter(x=>x.compound).length,near:v.filter(x=>x.near>=.45).length}]));
const report={authority:'R5_EXCLUSIVITY_SCREEN_NO_PASS',play_checkout:play.checkout,sim_checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),scope:'MAT-ARIT-01',counts:{games:450,study:150,sim_candidates:24,review:46},summary,slices,new_pass:0,c09:'OPEN'};
writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n');
console.log('ADM_R5_EXCLUSIVITY '+JSON.stringify({counts:report.counts,summary,new_pass:0}));
for(const [kind,rows] of Object.entries(slices))for(const row of rows.filter(x=>x.exact||x.compound))console.log('ADM_R5_EXACT_SIGNAL '+JSON.stringify({kind,...row}));
