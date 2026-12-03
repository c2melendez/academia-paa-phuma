// C09 current pair observer. Existing native admission functions remain sole PASS authority.
// No key export, ledger write, or global exam activation.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {prepareStudyC09Publication} from '../qa/certification/operations-study-c09-admission.mjs';
import {prepareExclusivePublication} from '../qa/certification/exclusive-operations-admission.mjs';
import {fingerprintVisible} from './adm-r140-bilateral-g.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';

const levels=['basico','intermedio','avanzado'], objectives=['OP-01','OP-02','OP-03','OP-04'];
const retainedBridges={
 basico:{signos:['A1'],prioridad:['A1'],agrupacion:['A3'],division:['A3'],combinadas:['A1']},
 intermedio:{signos:['A11'],prioridad:['A2','A3'],agrupacion:['A2'],division:['A3'],combinadas:['A12','A3']},
 avanzado:{signos:['A12','A2'],prioridad:['A13','A3'],agrupacion:['A2','A3'],division:['A3'],combinadas:['A3','A2']}
};
export function retainedLinks(q){
 const nodes=retainedBridges[q.level]?.[q.familyId?.replace(/^r128-/,'')];
 assert.ok(q.objective==='OP-01'&&nodes,'unmapped retained Study family '+q.id);
 return [q.objective,...nodes];
}
export function compareFields(a,b){
 let exact=false,compound=false,near=0;
 for(const p of a.fields)for(const q of b.fields){
  exact||=p.task_sha256===q.task_sha256;
  compound||=p.expression_signals.some(v=>v.kind==='COMPOUND_EXPRESSION'&&q.expression_signals.some(w=>w.kind==='COMPOUND_EXPRESSION'&&v.exact===w.exact));
  if(p.grams.length>=5&&q.grams.length>=5){const k=new Set(q.grams),n=p.grams.filter(g=>k.has(g)).length;near=Math.max(near,n/(p.grams.length+k.size-n));}
 }
 return exact||compound||near>=.45?{left:a.id,right:b.id,left_kind:a.kind,right_kind:b.kind,exact,compound,near:Math.round(near*10000)/10000}:null;
}
function cross(a,b){return a.flatMap(x=>b.map(y=>compareFields(x,y)).filter(Boolean));}
const project=(q,kind)=>({id:q.id,kind,hash:digest(q),fields:[fingerprintVisible(q.prompt)]});
export function observe({historical,current,contract,mapping,study,sim,prior,exampleTitles,simCheckout}){
 assert.equal(historical.authority,'OPERATIONS_R5_FINGERPRINTS_ONLY');
 assert.equal(current.authority,historical.authority);
 assert.equal(prior.play_checkout,historical.checkout);
 // Equivalence over complete exported stimuli and content hashes, not SHA ancestry alone.
 assert.deepEqual(current.rows,historical.rows,'Play visible export changed; historical G cannot be reused');
 assert.equal(contract.block_id,'MAT-ARIT-01');assert.equal(contract.revision,'5');
 assert.equal(contract.status,'RDG_READY');assert.equal(contract.c09_local,'PASS');
 assert.deepEqual(contract.objective_ids,objectives);
 assert.equal(mapping.scope,'MAT-ARIT-01');assert.equal(mapping.revision,'5');
 const games=current.rows.filter(q=>q.kind==='PLAY'), repaso=current.rows.filter(q=>q.kind!=='PLAY');
 assert.equal(games.length,450);assert.equal(repaso.length,46);
 assert.equal(new Set(current.rows.map(q=>q.id)).size,current.rows.length);
 assert.equal(exampleTitles.length,8);assert.equal(new Set(exampleTitles).size,8);assert.ok(exampleTitles.every((name,i)=>typeof name==='string'&&name.length>0&&repaso.some(q=>q.id==='EXAMPLE-'+i&&q.kind==='EXAMPLE')));
 const known=new Set([...repaso.map(q=>q.id),...objectives,...exampleTitles]);
 for(const nodes of Object.values(mapping.links))assert.ok(nodes.every(n=>known.has(n)),'unrecognized R5 mapping node');
 assert.equal(study.active_study_semantic_pass,150);assert.equal(study.admissions.length,45);assert.equal(study.retained.length,105);
 assert.equal(study.bank.length,150);assert.equal(sim.semantic_pass,24);assert.equal(sim.bank.length,24);assert.equal(sim.admissions.length,24);
 const retained=new Map(study.retained.map(q=>[q.id,q.content_hash])),successors=new Map(study.admissions.map(q=>[q.id,q]));
 const exam=new Map(prior.exam.map(q=>[q.id,q])),simAdmission=new Map(sim.admissions.map(q=>[q.id,q]));
 const make=(q,links,role)=>{assert.ok(objectives.includes(q.objective)&&links.includes(q.objective)&&links.every(n=>known.has(n)),'missing objective or node '+q.id);return {id:q.id,hash:digest(q),objective:q.objective,level:q.level,role,links};};
 const studyLinks=study.bank.map(q=>{
  if(retained.has(q.id)){assert.equal(retained.get(q.id),digest(q));return make(q,retainedLinks(q),'estudio');}
  const a=successors.get(q.id);assert.ok(a&&a.content_hash===digest(q)&&a.semantic_status==='PASS_SEMANTIC'&&a.oracle_status==='VERIFIED');
  return make(q,q.repasoBridge,'estudio');
 });
 const simLinks=sim.bank.map(q=>{
  const p=exam.get(q.id),a=simAdmission.get(q.id);
  assert.ok(p&&a&&p.hash===digest(q)&&a.content_hash===p.hash&&a.semantic_status==='PASS_SEMANTIC'&&a.oracle_status==='VERIFIED'&&p.objective===q.objective);
  return make(q,p.links,'simulacro');
 });
 const all=[...games.map(q=>q.id),...studyLinks.map(q=>q.id),...simLinks.map(q=>q.id)];assert.equal(new Set(all).size,624);
 const counts=levels.map(level=>{
  const s=studyLinks.filter(x=>x.level===level),e=simLinks.filter(x=>x.level===level);
  const tally=rows=>Object.fromEntries(objectives.map(o=>[o,rows.filter(q=>q.objective===o).length]));
  assert.deepEqual(tally(s),{'OP-01':35,'OP-02':5,'OP-03':5,'OP-04':5});assert.deepEqual(tally(e),{'OP-01':2,'OP-02':2,'OP-03':2,'OP-04':2});
  return {level,study:tally(s),simulacro:tally(e)};
 });
 const s=study.bank.map(q=>project(q,'STUDY')),e=sim.bank.map(q=>project(q,'SIMULACRO'));
 const signals={game_study:cross(games,s),game_sim:cross(games,e),study_sim:cross(s,e),repaso_study:cross(repaso,s),repaso_sim:cross(repaso,e),transfer_game:cross(repaso.filter(q=>q.kind==='TRANSFER'),games)};
 const unresolved=Object.values(signals).flat();
 return {authority:'C09_CURRENT_PAIR_OBSERVATION_NO_NEW_PASS',scope:'MAT-ARIT-01',revision:'5',historical_play_checkout:historical.checkout,play_checkout:current.checkout,sim_checkout:simCheckout,play_visible_equivalent:true,local_c09:'PASS',counts:{games:450,study:150,simulacro:24,repaso_stimuli:46},coverage:counts,study_links:studyLinks,exam_links:simLinks,signals,signal_count:unresolved.length,c09_candidate:unresolved.length?'REVIEW_SIGNALS':'ELIGIBLE_FOR_C09_CLOSURE_REVIEW',new_pass:0,teacher_status:'PENDING',empirical_status:'NOT_RUN',limits:'Content-link and exclusivity observation only; native PASS and publication preserved. Signals require adjudication. No automatic C09 closure or full exam activation.'};
}
function readJson(p){return JSON.parse(readFileSync(p,'utf8'));}
export function verifyContract(root,contract){
 const base=resolve(root);for(const [p,sha] of Object.entries(contract.dependency_hashes)){
  const abs=resolve(base,p);assert.ok(abs.startsWith(base+sep));
  assert.equal(createHash('sha256').update(readFileSync(abs)).digest('hex'),sha,'stale R5 contract '+p);
 }
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const [oldFile,nowFile,root,priorFile,titlesFile,out]=process.argv.slice(2);
 const contract=readJson(resolve(root,'qa/certification/rdg/contracts/MAT-ARIT-01-R5.json'));
 const mapping=readJson(resolve(root,'qa/certification/rdg/evidence/MAT-ARIT-01-R5-C09-bidirectional.json'));
 verifyContract(root,contract);
 const current=readJson(nowFile);assert.equal(current.checkout,execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim());
 const report=observe({historical:readJson(oldFile),current,contract,mapping,study:prepareStudyC09Publication(),sim:prepareExclusivePublication(),prior:readJson(priorFile),exampleTitles:readJson(titlesFile),simCheckout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()});
 writeFileSync(out,JSON.stringify(report,null,2)+'\n');
 console.log('ADM_C09_CURRENT_PAIR '+JSON.stringify({counts:report.counts,coverage:report.coverage,play_checkout:report.play_checkout,sim_checkout:report.sim_checkout,signal_count:report.signal_count,c09_candidate:report.c09_candidate,new_pass:0}));
}
