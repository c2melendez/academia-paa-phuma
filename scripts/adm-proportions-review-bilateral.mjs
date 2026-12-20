// Scoped native comparison; no admission, no semantic PASS, no answer export.
// Run from PAA. For export, use Node with Play's scripts/ts-resolve.mjs loader,
// supply the Play worktree with --play-dir, and pass the observed --play-sha.
// For comparison, supply the fingerprint JSON, report path and Pages snapshot.
// --compare --review-games --play-dir <clean Play checkout> uses the same
// Node --import loader as export. It adds a separate candidate observation.
// --exam-only with --review-games accepts the private fourth positional input
// after PR-07 Study admission. Preserve the mixed historical contract by default.
// With --adm-current, pass - as the last positional argument for private JSONL.
// One {item} per position, plus optional {decision,play_checkout,paa_checkout,plan_sha256}
// records in any order. Never route private input to CI logs or the Pages directory.
// Explicit --play-sha and --paa-sha apply to the export and the Pages marker;
// defaults preserve the historical audit references.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
const sha=x=>createHash('sha256').update(x).digest('hex');
const checkout=(root='.')=>execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const {values,positionals:[input,out,dist='dist',reservedCandidatePath]}=parseArgs({
 args:process.argv.slice(2),
 options:{
  export:{type:'boolean'},
  compare:{type:'boolean'},
  'adm-slice':{type:'boolean'}, // diagnostic subset via stdin only, G and reverse coverage remain pending
  'adm-current':{type:'boolean'}, // current ADM 2.2 review, independent of historical recovery
  'recover-originals':{type:'string'}, // private evidence directory, never copied into dist
  'exam-only':{type:'boolean'},
  'price-repairs':{type:'boolean'}, // extend the fifteen R244 witnesses to all 450 QA successors
  'review-games':{type:'boolean'},
  'play-dir':{type:'string'},
  'play-sha':{type:'string',default:'31266e218897d5267695abefb14ad6f87c7bd706'},
  'paa-sha':{type:'string',default:'fcc37c18f41f12982e51f6f06a24390daa36bfaa'},
 },
 allowPositionals:true,
});
const {'play-sha':expectedPlay,'paa-sha':expectedSim}=values;
for(const [name,revision] of [['Play',expectedPlay],['PAA',expectedSim]])
 assert.match(revision,/^[a-f0-9]{40}$/,name+' requires an exact SHA');
