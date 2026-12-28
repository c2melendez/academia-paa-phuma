import {observePlayCellProvider,tracePlayProfiles} from '../qa/certification/cell-current-parity.mjs';
import {BANK} from '../data/questionBank.js';
import {GAME_BANK} from '../data/gameBank.js';
import {AREAS,LEVELS} from '../src/catalog.js';
import {auditIdentities,stimulusKey,canonicalPrompt} from '../src/certification/identity.js';
import {assembleFreshExam,ExamCapacityError} from '../src/certification/freshExam.js';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {readActivation,reconcileR128Publication} from '../qa/certification/r128-admission.mjs';
import {reconcileProportionsPublication} from '../qa/certification/proportions-r191-publication.mjs';
import {execFileSync} from 'node:child_process';
import {buildIndex} from '../qa/certification/incremental-index.mjs';
import {planStem05Review,observeNativeM0,planStem03Overlap,reviewedDossierSources,attachCriterionEvidence,planAgainstReviewedIndex,criterionDependencySnapshot,criterionDependencyPolicy} from '../qa/certification/criterion-impact.mjs';
import {macroCoverage,productivityReview,cellPaceAction,paceSelection} from '../qa/certification/macro-coverage.mjs';
import {stimulusIdentityIndex,buildPaaStimulusIndexes} from '../qa/certification/preventive-originality.mjs';
import {observeContinuity} from '../qa/certification/production-batches.mjs';
import {checkDependencies} from '../qa/certification/check-provenance.mjs';
import {projectDossiers,reviewNumericReceiptSources} from '../qa/certification/adjudication-current.mjs';
import {simBatches} from '../qa/certification/production-batches.mjs';
import {currentContinuityCursor,assertContinuitySnapshot} from '../qa/certification/current-continuity-cursor.mjs';
import {publishedCapacity} from '../qa/certification/published-capacity.mjs';
import {projectOperationsExamReview} from '../qa/certification/operations-exam-review.mjs';
import {exclusiveObservation,studyObservation} from '../qa/certification/exclusive-observation.mjs';
import {combineExclusiveObservations} from '../qa/certification/exclusive-macro-observation.mjs';
import {observeNativeSegmentsIsolated,reconcileProportionsStudyPages} from '../qa/certification/native-admission-segment-current.mjs';
import {projectProportionsStudy} from './export-revision-docente.mjs';
import {recoverCurrentCellStudyCohort} from '../qa/certification/cell-study-cohort-recovery.mjs';
const checkoutNow=()=>execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const checkout=checkoutNow();
const audit=auditIdentities(BANK);
let seed=711;
const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const capacity=[];
for(const {id:level} of LEVELS){
 const history=[],seen=new Set();let forms=0,block=null;
 for(let n=0;n<20;n++){
  try{
   const {questions}=assembleFreshExam(BANK,AREAS,level,history,rng);
   if(questions.length!==120||questions.some(q=>seen.has(stimulusKey(q))))throw Error('Fresh invariant violated');
   for(const q of questions){history.push(q.id);seen.add(stimulusKey(q));}forms++;
  }catch(e){if(!(e instanceof ExamCapacityError))throw e;block={area:e.area,reason:e.reason};break;}
 }
 capacity.push({level,forms,distinctQuestions:history.length,block});
}
const report={schema:1,checkout,
 status:'BASELINE_REVIEW',...audit,capacity,certificationTransfer:false};
mkdirSync('reports',{recursive:true});writeFileSync('reports/phuma-pair-baseline.json',JSON.stringify(report,null,2)+'\n');
console.log('PHUMA_PAIR_BASELINE '+JSON.stringify({checkout:report.checkout,records:audit.records,distinctStimuli:audit.distinctStimuli,duplicateIdGroups:audit.duplicateIds.length,stimulusCollisionGroups:audit.stimulusCollisions.length,structuralReviewGroups:audit.structuralReview.length,capacity,semanticPass:0}));
if(audit.duplicateIds.length)process.exitCode=1;

