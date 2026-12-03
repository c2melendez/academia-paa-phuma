// Successor screen over the existing R5 export; never transfer answer keys or PASS.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {operationsStudyCoverageCandidates as candidates} from '../qa/certification/operations-study-coverage-candidates.mjs';
import {activateReviewedR128,readActivation} from '../qa/certification/r128-admission.mjs';
import {prepareExclusivePublication} from '../qa/certification/exclusive-operations-admission.mjs';
import {fingerprintVisible} from './adm-r140-bilateral-g.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
const play=JSON.parse(readFileSync(process.argv[2],'utf8'));
assert.equal(play.authority,'OPERATIONS_R5_FINGERPRINTS_ONLY');
assert.equal(play.checkout,'e839225b0e525dec5263496b4afd9d66e6c99278');
const games=play.rows.filter(r=>r.kind==='PLAY'),repaso=play.rows.filter(r=>r.kind!=='PLAY');
assert.deepEqual([games.length,repaso.length],[450,46]);
const h=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
const project=(q,kind)=>({id:q.id,kind,hash:h(q),fields:[fingerprintVisible(q.prompt)]});
const historical=activateReviewedR128(readActivation()).map(r=>r.live);
const retained=historical.filter(q=>Number(q.id.split('-').at(-1))<7);
const sim=prepareExclusivePublication();
assert.deepEqual([historical.length,retained.length,candidates.length,sim.bank.length,sim.admissions.length],[150,105,45,24,24]);
const knownNodes=new Set([...repaso.map(r=>r.id),'OP-01','OP-02','OP-03','OP-04']);
const examLinks={
 basico:[['A11'],['A3'],['A1','A18','T12'],['A7','A19'],['A5','T32-R5'],['A8','A16','A22-R5'],['A6'],['A6','A20']],
 intermedio:[['A13'],['A3','A20'],['A18','A19'],['A19','T31-R5'],['A14'],['A16','A25-R5'],['A6','A9'],['A6','A9','T29']],
 avanzado:[['A13','A3','A12'],['A13','A3','A12'],['A18'],['A19','T31-R5','T26'],['A8','A14'],['A21-R5','A22-R5','A16'],['A9','A20','T29'],['A6','A9','A20','T19']]
};
const admitted=new Map(sim.admissions.map(a=>[a.id,a]));
const exam=sim.bank.map(q=>{
 const m=/^adm-sim-exam-operaciones-(basico|intermedio|avanzado)-0([1-8])$/.exec(q.id);
 assert.ok(m&&q.level===m[1]);const links=examLinks[m[1]][Number(m[2])-1];
 assert.ok(links.every(n=>knownNodes.has(n)));
 const a=admitted.get(q.id);assert.ok(a&&a.content_hash===digest(q)&&a.semantic_status==='PASS_SEMANTIC'&&a.oracle_status==='VERIFIED');
 return {id:q.id,hash:a.content_hash,objective:q.objective,level:q.level,links:[q.objective,...links],authority:'EXPLICIT_PEDAGOGICAL_LINK_NO_NEW_PASS'};
});
function signals(x,rows){
 const out=[];
 for(const y of rows){let exact=false,compound=false,near=0;
  for(const p of x.fields)for(const q of y.fields){
   exact||=p.task_sha256===q.task_sha256;
   compound||=p.expression_signals.some(v=>v.kind==='COMPOUND_EXPRESSION'&&q.expression_signals.some(w=>w.kind==='COMPOUND_EXPRESSION'&&w.exact===v.exact));
   if(p.grams.length>=5&&q.grams.length>=5){const b=new Set(q.grams),n=p.grams.filter(g=>b.has(g)).length;near=Math.max(near,n/(p.grams.length+b.size-n));}
  }
  if(exact||compound||near>=.45)out.push({id:y.id,kind:y.kind,hash:y.hash,exact,compound,near:Math.round(near*10000)/10000});
 }
 return out;
}
const others=[...games,...repaso,...retained.map(q=>project(q,'STUDY_RETAINED')),...sim.bank.map(q=>project(q,'SIMULACRO'))];
const records=candidates.map(q=>{
 assert.ok(q.repasoBridge.every(n=>knownNodes.has(n)));
 const found=signals(project(q,'STUDY_CANDIDATE'),others);
 return {id:q.id,hash:digest(q),objective:q.objective,level:q.level,links:q.repasoBridge,signals:found,semantic_status:'REVIEW',new_pass:0};
});
const counts={candidates:records.length,retained:retained.length,exam:exam.length,games:games.length,repaso:repaso.length};
const summary={ids_with_signals:records.filter(r=>r.signals.length).length,exact:records.reduce((n,r)=>n+r.signals.filter(s=>s.exact).length,0),compound:records.reduce((n,r)=>n+r.signals.filter(s=>s.compound).length,0),near:records.reduce((n,r)=>n+r.signals.filter(s=>s.near>=.45).length,0)};
const result={authority:'C09_CANDIDATE_BILATERAL_AND_EXAM_LINKS_NO_PASS',scope:'MAT-ARIT-01',play_checkout:play.checkout,sim_checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),counts,summary,exam,records,new_pass:0,c09:'OPEN',limitations:'Reuses exact historical R5 export. Signals are diagnostic; current Play equivalence and semantic disposition, per-ID H and full admission remain required.'};
writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');
console.log('ADM_STUDY_C09_BILATERAL '+JSON.stringify({counts,summary,play_checkout:play.checkout,new_pass:0,c09:'OPEN'}));
for(const row of records.filter(r=>r.signals.length))console.log('ADM_STUDY_C09_SIGNAL '+JSON.stringify(row));