assert.notEqual(Boolean(values.export),Boolean(values.compare),'select --export or --compare');
assert.ok(input,'supply a fingerprint input or output file');
const reviewGames=values['review-games'];
assert.ok(!values['price-repairs']||reviewGames,'--price-repairs requires --review-games');
assert.ok(!reviewGames||(values.compare&&values['play-dir']),'review requires --compare and --play-dir');
// After PR-07 admission the private projection contains only the reserved exam.
const examOnly=values['exam-only'];
assert.ok(!examOnly||(reviewGames&&reservedCandidatePath),'--exam-only requires --review-games and private input');
const recoveryDir=values['recover-originals'];
const currentAdm=values['adm-current'];
const slice=values['adm-slice']===true;
if(slice)assert.ok(currentAdm&&reservedCandidatePath==='-','--adm-slice requires --adm-current and stdin');
if(currentAdm)assert.ok(examOnly&&values['price-repairs']&&recoveryDir===undefined,'--adm-current requires --exam-only --review-games --price-repairs and no recovery');
if(recoveryDir!==undefined)assert.ok(examOnly&&recoveryDir.trim(),'--recover-originals requires --exam-only and private directory');
const gameFields=q=>[q.prompt,...(q.mode==='clasificar'?q.assertions.map(a=>q.prompt+' | '+a.text):q.mode==='construir'?q.steps.map(s=>q.prompt+' | '+s.label):[])];
async function playProjection(){
 const playDir=resolve(values['play-dir']??'.');
 assert.equal(checkout(playDir),expectedPlay,'unexpected Play checkout');
 execFileSync('git',['-C',playDir,'diff','--quiet','HEAD','--']);
 const playFile=path=>import(pathToFileURL(resolve(playDir,path)).href);
 const {fingerprintVisible}=await import('./adm-r140-bilateral-g.mjs');
 const {mathM3R197CandidatePool}=await playFile('src/lib/math-m3.ts');
 const {MATH_LEVELS,MATH_MODES}=await playFile('src/lib/math-m1.ts');
 const {PROPORTIONS_REVIEW:review}=await playFile('src/lib/rdg/proportions-candidate.ts');
 const planPath='qa/certification/rdg/plans/MATEMATICAS-01-Proporciones.json';
 const plan=JSON.parse(readFileSync(resolve(playDir,planPath),'utf8')).route_specs[0];
 assert.equal(review.lessons.length,7);assert.equal(review.transfer.length,7);
 assert.deepEqual(review.lessons.map(q=>[q.id,q.prompt,q.objectiveIds]),plan.activities.map(q=>[q.id,q.prompt,q.objective_ids]));
 assert.deepEqual(review.transfer.map(q=>[q.prompt,q.objectiveIds]),plan.transfer_tasks.map(q=>[q.prompt,q.objective_ids]));
 const project=(id,kind,q,parts,objective_ids=[])=>({id,kind,hash:sha(JSON.stringify(q)),objective_ids,fields:[...new Set(parts)].map(fingerprintVisible)});
 const strata=new Map();
 const games=MATH_LEVELS.flatMap(level=>MATH_MODES.flatMap(mode=>{
  const pool=mathM3R197CandidatePool('Aritmética','Proporciones',level,mode);
  assert.equal(pool.length,({principiante:30,intermedio:50,avanzado:70})[level]);
  for(const q of pool)strata.set(q.id,[level,mode]);
  return pool.map(q=>project(q.id,'PLAY',q,gameFields(q)));
 }));
 assert.equal(games.length,450);
 const guided=review.lessons.map(q=>project(q.id,'GUIDED',q,[q.prompt],q.objectiveIds));
 const transfer=review.transfer.map(q=>project(q.id,'TRANSFER',q,[q.prompt],q.objectiveIds));
 const examples=review.lessons.map(q=>{
  const example=q.bridge.find(s=>s.label==='Ejemplo resuelto');assert.ok(example);
  return project(q.id+'-EXAMPLE','WORKED_EXAMPLE',example,[example.text],q.objectiveIds);
 });
 const rows=[...games,...guided,...transfer,...examples];assert.equal(new Set(rows.map(q=>q.id)).size,471);
 const dependencies=Object.fromEntries([planPath,'src/lib/rdg/proportions-candidate.ts','src/lib/math-m3.ts','src/lib/math-m1.ts','src/components/review/SharedReview.tsx'].map(p=>[p,sha(readFileSync(resolve(playDir,p)))]));
 const staged=[],candidateDependencies={};
 if(reviewGames){
  const path='qa/certification/rdg/proportions-game-candidates.mjs';
  const dossier='qa/certification/rdg/evidence/MATEMATICAS-01-Proporciones-Juegos-PR02-PR06-adjudicacion-R244.json';
  const bytes=readFileSync(resolve(playDir,dossier));
  const {records,contract_ref,contract_sha256}=JSON.parse(bytes);
  assert.equal(contract_ref,'qa/certification/rdg/contracts/MATEMATICAS-01-Proporciones-R2.json');
  assert.equal(sha(readFileSync(resolve(playDir,contract_ref))),contract_sha256,'RDG contract drift');
  const {projectProportionsGames}=await playFile(path);
  const models=projectProportionsGames();
  assert.equal(records.length,15);
  assert.equal(new Set(records.map(r=>r.id)).size,records.length);
  assert.deepEqual(models.map(r=>r.id).sort(),records.map(r=>r.id).sort(),'incomplete candidate set');
  for(const {id,model,objective} of models){
   const pin=records.find(r=>r.id===id);
   const prior=games.find(q=>q.id===id);
   assert.ok(prior,id);
   assert.equal(prior.hash,pin.previous_live_hash,id);
   const candidate=project(id,'PLAY_REVIEW',model,gameFields(model),[objective]);
   assert.equal(candidate.hash,pin.content_sha256,id);
   assert.notEqual(candidate.hash,prior.hash,id);
   assert.deepEqual([model.id,model.mode,model.level,objective],[id,pin.mode,pin.level,pin.objective]);
   staged.push({...candidate,previous_hash:prior.hash});
  }
  Object.assign(candidateDependencies,{[path]:sha(readFileSync(resolve(playDir,path))),[dossier]:sha(bytes),[contract_ref]:contract_sha256});
  if(values['price-repairs']){
   const pricePath='qa/certification/rdg/proportions-price-repairs.mjs';
   const {projectPriceRepairs}=await playFile(pricePath);
   const projection=projectPriceRepairs();
   const frozen=new Map(staged.map(q=>[q.id,q]));
   assert.equal(projection.length,games.length,'incomplete price review');
   assert.equal(new Set(projection.map(r=>r.id)).size,games.length,'duplicate price review');
   for(const row of projection){
    const {id,model,objective,lesson,transfer:target}=row;
    const prior=games.find(q=>q.id===id);
    assert.ok(prior&&model.id===id&&row.status==='REVIEW','unknown or activated price review');
    assert.equal(prior.hash,row.previous_hash,'price predecessor drift');
    const candidate=project(id,'PLAY_REVIEW',model,gameFields(model),[objective]);
    assert.equal(candidate.hash,row.candidate_hash,'price content drift');
    assert.notEqual(candidate.hash,prior.hash,'unchanged price review');
    assert.ok(guided.some(q=>q.id===lesson&&q.objective_ids.includes(objective)),'price lesson drift');
    assert.ok(transfer.some(q=>q.id===target&&q.objective_ids.includes(objective)),'price transfer drift');
    if(frozen.has(id)){
     assert.deepEqual({...candidate,previous_hash:prior.hash},frozen.get(id),'R244 drift');
     continue;
    }
    assert.deepEqual([model.level,model.mode],strata.get(id),'price stratum drift');
    assert.equal(objective,model.level==='principiante'?'PR-01':'PR-07','price objective drift');
    staged.push({...candidate,previous_hash:prior.hash});
   }
   assert.equal(staged.length,games.length,'incomplete price comparison');
   candidateDependencies[pricePath]=sha(readFileSync(resolve(playDir,pricePath)));
  }
 }
 assert.equal(checkout(playDir),expectedPlay,'Play checkout changed during export');
 execFileSync('git',['-C',playDir,'diff','--quiet','HEAD','--']);
 return {dependencies,rows,staged,candidateDependencies};
}
if(values.export){
 const {dependencies,rows}=await playProjection();
 writeFileSync(input,JSON.stringify({authority:'PROPORTIONS_NATIVE_FINGERPRINTS_ONLY',checkout:expectedPlay,dependencies,rows})+'\n');
}else{
 assert.ok(out,'supply a comparison report output file');
 const {fingerprintVisible}=await import('./adm-r140-bilateral-g.mjs');
 const {compareFields}=await import('./adm-operations-c09-current.mjs');
 const {reconcileProportionsPublication}=await import('../qa/certification/proportions-r191-publication.mjs');
 const {digest}=await import('../qa/certification/incremental-index.mjs');
 const build=(path)=>import(pathToFileURL(resolve(dist,path)).href);
 const simRelease=readFileSync(resolve(dist,'revision-docente.txt'),'utf8').trim();
 assert.equal(simRelease,expectedSim,'unexpected Pages revision');
 const {BANK,generateExam}=await build('data/questionBank.js');
 const {CONTRACT,EXCLUSIVE_BANK,EXCLUSIVE_ADMISSIONS}=await build('data/contractualPublished.js');
 const scope=q=>q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Proporciones';
 const project=(q,kind)=>({id:q.id,kind,level:q.level,hash:digest(q),fields:[q.prompt,q.passage].filter(Boolean).map(fingerprintVisible)});
 const exp=JSON.parse(readFileSync(input,'utf8'));
 assert.equal(exp.authority,'PROPORTIONS_NATIVE_FINGERPRINTS_ONLY');assert.equal(exp.checkout,expectedPlay);
 const games=exp.rows.filter(q=>q.kind==='PLAY'),repaso=exp.rows.filter(q=>q.kind!=='PLAY');
 assert.equal(games.length,450);for(const kind of ['GUIDED','TRANSFER','WORKED_EXAMPLE'])assert.equal(repaso.filter(q=>q.kind===kind).length,7);
 const studyProof=reconcileProportionsPublication(BANK);
 const studyIds=new Set(studyProof.records.map(q=>q.id));
 const study=BANK.filter(q=>studyIds.has(q.id)&&scope(q)).map(q=>project(q,'STUDY'));
 assert.equal(study.length,150);assert.equal(new Set([...exp.rows,...study].map(q=>q.id)).size,621);
 const quota=CONTRACT.areas.find(a=>a.id==='matematicas').subtopics.find(q=>q.topic==='Aritmética'&&q.subtopic==='Proporciones');
 assert.equal(quota.total,quota.per_level*CONTRACT.levels.length);
 const bankById=new Map(EXCLUSIVE_BANK.map(q=>[q.id,q]));
 assert.equal(bankById.size,EXCLUSIVE_BANK.length,'duplicate published exclusive ID');
 const admissions=new Set();
 for(const a of EXCLUSIVE_ADMISSIONS){
  const q=bankById.get(a.id);
  assert.ok(q&&q.bankRole==='simulacro'&&digest(q)===a.content_hash&&a.semantic_status==='PASS_SEMANTIC'&&a.oracle_status==='VERIFIED'&&!admissions.has(a.id),'exclusive admission does not match published item');
  admissions.add(a.id);
 }
 const exclusive=EXCLUSIVE_BANK.filter(scope).map(q=>project(q,'SIMULACRO_EXCLUSIVO'));
 // The legacy generator draws mathematics from the shared BANK by level.
 const legacy=BANK.filter(scope).map(q=>project(q,'SIMULACRO_LEGADO'));
 const sampled=CONTRACT.levels.map(level=>{
  const {questions}=generateExam(level);
  assert.equal(questions.length,CONTRACT.questions_per_form);
  return {level,proportions:questions.filter(scope).length};
 });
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
 const compare=(left,right)=>{
  const scanned=left.map(q=>screen(q,right));
  const signaled=scanned.filter(row=>row.signals.length>0);
  return {comparisons:scanned.reduce((total,row)=>total+row.compared,0),signal_ids:signaled.length,
   exact_signal_ids:signaled.filter(row=>row.signals.some(signal=>signal.exact)).length,
   compound_signal_ids:signaled.filter(row=>row.signals.some(signal=>signal.compound)).length,
   rows:signaled};
 };
 const gamesStudy=compare(study,games);
 assert.equal(gamesStudy.comparisons,games.length*study.length);
 const perLevel=CONTRACT.levels.map(level=>{
  const published=exclusive.filter(q=>q.level===level),admitted=published.filter(q=>admissions.has(q.id)).length;
  return {level,required:quota.per_level,published:published.length,admitted,deficit:Math.max(0,quota.per_level-admitted),legacy_pool:legacy.filter(q=>q.level===level).length};
 });
 const exclusivePairs=compare(exclusive,[...games,...study,...repaso]);
 const legacyPairs=compare(legacy,[...games,...study,...repaso]);
 const sharedStudyIds=legacy.filter(q=>studyIds.has(q.id)).map(q=>q.id);
 let gameReview,reviewPeers;
 if(reviewGames){
  const {rows:live,staged,dependencies,candidateDependencies}=await playProjection();
  assert.deepEqual(exp.rows,live,'Play export does not match checkout');
  assert.deepEqual(exp.dependencies,dependencies,'Play dependency drift');
  // BANK also feeds legacy exams. The three Study selectors replace some
  // positions or use a separate pool. Preserve both sides of that transition.
  const {OPERATIONS_STUDY_PUBLISHED:operations}=await build('data/operationsStudyPublished.js');
  const {PROPORTIONS_STUDY:proportions}=await build('data/approvedProportions.js');
  const {CELL_STUDY_PUBLISHED:cell}=await build('data/cellStudyPublished.js');
  const shared=new Map(BANK.map(q=>[q.id,project(q,'SHARED_BANK')]));
  assert.equal(shared.size,BANK.length,'duplicate BANK ID');
  const selectedStudy=new Set();
  for(const cohort of [operations,proportions,cell]){
   assert.equal(cohort.length,150,'incomplete Study selector');
   for(const level of CONTRACT.levels)assert.equal(cohort.filter(q=>q.level===level).length,50);
   for(const q of cohort){
    assert.ok(!selectedStudy.has(q.id)&&!bankById.has(q.id),'Study ID overlap');
    selectedStudy.add(q.id);
    const record=project(q,'STUDY');
    if(shared.has(q.id))assert.equal(shared.get(q.id).hash,record.hash,'Study content drift: '+q.id);
    else shared.set(q.id,record);
   }
  }
  const published=[...shared.values(),...EXCLUSIVE_BANK.map(q=>project(q,'EXCLUSIVE_BANK'))];
  const peers=[...live,...published];
  reviewPeers=[...peers,...staged];
  const ids=new Set(published.map(q=>q.id));
  assert.equal(ids.size,published.length,'exclusive ID overlap');
  const observations=staged.map((q,i)=>{
   assert.ok(!ids.has(q.id),'Play candidate ID already in PAA');
   // Include the predecessor and compare each pair of successors once.
   return {...screen(q,[...peers,...staged.slice(i+1)]),previous_hash:q.previous_hash};
  });
  gameReview={authority:'IDENTITY_SCREEN_CANDIDATES_ONLY',dependencies:candidateDependencies,
   selector_dependencies:Object.fromEntries(['data/operationsStudyPublished.js','data/approvedProportions.js',
    'data/cellStudyPublished.js'].map(path=>[path,sha(readFileSync(resolve(dist,path)))])),
   published_paa:published.length,study_selectors:selectedStudy.size,live_play:live.length,records:observations,
   comparisons:observations.reduce((n,row)=>n+row.compared,0),new_pass:0};
 }
 // Optional private candidate input. Only fingerprints and IDs go into the report.
 let candidateCheck,recovery;
 if(reservedCandidatePath){
  const fromStream=reservedCandidatePath==='-';
  assert.ok(!fromStream||currentAdm,'stdin requires --adm-current');
  const inputBytes=readFileSync(fromStream?0:reservedCandidatePath);
  const payload=fromStream
   ?(await import('../qa/certification/native-dossier-gate-current.mjs')).assembleProportionsReview(
     inputBytes,repaso,quota,expectedPlay,exp.dependencies['qa/certification/rdg/plans/MATEMATICAS-01-Proporciones.json'],simRelease,{slice})
   :JSON.parse(inputBytes);
  const {simulacro}=payload;
  const estudio=examOnly?[]:payload.estudio;
  if(examOnly){
   assert.ok(!Object.hasOwn(payload,'estudio'),'mixed private input');
   assert.equal(payload.repository,'c2melendez/academia-paa-phuma');
   assert.equal(payload.scope,'MATEMATICAS-01-PROPORCIONES');
   assert.equal(payload.authority,'PRIVATE_CANDIDATE_PREVIEW_ONLY');
   assert.equal(payload.full_exam_enabled,false);
   assert.equal(payload.new_pass,0);
   if(!currentAdm){
    const path='qa/certification/evidence/ADM-MATEMATICAS-01-PROPORCIONES-simulacro-native-admissions.json';
    const bytes=readFileSync(path);
    assert.equal(payload.source_segment,path);
    assert.equal(payload.source_segment_sha256,sha(bytes),'segment drift');
    const {records}=JSON.parse(bytes);
    assert.equal(records.length,quota.total);
    if(recoveryDir){
     const {recoverProportionsExam}=await import('../qa/certification/native-admission-segment-current.mjs');
     recovery=recoverProportionsExam(simulacro,repaso,name=>readFileSync(resolve(recoveryDir,name)));
    }
    assert.deepEqual(simulacro.map(q=>[q.id,q.level]),records.map(q=>[q.id,q.level]),'reserved lineage');
   }
  }
  if(!slice)assert.equal(simulacro.length,quota.total);
  assert.equal(estudio.length,examOnly?0:CONTRACT.levels.length);
  for(const [items,role] of [[simulacro,'simulacro'],[estudio,'estudio']]){
   for(const q of items){
    assert.ok(scope(q)&&q.candidateOnly===true&&q.semantic_status==='REVIEW'&&q.bankRole===role);
    assert.ok(typeof q.prompt==='string'&&q.prompt.trim()&&typeof q.id==='string'&&q.id.trim());
    if(role==='estudio')assert.equal(q.objective,'PR-07');
   }
   if(!slice)for(const level of CONTRACT.levels)
    assert.equal(items.filter(q=>q.level===level).length,role==='simulacro'?quota.per_level:examOnly?0:1);
  }
  const candidates=[
   ...estudio.map(q=>project(q,'STUDY_PR07_CANDIDATE')),
   ...simulacro.map(q=>project(q,'SIMULACRO_CANDIDATE'))
  ];
  assert.equal(new Set(candidates.map(q=>q.id)).size,candidates.length,'ID candidato duplicado');
  const liveBank=[...BANK.map(q=>project(q,'SHARED_BANK')),...EXCLUSIVE_BANK.map(q=>project(q,'EXCLUSIVE_BANK'))];
  const comparisonPeers=examOnly?reviewPeers:[...exp.rows,...liveBank];
  const liveComparison=compare(candidates,comparisonPeers);
  const internalSignals=candidates.flatMap((q,i)=>screen(q,candidates.slice(i+1)).signals);
  const materialPairs=[...liveComparison.rows.flatMap(r=>r.signals),...internalSignals].filter(s=>s.exact||s.compound);
  const existingIds=new Set(comparisonPeers.map(q=>q.id));
  assert.deepEqual(candidates.filter(q=>existingIds.has(q.id)).map(q=>q.id),[],'ID reservado ya existente');
  assert.deepEqual(materialPairs,[],'Coincidencia material de un candidato reservado');
  let currentReview;
  if(currentAdm){
   const {assessCurrentProportions}=await import('../qa/certification/native-dossier-gate-current.mjs');
   const plan='qa/certification/rdg/plans/MATEMATICAS-01-Proporciones.json';
   const dir=resolve(values['play-dir']);
   const rdg=JSON.parse(readFileSync(resolve(dir,'qa/certification/rdg/contracts/MATEMATICAS-01-Proporciones-R2.json'),'utf8'));
   assert.equal(rdg.status,'RDG_READY');
   assert.equal(rdg.plan_sha256,exp.dependencies[plan]);
   assert.equal(rdg.data_sha256,exp.dependencies['src/lib/rdg/proportions-candidate.ts']);
   assert.equal(checkout(dir),expectedPlay,'Play changed during comparison');
   const checks=execFileSync(process.execPath,['--import','./scripts/ts-resolve.mjs','qa/certification/rdg/validate.mjs',plan,'--uni'],
    {cwd:resolve(values['play-dir']),encoding:'utf8'});
   const result=JSON.parse(checks);
   assert.equal(result.status,'PASS_STRUCTURAL');
   assert.equal(result.sha256,exp.dependencies[plan],'plan drift');
   assert.equal(result.uni?.[0]?.status,'PASS_STRUCTURAL');
   assert.equal(checkout(dir),expectedPlay,'Play changed during validation');
   execFileSync('git',['-C',dir,'diff','--quiet','HEAD','--']);
   currentReview=assessCurrentProportions(payload,repaso,quota,expectedPlay,result.sha256,
    [...liveComparison.rows.flatMap(r=>r.signals),...internalSignals],{slice});
  }
  candidateCheck={
   authority:'IDENTITY_SCREEN_CANDIDATES_ONLY',
   input_sha256:sha(inputBytes),
   ...(examOnly?{scope:'SIMULACRO_ONLY',peers:comparisonPeers.length,
    ...(currentAdm?{current_review:currentReview}:{source_segment_sha256:payload.source_segment_sha256,recovery:recovery??null})}:{}),
   study_pr07:estudio.length,
   simulacro:simulacro.length,
   external_comparisons:liveComparison.comparisons,
   internal_pairs:candidates.length*(candidates.length-1)/2,
   external_signals:liveComparison.rows,
   internal_signals:internalSignals,
   new_pass:0
  };
 }
 const report={game_review:gameReview,authority:'SCOPED_CURRENT_REVIEW_IDENTITY_SCREEN_NO_PASS',play_checkout:exp.checkout,sim_checkout:checkout(),sim_release:simRelease,dependencies:exp.dependencies,
  sim_dependencies:Object.fromEntries(['qa/certification/proportions-r191-publication.mjs','scripts/adm-r140-bilateral-g.mjs','scripts/adm-operations-c09-current.mjs','scripts/adm-proportions-review-bilateral.mjs'].map(p=>[p,sha(readFileSync(p))])),
  sim_build_dependencies:Object.fromEntries(['data/questionBank.js','data/contractualPublished.js','src/main.js'].map(p=>[p,sha(readFileSync(resolve(dist,p)))])),
  counts:{games:games.length,study:study.length,study_admitted:studyProof.semantic_pass,guided:7,transfer:7,examples:7,comparisons:rows.reduce((n,r)=>n+r.compared,0),signal_ids:rows.filter(r=>r.signals.length).length,exact_signal_ids:rows.filter(r=>r.signals.some(s=>s.exact)).length},
  rows,games_study:gamesStudy,candidate_screen:candidateCheck,exclusive:{per_level:perLevel,screen:exclusivePairs},legacy:{pool:legacy.length,sampled,screen:legacyPairs,shared_study_ids:sharedStudyIds},pc:'PENDING',pf:'PENDING',c09:'PENDING',new_pass:0};
 writeFileSync(out,JSON.stringify(report,null,2)+'\n');
 console.log('ADM_PROPORTIONS_REVIEW_CURRENT '+JSON.stringify({...report.counts,review_comparisons:gameReview?.comparisons,games_study_comparisons:gamesStudy.comparisons,exclusive:perLevel,exclusive_pairs:exclusivePairs.comparisons,legacy_pairs:legacyPairs.comparisons,legacy_shared_study_ids:sharedStudyIds.length,play_checkout:report.play_checkout,sim_release:report.sim_release,new_pass:0}));
}
