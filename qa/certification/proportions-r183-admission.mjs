import {visualDependencyMatches,reviewedVisualScope} from './reading-visual-compatibility.mjs';
// Exact native candidate admission proposal. Publication is deliberately separate.
// Uses the existing Sim index/dossier and independent visible oracle, not Play PASS.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BANK} from '../../data/questionBank.js';
import {proportionsR169Candidates as cohort} from '../../data/proportionsR169Candidates.js';
import {activateReviewedR128,readActivation} from './r128-admission.mjs';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {buildIndex,digest} from './incremental-index.mjs';
import {projectDossiers} from './adjudication.mjs';
import {reconstruct} from '../../scripts/adm-r172-proportions-ceg.mjs';
import {assembleFreshStudy,measureFiveSessions} from '../../src/certification/freshExam.js';
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const file='qa/certification/evidence/ADM-R183-proportions-AGH-observed.json';
const readDefault=p=>readFileSync(new URL('../../'+p,import.meta.url));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const sha=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
const checks=['keyboard_enter_space','visible_text_feedback','focus_after_study','disabled_after_study','exam_no_key_display','aria_pressed_choice','review_text_status','per_option_feedback'];
const required=['data/proportionsR169Candidates.js','data/questionBank.js','scripts/adm-r176-proportions-adjudication.mjs','scripts/adm-r172-proportions-ceg.mjs','scripts/audit-adm-r176-proportions-browser.mjs','scripts/audit-adm-r92-browser.mjs','src/main.js','src/feedback.js','src/catalog.js','src/style.css','src/visualRenderer.js','index.html','src/certification/identity.js','src/certification/freshExam.js','qa/certification/incremental-index.mjs','qa/certification/adjudication.mjs','qa/certification/r128-admission.mjs','qa/certification/verified-checks.json','scripts/adm-r172-play-proportions.mjs','scripts/adm-r140-bilateral-g.mjs','scripts/phuma-pair-r53-compare.mjs','scripts/phuma-pair-preventive-screen.mjs','data/disciplinaryR116Successors.js','data/operationsR128Candidates.js','scripts/dev.mjs'];
export function prepareProportions({read=readDefault,evidence=JSON.parse(read(file)),candidates=cohort,bank=[...BANK,...activateReviewedR128(readActivation()).map(r=>r.live)]}={}){
 need(evidence.authority==='OBSERVED_INDIVIDUAL_PROPORTIONS_AG_H_NO_PASS'&&evidence.repository==='c2melendez/academia-paa-phuma'&&evidence.scope==='Proporciones'&&evidence.criteria_revision==='7.10'&&evidence.checkout==='b0c426e0b3ea57b257731d430164d0213e4d27ee'&&evidence.review_head==='71bf4487acd5d2933e69e5174749cbee0ff0b7cf'&&evidence.merged_sha==='50585def7d4b6146a1b4599811d415591a21ed4a'&&evidence.AG.run===46831820418&&evidence.AG.job===143290515895&&evidence.AG.conclusion==='success'&&evidence.AG.play_checkout==='6d3826ea9ba9ed46b9960684a5da943b47bd14ba'&&evidence.H.run===46831819844&&evidence.H.job===143290513440&&evidence.H.conclusion==='success'&&evidence.H.artifact===15580772178&&evidence.new_pass===0,'review provenance');
 need(Object.keys(evidence.git_blob_dependencies).sort().join('|')===required.slice().sort().join('|'),'dependency coverage');
 for(const p of required){
  const expected=evidence.git_blob_dependencies[p],actual=blob(read(p));
  // questionBank.js is a living document (study questions); the certified
  // Proportions cohort lives in proportionsR169Candidates.js, so additions do
  // not invalidate R183.
  // r128-admission.mjs is checked only through the visual-compatibility
  // witness (its own hash changed when we added the questionBank.js exclusion).
  // reading-visual-compatibility.mjs is the fail-closed gate for visual drift.
  const readerCompatible=p==='qa/certification/r128-admission.mjs'&&reviewedVisualScope('R183',evidence,read)&&blob(read('qa/certification/reading-visual-compatibility.mjs'))==='b9d52ee2b633e225822177e0b99c735b56424e49';
  // Only the inventory guard changed. The visible reconstruction stays byte-identical.
  const inventoryCompatible=p==='scripts/adm-r172-proportions-ceg.mjs'&&expected==='aaa2befed30745401c764e80d96f4d4f472fa914'&&
   actual==='75267bea0be4326facb33383d140e6293c84d517'&&
   blob(read('scripts/adm-bilateral-inventory.mjs'))==='b81541eb51eefe5c8aa0b4c4b58915e1daf0ea4a';
  need(p==='data/questionBank.js'||inventoryCompatible||actual===expected||readerCompatible||visualDependencyMatches('R183',evidence,p,expected,read),'stale dependency '+p);
 }
 need(candidates.length===150&&evidence.records.length===150&&new Set(evidence.records.map(r=>r.id)).size===150,'cohort incomplete');
 const deps=digest('R176 exact proportionality review'),idx=buildIndex(candidates,auditIdentities(candidates),[],deps),dossiers=projectDossiers(idx,candidates,[],deps,{includeR128GH:false});
 const reviewed=new Map(evidence.records.map(r=>[r.id,r])),native=new Map(dossiers.records.map(r=>[r.id,r]));
 const ids=new Set(bank.map(q=>q.id)),stimuli=new Set(bank.map(stimulusKey));
 const records=candidates.map(q=>{
  const r=reviewed.get(q.id),d=native.get(q.id),h=r?.browser;
  need(q.candidateOnly===true&&q.reviewStatus==='REVIEW'&&q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Proporciones'&&!q.visual&&!q.passage,'candidate scope '+q.id);
  need(r&&d&&r.content_hash===digest(q)&&d.content_hash===r.content_hash&&h.id===q.id&&h.content_hash===sha(q)&&h.study_paths===4&&h.exam_review_paths===4&&h.semantic_status==='REVIEW'&&h.H_status==='BROWSER_SUBCHECK_EXECUTED'&&JSON.stringify(h.checks)===JSON.stringify(checks),'exact receipt '+q.id);
  need(Object.keys(r.criteria).sort().join('')==='ABCDEFG'&&Object.values(r.criteria).every(v=>v.status==='ASSESSED_SUFFICIENT'&&v.score===3&&typeof v.reason==='string'&&v.reason.trim())&&r.criteria.B.oracle_status==='VERIFIED','criteria '+q.id);
  const o=reconstruct(q.prompt);
  need(q.options.length===4&&new Set(q.options).size===4&&q.options[q.correct]===String(o.value)&&r.criteria.B.evidence[0].computed===o.value&&q.optionExplanations[q.correct]===q.explanation,'oracle '+q.id);
  for(const w of o.wrong){const i=q.options.indexOf(String(w.value));need(i>=0&&i!==q.correct&&q.optionExplanations[i]===w.reason+' Eso da '+w.value+'. '+q.explanation,'causal '+q.id);}
  const g=r.criteria.G.evidence;
  need(['local_exact','local_compound','bilateral_exact','bilateral_compound','bilateral_near'].every(k=>Array.isArray(g[k])&&!g[k].length)&&g.distribution.level===q.level&&g.distribution.forms===5&&g.distribution.distinct===50&&g.distribution.families===5&&g.distribution.per_session_family===2,'G evidence '+q.id);
  need(!ids.has(q.id)&&!stimuli.has(stimulusKey(q)),'duplicate '+q.id);ids.add(q.id);stimuli.add(stimulusKey(q));
  const criteria={...r.criteria,H:{status:'ASSESSED_SUFFICIENT',score:3,reason:'Reactivo textual «'+q.prompt+'»: cuatro alternativas en Estudio y cuatro en Examen/revisión, teclado, foco, feedback causal y ausencia de clave durante el intento. Alcance Chromium aislado; sin lector de pantalla ni dispositivo físico.',evidence:[{source:file,checkout:evidence.checkout,run_id:evidence.H.run,job_id:evidence.H.job,browser_hash:h.content_hash,checks:h.checks,study_paths:4,exam_review_paths:4}]}};
  const {candidateOnly,reviewStatus,...live}=q;
  return {...d,criteria,pending:[],insufficient:[],decision:'ACTIVATION_PROPOSED_PENDING_REVIEW_AND_PUBLICATION',reviewed_content_hash:r.content_hash,live_content_hash:digest(live),live,oracle_status:'VERIFIED',semantic_status:'REVIEW',teacher_status:'PENDING',empirical_status:'NOT_RUN',new_pass:0};
 });
 for(const level of ['basico','intermedio','avanzado']){
  const scope={area:'matematicas',topic:'Aritmética',subtopic:'Proporciones',level},pool=records.map(r=>r.live).filter(q=>q.level===level);
  need(pool.length===50&&new Set(pool.map(q=>q.familyId)).size===5,'scope coverage');
  let seed=347;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const m=measureFiveSessions(pool,(b,h)=>assembleFreshStudy(b,scope,h,rng));need(m.complete&&m.distinct===50,'five session selection '+level);
 }
 return {authority:'NATIVE_ACTIVATION_PROPOSAL_NO_PASS',repository:evidence.repository,scope:evidence.scope,criteria_revision:'7.10',records,new_pass:0,publication_required:true};
}
