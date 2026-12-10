// Scoped current native comparison; no admission, no semantic PASS, no answer export.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const sha=x=>createHash('sha256').update(x).digest('hex');
const checkout=()=>execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const expectedPlay='ac8f9ad805dd3ad13e4a845b316831df293c7b24';
const [mode,input,out]=process.argv.slice(2);
if(mode==='--export'){
 const {fingerprintVisible}=await import('../../scripts/adm-r140-bilateral-g.mjs');
 const {mathM3R197CandidatePool}=await import('../src/lib/math-m3.ts');
 const {MATH_LEVELS,MATH_MODES}=await import('../src/lib/math-m1.ts');
 const {PROPORTIONS_REVIEW:review}=await import('../src/lib/rdg/proportions-candidate.ts');
 const planPath='qa/certification/rdg/plans/MATEMATICAS-01-Proporciones.json';
 const plan=JSON.parse(readFileSync(planPath,'utf8')).route_specs[0];
 assert.equal(checkout(),expectedPlay);
 assert.equal(review.lessons.length,7);assert.equal(review.transfer.length,7);
 assert.deepEqual(review.lessons.map(q=>[q.id,q.prompt,q.objectiveIds]),plan.activities.map(q=>[q.id,q.prompt,q.objective_ids]));
 assert.deepEqual(review.transfer.map(q=>[q.prompt,q.objectiveIds]),plan.transfer_tasks.map(q=>[q.prompt,q.objective_ids]));
 const project=(id,kind,q,parts,objective_ids=[])=>({id,kind,hash:sha(JSON.stringify(q)),objective_ids,fields:[...new Set(parts)].map(fingerprintVisible)});
 const games=MATH_LEVELS.flatMap(level=>MATH_MODES.flatMap(mode=>{
  const pool=mathM3R197CandidatePool('Aritmética','Proporciones',level,mode);
  assert.equal(pool.length,({principiante:30,intermedio:50,avanzado:70})[level]);
  return pool.map(q=>project(q.id,'PLAY',q,[q.prompt,...(mode==='clasificar'?q.assertions.map(a=>q.prompt+' | '+a.text):mode==='construir'?q.steps.map(s=>q.prompt+' | '+s.label):[])]));
 }));
 assert.equal(games.length,450);
 const guided=review.lessons.map(q=>project(q.id,'GUIDED',q,[q.prompt],q.objectiveIds));
 const transfer=review.transfer.map(q=>project(q.id,'TRANSFER',q,[q.prompt],q.objectiveIds));
 const examples=review.lessons.map(q=>{
  const example=q.bridge.find(s=>s.label==='Ejemplo resuelto');assert.ok(example);
  return project(q.id+'-EXAMPLE','WORKED_EXAMPLE',example,[example.text],q.objectiveIds);
 });
 const rows=[...games,...guided,...transfer,...examples];assert.equal(new Set(rows.map(q=>q.id)).size,471);
 const dependencies=Object.fromEntries([planPath,'src/lib/rdg/proportions-candidate.ts','src/lib/math-m3.ts','src/lib/math-m1.ts','src/components/review/SharedReview.tsx'].map(p=>[p,sha(readFileSync(p))]));
 writeFileSync(input,JSON.stringify({authority:'PROPORTIONS_NATIVE_FINGERPRINTS_ONLY',checkout:checkout(),dependencies,rows})+'\n');
}else if(mode==='--compare'){
 const {fingerprintVisible}=await import('./adm-r140-bilateral-g.mjs');
 const {compareFields}=await import('./adm-operations-c09-current.mjs');
 const {prepareProportions}=await import('../qa/certification/proportions-r183-admission.mjs');
 const exp=JSON.parse(readFileSync(input,'utf8'));
 assert.equal(exp.authority,'PROPORTIONS_NATIVE_FINGERPRINTS_ONLY');assert.equal(exp.checkout,expectedPlay);
 const games=exp.rows.filter(q=>q.kind==='PLAY'),repaso=exp.rows.filter(q=>q.kind!=='PLAY');
 assert.equal(games.length,450);for(const kind of ['GUIDED','TRANSFER','WORKED_EXAMPLE'])assert.equal(repaso.filter(q=>q.kind===kind).length,7);
 const study=prepareProportions().records.map(({live:q})=>({id:q.id,kind:'STUDY',hash:sha(JSON.stringify(q)),fields:[fingerprintVisible(q.prompt)]}));
 assert.equal(study.length,150);assert.equal(new Set([...exp.rows,...study].map(q=>q.id)).size,621);
 // Negative control binds this run to the existing comparator.
 assert.equal(compareFields(repaso[0],{...repaso[0],id:'negative-control'})?.exact,true);
 const screen=(q,peers)=>{
  const signals=peers.flatMap(p=>{const hit=compareFields(q,p);return hit?[{...hit,peer_hash:p.hash}]:[];});
  return {id:q.id,kind:q.kind,hash:q.hash,objective_ids:q.objective_ids??[],compared:peers.length,signals,decision:signals.length?'REVIEW_SIGNAL':'SCREEN_CLEAR_NOT_PASS',new_pass:0};
 };
 const rows=repaso.map(q=>screen(q,[...games,...study,...repaso.filter(p=>p.id!==q.id)]));
 assert.ok(rows.every(r=>r.compared===620));
 // The Repaso screen does not compare the exercise banks to each other.
 // Reuse the same comparator, retaining signals for individual adjudication.
 const studyAgainstGames=study.map(q=>screen(q,games));
 const gamesStudy={
  comparisons:studyAgainstGames.reduce((total,row)=>total+row.compared,0),
  signal_ids:studyAgainstGames.filter(row=>row.signals.length>0).length,
  exact_signal_ids:studyAgainstGames.filter(row=>row.signals.some(signal=>signal.exact||signal.compound)).length,
  rows:studyAgainstGames.filter(row=>row.signals.length>0),
 };
 assert.equal(gamesStudy.comparisons,games.length*study.length);
 const report={authority:'SCOPED_CURRENT_REVIEW_IDENTITY_SCREEN_NO_PASS',play_checkout:exp.checkout,sim_checkout:checkout(),dependencies:exp.dependencies,sim_dependencies:Object.fromEntries(['data/proportionsR169Candidates.js','qa/certification/proportions-r183-admission.mjs','scripts/adm-r140-bilateral-g.mjs','scripts/adm-operations-c09-current.mjs','scripts/adm-proportions-review-bilateral.mjs'].map(p=>[p,sha(readFileSync(p))])),counts:{games:450,study:150,guided:7,transfer:7,examples:7,comparisons:rows.reduce((n,r)=>n+r.compared,0),signal_ids:rows.filter(r=>r.signals.length).length,exact_signal_ids:rows.filter(r=>r.signals.some(s=>s.exact||s.compound)).length},rows,exclusive:'NOT_OBSERVED',pc:'PENDING',pf:'PENDING',c09:'PENDING',new_pass:0};
 report.games_study=gamesStudy;
 writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log('ADM_PROPORTIONS_REVIEW_CURRENT '+JSON.stringify({...report.counts,games_study_comparisons:gamesStudy.comparisons,games_study_signal_ids:gamesStudy.signal_ids,games_study_exact_signal_ids:gamesStudy.exact_signal_ids,play_checkout:report.play_checkout,sim_checkout:report.sim_checkout,new_pass:0}));
}else throw Error('expected --export or --compare');
