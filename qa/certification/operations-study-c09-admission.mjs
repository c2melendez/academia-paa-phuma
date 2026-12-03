// Native Study successor: historical root stays readable; new role segment
// contributes exactly 45 distinct reviewed IDs. No published PASS without E1.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {reviewExecutedStudy} from './operations-study-c09-executed-review.mjs';
import {readNativeAdmissionSegment} from './native-admission-segment.mjs';
import {activateReviewedR128,readActivation,reconcileR128Publication} from './r128-admission.mjs';
import {prepareExclusivePublication} from './exclusive-operations-admission.mjs';
import {BANK} from '../../data/questionBank.js';
import {stimulusKey} from '../../src/certification/identity.js';
import {assembleFreshStudy,measureFiveSessions} from '../../src/certification/freshExam.js';
import {digest} from './incremental-index.mjs';
const need=(v,m)=>{if(!v)throw Error(m)};
const read=p=>readFileSync(new URL('../../'+p,import.meta.url));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const pins=['qa/certification/operations-study-c09-executed-review.mjs','qa/certification/evidence/ADM-MAT-ARIT-01-estudio-C09-executed-review.json','tests/adm-operations-study-c09-executed-review.test.js'];
export function prepareStudyC09Publication({admission=readNativeAdmissionSegment('MAT-ARIT-01','estudio'),reader=read}={}){
 const a=admission,s=a.review;
 need(a.schema===1&&a.authority==='NATIVE_STUDY_C09_ACTIVATION_PENDING_PUBLICATION'&&a.repository==='c2melendez/academia-paa-phuma'&&a.scope==='MAT-ARIT-01'&&a.criteria_revision==='7.10'&&a.new_pass===0,'Study admission authority');
 need(s.checkout==='4596b8b43f566c2d3fa979d178d3fd15330b2587'&&s.run===47056031433&&s.validate_job===144079499711&&s.validate_conclusion==='success'&&s.tests===194,'Study review provenance');
 need(Object.keys(s.git_blob_dependencies).sort().join('|')===pins.slice().sort().join('|'),'review pin coverage');
 for(const p of pins)need(blob(reader(p))===s.git_blob_dependencies[p],'stale Study review '+p);
 need(a.base_ledger?.path==='qa/certification/verified-checks.json'&&blob(reader(a.base_ledger.path))===a.base_ledger.git_blob,'Study base ledger provenance');
 const review=reviewExecutedStudy({reader}),byId=new Map(a.records.map(r=>[r.id,r]));
 need(a.records.length===45&&byId.size===45,'Study decision cohort');
 const successors=review.records.map(r=>{
  const d=byId.get(r.id);need(d&&d.reviewed_content_hash===r.reviewed_content_hash&&d.decision==='ACTIVATION_APPROVED_PENDING_PUBLICATION'&&d.bank_role==='estudio'&&d.oracle_status==='VERIFIED'&&d.teacher_status==='PENDING'&&d.empirical_status==='NOT_RUN'&&r.decision==='SUBMIT_NATIVE_ADJUDICATION'&&r.oracle_status==='VERIFIED'&&digest(r.live)===r.content_hash,'Study decision identity '+r.id);return r;
 });
 const historical=activateReviewedR128(readActivation()).map(r=>r.live),legacy=[...BANK,...historical];
 const native=reconcileR128Publication(readActivation(),legacy);
 need(native.semantic_pass===150,'historical Study authority');
 const keep=historical.filter(q=>Number(q.id.split('-').at(-1))<7),held=historical.filter(q=>!keep.includes(q));
 need(keep.length===105&&held.length===45,'historical Study partition');
 const exam=prepareExclusivePublication();need(exam.semantic_pass===24,'exclusive Sim admission');
 const forbiddenIds=new Set([...legacy,...exam.bank].map(q=>q.id)),forbiddenStimuli=new Set([...legacy,...exam.bank].map(stimulusKey));
 for(const r of successors){need(!forbiddenIds.has(r.id)&&!forbiddenStimuli.has(stimulusKey(r.live))&&r.live.bankRole==='estudio'&&!r.live.candidateOnly&&!r.live.reviewStatus,'successor overlap '+r.id);forbiddenIds.add(r.id);forbiddenStimuli.add(stimulusKey(r.live));}
 const bank=[...keep,...successors.map(r=>r.live)],levels=['basico','intermedio','avanzado'];
 const capacity=levels.map(level=>{
  const scope={area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level},pool=bank.filter(q=>q.level===level);
  const objectives=Object.fromEntries(['OP-01','OP-02','OP-03','OP-04'].map(o=>[o,pool.filter(q=>q.objective===o).length]));
  need(JSON.stringify(objectives)===JSON.stringify({'OP-01':35,'OP-02':5,'OP-03':5,'OP-04':5}),'Study coverage quota');
  const m=measureFiveSessions(pool,(b,h)=>assembleFreshStudy(b,scope,h,()=>0.5));
  need(m.complete&&m.distinct===50&&m.forms.length===5&&m.forms.every(f=>f.length===10),'Study capacity');
  return {level,objectives,forms:m.forms.length,distinct:m.distinct};
 });
 const admissions=reconcileStudyC09Publication(successors,a.publication,reader);
 const publishedById=new Map(admissions.map(r=>[r.id,r]));
 return {authority:admissions.length?'NATIVE_STUDY_C09_PROJECTION_PUBLISHED':'NATIVE_STUDY_C09_PROJECTION_PENDING_PUBLICATION',bank,capacity,retained:keep.map(q=>({id:q.id,content_hash:digest(q)})),held:held.map(q=>({id:q.id,content_hash:digest(q)})),successors:successors.map(r=>({id:r.id,reviewed_content_hash:r.reviewed_content_hash,content_hash:r.content_hash,bank_role:'estudio',oracle_status:'VERIFIED',semantic_status:publishedById.has(r.id)?'PASS_SEMANTIC':'REVIEW'})),admissions,historical_admissions:150,active_study_semantic_pass:keep.length+admissions.length,successor_semantic_pass:admissions.length,new_pass:0};
}
// Native publication uses the same exact-checkout evidence rule as Sim.
// Tests may exercise this function, but an actual receipt is only written
// after observing successful push CI and Render LIVE for the same commit.
export function reconcileStudyC09Publication(items,p,reader=read){
 if(p===null)return [];
 need(p?.authority==='E1_NATIVE_STUDY_C09_PUBLICATION'&&p.repository==='c2melendez/academia-paa-phuma'&&/^[a-f0-9]{40}$/.test(p.checkout??'')&&p.ci?.checkout===p.checkout&&p.ci.event==='push'&&p.ci.conclusion==='success'&&Number.isSafeInteger(p.ci.run)&&p.ci.run>0&&Number.isSafeInteger(p.ci.validate_job)&&p.ci.validate_job>0&&Number.isSafeInteger(p.ci.browser_job)&&p.ci.browser_job>0&&p.render?.checkout===p.checkout&&p.render.status==='live'&&/^dep-[a-z0-9]+$/.test(p.render.id??''),'Invalid Study publication provenance');
 const required=[...pins,'qa/certification/operations-study-c09-admission.mjs','qa/certification/native-admission-segment.mjs','scripts/publish-study-c09.mjs','scripts/audit-operations-study-c09-publication.mjs','package.json','scripts/build-current.mjs','scripts/publish-r128.mjs','src/main.js','src/feedback.js','src/certification/identity.js','src/certification/freshExam.js'];
 need(Object.keys(p.git_blob_dependencies??{}).sort().join('|')===required.slice().sort().join('|'),'Incomplete Study publication dependencies');
 for(const path of required)need(blob(reader(path))===p.git_blob_dependencies[path],'Stale Study publication dependency '+path);
 need(items.length===45&&Array.isArray(p.records)&&p.records.length===45&&new Set(p.records.map(r=>r.id)).size===45,'Incomplete Study published cohort');
 const observed=new Map(p.records.map(r=>[r.id,r]));
 return items.map(r=>{
  const o=observed.get(r.id);
  need(o&&o.content_hash===r.content_hash&&o.level===r.live.level&&o.bank_role==='estudio'&&o.study_paths===1&&o.fixture_only===false&&r.oracle_status==='VERIFIED'&&[...'ABCDEFGH'].every(k=>r.criteria[k]?.status==='ASSESSED_SUFFICIENT'&&r.criteria[k].score>=3&&r.criteria[k].score<=4),'Study published identity or adjudication mismatch '+r.id);
  return {id:r.id,content_hash:r.content_hash,bank_role:'estudio',semantic_status:'PASS_SEMANTIC',oracle_status:'VERIFIED',criteria:r.criteria,teacher_status:r.teacher_status,empirical_status:r.empirical_status,publication:{checkout:p.checkout,ci_run:p.ci.run,render_deploy:p.render.id}};
 });
}