const sha=s=>createHash('sha256').update(s).digest('hex');
const operationsItems=BANK.filter(q=>q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Operaciones').map(q=>({...q,mode:'simulacro'}));
const operationsIndex=stimulusIdentityIndex({checkout:report.checkout,version:'active-simulacro-operations-v3',items:operationsItems});
if(!operationsItems.length||new Set(operationsItems.map(q=>q.id)).size!==operationsItems.length)throw Error('Invalid MAT-ARIT-01 index');
writeFileSync('reports/phuma-pair-operations-index.json',JSON.stringify({
 schema:1,repository:'c2melendez/academia-paa-phuma',scope:'MAT-ARIT-01',
 checkout:report.checkout,identity_revision:operationsIndex.identity_revision,
 version:operationsIndex.version,status:'SCREEN_ONLY',records:operationsIndex.records,
 duplicate_groups:operationsIndex.duplicate_groups,distinct_stimuli:operationsIndex.distinct_stimuli,new_pass:0,
 limitations:'Per-ID fingerprints only, including separate visual and structural hashes; no prompt, option, key or semantic PASS.'
},null,2)+'\n');
console.log('PHUMA_PAIR_OPERATIONS '+JSON.stringify({records:operationsIndex.records.length,checkout:report.checkout,identity_revision:operationsIndex.identity_revision}));

const ledgerUrl=new URL('../qa/certification/verified-checks.json',import.meta.url);
const ledgerBytes=readFileSync(ledgerUrl);
const ledger=JSON.parse(ledgerBytes.toString('utf8'));
const criterionDependency=criterionDependencySnapshot();
const snapshot={checkout,dependencies:checkDependencies(),ledger:sha(ledgerBytes),criterion_dependencies:criterionDependency.sha256};
const observeSnapshot=()=>({checkout:checkoutNow(),dependencies:checkDependencies(),ledger:sha(readFileSync(ledgerUrl)),
 criterion_dependencies:criterionDependencySnapshot().sha256});
if(ledger.schema!==1)throw Error('Unsupported evidence ledger');
// The current dossier and batch consumers must use the source-reviewed
// partition, not the historical index's successful-looking receipt shape.
const continuity=reviewNumericReceiptSources(buildIndex(BANK,audit,ledger.receipts,snapshot.dependencies),ledger.receipts);
continuity.checkout=report.checkout;
continuity.adjudication=projectDossiers(continuity,BANK,ledger.receipts,snapshot.dependencies);
const criterionPolicy=criterionDependencyPolicy(criterionDependency);
const criterionOptions={dependencies:snapshot.dependencies,...criterionPolicy,source_receipts:[...ledger.receipts,
 ...reviewedDossierSources(continuity.entries,continuity.adjudication)]};
const criterionEntries=attachCriterionEvidence(continuity.entries,BANK,criterionOptions);
continuity.criterion_dependency_snapshot=criterionDependency;
continuity.criterion_evidence_index=criterionEntries;
continuity.criterion_evidence_summary={
 inventory:criterionEntries.length,
 criteria_per_id:8,
 source_bound:criterionEntries.reduce((n,e)=>n+Object.values(e.criterion_evidence).filter(x=>x.source_status==='BOUND_7.11').length,0),
 source_unbound:criterionEntries.reduce((n,e)=>n+Object.values(e.criterion_evidence).filter(x=>x.source_status!=='BOUND_7.11').length,0),
 dependency_policy_complete:criterionDependency.graph_complete,
 dependency_policy_mode:criterionDependency.policy_mode,
 new_pass:0
};
// Keep the current continuity attempt separate from the immutable historical
// criterion index. The latter is an input to STEM-05 comparison only.
const previousPath='reports/phuma-certification-continuity.json';
const previous=existsSync(previousPath)?JSON.parse(readFileSync(previousPath,'utf8')):null;
const criterionBaselinePath='reports/stem05-reviewed-baseline.json';
const criterionBaseline=existsSync(criterionBaselinePath)?JSON.parse(readFileSync(criterionBaselinePath,'utf8')):null;
continuity.criterion_impact_baseline=planAgainstReviewedIndex(criterionEntries,criterionBaseline,criterionOptions);
continuity.production_batches=simBatches(continuity,continuity.adjudication,BANK,
 continuity.criterion_impact_baseline.status==='RECOVER_BASELINE'?null:continuity.criterion_impact_baseline,receipt=>{continuity.stem11=receipt});
const paaStimulusIndexes=buildPaaStimulusIndexes({checkout:report.checkout,questionBank:BANK,gameBank:GAME_BANK});
writeFileSync('reports/phuma-pair-stimulus-index.json',JSON.stringify(paaStimulusIndexes,null,2)+'\n');
continuity.stimulus_index_summary={authority:paaStimulusIndexes.question_bank.authority,records:paaStimulusIndexes.question_bank.records.length,
 distinct_stimuli:paaStimulusIndexes.question_bank.distinct_stimuli,duplicate_groups:paaStimulusIndexes.question_bank.duplicate_groups.length,new_pass:0};
continuity.game_stimulus_index_summary={authority:paaStimulusIndexes.game_bank.authority,records:paaStimulusIndexes.game_bank.records.length,
 distinct_stimuli:paaStimulusIndexes.game_bank.distinct_stimuli,duplicate_groups:paaStimulusIndexes.game_bank.duplicate_groups.length,new_pass:0};
// Resume the shared attempt from M0 17096566059. Local observations may
// extend a common history but cannot drop a claim or invent a new attempt.
const matrix=JSON.parse(readFileSync(new URL('../qa/certification/stem-adm-matrix-2026-12-16.json',import.meta.url)));
const shared=matrix.continuity_attempt;
const priorAttempt=previous?.continuity_attempt??shared;
if(shared.scope!=='ADM-PAA-BANK'||shared.checkout!==matrix.checkpoint.writer_source.checkout||
 priorAttempt.scope!==shared.scope||priorAttempt.attempt!==shared.attempt||
 (previous&&priorAttempt.checkout!==previous.checkout)||
 JSON.stringify(priorAttempt.history.slice(0,shared.history.length))!==JSON.stringify(shared.history)||
 priorAttempt.history.slice(shared.history.length).some(event=>event.event!=='OBSERVED'))
 throw Error('Mismatched native continuity attempt');
continuity.continuity_attempt=observeContinuity(priorAttempt,{checkout:report.checkout,
 branch:process.env.GITHUB_HEAD_REF||process.env.GITHUB_REF_NAME||'local'});
continuity.productivity=productivityReview(ledger.productivity_observations);
// The index pointer is a historical diagnostic, not the current dispatcher.
continuity.historical_next=continuity.next;
continuity.next=currentContinuityCursor(continuity.production_batches);
continuity.stem15=paceSelection(matrix.stem15_performance?.projection,continuity.entries,continuity.continuity_attempt,report.checkout);
continuity.policy='PHUMA_PAIR_V1_STEM05_06';
const cellStudy=recoverCurrentCellStudyCohort({includeBridge:true});
continuity.play_cell_provider=await observePlayCellProvider(fetch,cellStudy.records);
console.log('STEM_CELL_PROVIDER '+JSON.stringify(continuity.play_cell_provider));
const playRoot=process.env.ADM_PLAY_ROOT;
const playProfileReport=process.env.ADM_PLAY_PROFILE_REPORT||'reports/adm-cell-current-route.json';
if(playRoot&&existsSync(playProfileReport)){
 const routeReceipt=JSON.parse(readFileSync(playProfileReport,'utf8'));
 const readPlay=path=>readFileSync(join(playRoot,path));
 continuity.uni_profile_observation={authority:'OBSERVATION_ONLY_NO_PASS_NO_REUSE',profiles:tracePlayProfiles(routeReceipt,readPlay),new_pass:0};
}else{
 continuity.uni_profile_observation={status:'REVIEW',authority:'OBSERVATION_ONLY_NO_PASS_NO_REUSE',reason:'PLAY_UNI_PROFILE_RECEIPT_MISSING',new_pass:0};
}
console.log('STEM_UNI_PROFILE_OBSERVATION '+JSON.stringify(continuity.uni_profile_observation));
continuity.cell_study_recovery={
 authority:cellStudy.authority,
 counts:cellStudy.counts,
 records:cellStudy.records.map(({id,content_hash,previous_hash,next,pending,criteria,pc,publication})=>({
  id,content_hash,previous_hash,next,pending,
  ...(pc?{pc,oracle_status:criteria.B.oracle_status}:{}),
  ...(publication?{publication}:{}),
 })),
 new_pass:cellStudy.new_pass,
 publication_authorized:cellStudy.publication_authorized,
};
// Advisory registered-scope observation; historical publication readers remain unchanged.
continuity.native_segment_observation=observeNativeSegmentsIsolated([
 {scope:'MAT-ARIT-01',role:'estudio'},
 {scope:'MAT-ARIT-01',role:'simulacro'},
 {scope:'NATURALES-01',role:'simulacro'},
 {scope:'MATEMATICAS-01-PROPORCIONES',role:'estudio'},
 {scope:'MATEMATICAS-01-PROPORCIONES',role:'simulacro'},
 {scope:'MATEMATICAS-01-FRACCIONES',role:'estudio'},
 {scope:'MATEMATICAS-01-FRACCIONES',role:'simulacro'},
 {scope:'MATEMATICAS-01-PORCENTAJES',role:'estudio'},
 {scope:'MATEMATICAS-01-PORCENTAJES',role:'simulacro'}
]);
console.log('STEM_NATIVE_SEGMENTS '+JSON.stringify(continuity.native_segment_observation));
continuity.exclusive_exam=projectOperationsExamReview();
continuity.macro=macroCoverage(continuity.entries,capacity);
// Keep historical source evidence unchanged; reconcile the actual build separately.
if(existsSync(new URL('../dist/data/questionBank.js',import.meta.url))){
 const {BANK:liveBank}=await import('../dist/data/questionBank.js');
 const published=reconcileR128Publication(readActivation(),liveBank);
 const proportions=reconcileProportionsPublication(liveBank);
 const all=[...published.records,...proportions.records];if(new Set(all.map(r=>r.id)).size!==all.length)throw Error('duplicate native admission');
 continuity.published_native_admissions={authority:'NATIVE_PUBLISHED_SEMANTIC_ADMISSION',inventory:liveBank.length,activated:published.activated+proportions.activated,semantic_pass:published.semantic_pass+proportions.semantic_pass,records:all,by_scope:{Operaciones:published.semantic_pass,Proporciones:proportions.semantic_pass}};
 if(existsSync(new URL('../dist/data/contractualPublished.js',import.meta.url))){
  const build=await import('../dist/data/contractualPublished.js');
  // The current dedicated Study selector is a separate role projection, not
  // three extra admissions in the legacy bank. Keep this scope isolated.
  try{
   const {APPROVED_PROPORTIONS}=await import('../dist/data/approvedProportions.js');
   const study=projectProportionsStudy(APPROVED_PROPORTIONS);
   continuity.proportions_study_publication=reconcileProportionsStudyPages({original:APPROVED_PROPORTIONS,study,historical:proportions,legacyBank:liveBank,exclusiveBank:build.EXCLUSIVE_BANK});
   const {records,admissions,...summary}=continuity.proportions_study_publication;
   console.log('ADM_PROPORTIONS_STUDY_E1 '+JSON.stringify(summary));
  }catch(error){
   continuity.proportions_study_publication={authority:'NATIVE_PROPORTIONS_STUDY_E1_RECONCILIATION',status:'UNKNOWN',semantic_pass:null,reason:String(error.message),new_pass:0};
   console.log('ADM_PROPORTIONS_STUDY_E1_HELD '+JSON.stringify(continuity.proportions_study_publication));
  }
  const {observeCurrentCellPublication}=await import('./publish-cell-exclusive.mjs');
  continuity.exclusive_cell_publication=observeCurrentCellPublication(build);
  const oldBuild={...build,EXCLUSIVE_BANK:build.EXCLUSIVE_BANK.filter(q=>!q.id.startsWith('adm-simulacro-celula-')),EXCLUSIVE_ADMISSIONS:build.EXCLUSIVE_ADMISSIONS.filter(q=>!q.id.startsWith('adm-simulacro-celula-'))};
  const operations=exclusiveObservation(report.checkout,oldBuild);
  const cell=continuity.exclusive_cell_publication;
  const receipts=matrix.cells.find(c=>c.mechanism==='STEM-08')?.receipts;
  const {readCellC09PagesE1}=await import('../qa/certification/cell-c09-adjudication.mjs');
  continuity.productivity.cell_sim=cellPaceAction(cell,receipts?.cell_sim_pace,receipts?.cell_pages,readCellC09PagesE1(),receipts?.cell_pages_windows);
  continuity.next.sac=continuity.productivity.cell_sim;
  console.log("STEM_CELL_SAC "+JSON.stringify(continuity.next.sac));
  const cellRecords=cell.records.map(r=>{const q=build.EXCLUSIVE_BANK.find(x=>x.id===r.id),a=build.EXCLUSIVE_ADMISSIONS.find(x=>x.id===r.id);return {id:r.id,content_hash:r.content_hash,reviewed_content_hash:r.reviewed_content_hash,bank_role:r.bank_role,scope:{area:q.area,topic:q.topic,subtopic:q.subtopic,level:q.level},criteria_revision:r.criteria_revision,semantic_status:r.semantic_status,oracle_status:r.oracle_status,scores:Object.fromEntries([...'ABCDEFGH'].map(k=>[k,a.criteria[k].score])),publication:r.publication,teacher_status:r.teacher_status,empirical_status:r.empirical_status};});
  // Aggregate only exact scoped native observations; do not freeze the macro
  // cardinality to the two historical cohorts.
  continuity.exclusive_publication=combineExclusiveObservations(report.checkout,build,[
   {scope:'MAT-ARIT-01',area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',records:operations.records},
   {scope:'NATURALES-01',area:'naturales',topic:cellRecords[0]?.scope.topic,subtopic:'Célula',records:cellRecords}
  ],liveBank);
  console.log('STEM_EXCLUSIVE_MACRO '+JSON.stringify({checkout:report.checkout,inventory:continuity.exclusive_publication.inventory,semantic_pass:continuity.exclusive_publication.semantic_pass,contract_target:continuity.exclusive_publication.contract_target,by_scope:continuity.exclusive_publication.by_scope,pending:continuity.exclusive_publication.pending,identity_screen:continuity.exclusive_publication.identity_screen,new_pass:0}));
  console.log('ADM_CELL_E1_OBSERVATION '+JSON.stringify({checkout:report.checkout,inventory:cell.inventory,pending:cell.cell_pending,semantic_pass:cell.cell_semantic_pass,new_pass:0}));
  console.log('STEM_EXCLUSIVE_NATIVE_OBSERVATION '+JSON.stringify({checkout:report.checkout,inventory:continuity.exclusive_publication.inventory,semantic_pass:continuity.exclusive_publication.semantic_pass,full_exam_enabled:false,new_pass:0}));
 }
 if(existsSync(new URL('../dist/data/operationsStudyPublished.js',import.meta.url))){
  const {OPERATIONS_STUDY_PUBLISHED}=await import('../dist/data/operationsStudyPublished.js');
  continuity.study_publication=studyObservation(report.checkout,OPERATIONS_STUDY_PUBLISHED,published,continuity.exclusive_publication);
  const {records,held_ids,...summary}=continuity.study_publication;
  console.log('STEM_STUDY_SELECTOR_OBSERVATION '+JSON.stringify(summary));
 }
 continuity.macro.active_inventory=published.inventory;
 continuity.macro.published_semantic_pass=continuity.published_native_admissions.semantic_pass;
 continuity.macro.published_pending_admission=continuity.published_native_admissions.activated-continuity.published_native_admissions.semantic_pass;
 continuity.macro.published_capacity=publishedCapacity(liveBank,all);
 const pc=continuity.macro.published_capacity;
 console.log('ADM_R206_CAPACITY '+JSON.stringify({catalog_subtopics:pc.catalog_subtopics,study_target:pc.published.study_target,published:{inventory:pc.published.inventory,exam:pc.published.exam.map(({form_ids,...x})=>x),study_missing_at_least:pc.published.study_missing_at_least},native_certified_minimum:{inventory:pc.native_certified_minimum.inventory,exam:pc.native_certified_minimum.exam.map(({form_ids,...x})=>x),study_missing_at_least:pc.native_certified_minimum.study_missing_at_least}}));
 console.log('ADM_R191_NATIVE_PUBLICATION '+JSON.stringify({inventory:liveBank.length,semantic_pass:continuity.macro.published_semantic_pass,by_scope:continuity.published_native_admissions.by_scope}));
 console.log('ADM_R150_NATIVE_PUBLICATION '+JSON.stringify({authority:published.authority,active_inventory:published.inventory,activated:published.activated,semantic_pass:published.semantic_pass}));
}
// Do not advertise an actionable pointer before all native projections finish.
// A moved HEAD, changed ledger or changed check dependency invalidates this observation.
assertContinuitySnapshot(snapshot,observeSnapshot());
continuity.stem05=planStem05Review(checkout,[continuity]);
continuity.stem04=observeNativeM0(checkout);
continuity.stem03=planStem03Overlap(checkout,continuity.entries);
writeFileSync('reports/phuma-certification-continuity.json',JSON.stringify(continuity,null,2)+'\n');
console.log('STEM_CURRENT_CURSOR '+JSON.stringify({checkout:continuity.checkout,action:continuity.next.action,initial_ids:continuity.next.ids.length,initial_eligible_ids:continuity.next.initial_eligible_ids,remaining_native_ids:continuity.next.remaining_native_ids,native_productive_fronts:continuity.next.native_productive_fronts,native_front_gap:continuity.next.native_front_gap,eligible_writer_fronts:continuity.next.eligible_writer_fronts,initial_fronts:continuity.next.initial_fronts,deferred_writer_fronts:continuity.next.deferred_writer_fronts,new_pass:0}));
console.log('PHUMA_MACRO '+JSON.stringify({checkout:continuity.checkout,inventory:continuity.macro.inventory,approved_bank_target:continuity.macro.approved_bank_target,semantic_pass:continuity.macro.semantic_pass,review:continuity.macro.review,strata:continuity.macro.strata.length,unmapped_ids:continuity.macro.unmapped_ids}));
console.log('PHUMA_CERTIFICATION_CONTINUITY '+JSON.stringify({checkout:continuity.checkout,counts:continuity.counts,next:continuity.next}));
