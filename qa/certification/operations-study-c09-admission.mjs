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
 // A future production receipt is a separate exact adjudication. Fail closed
 // rather than silently interpret an unknown receipt schema.
 need(a.publication===null,'Study publication receipt requires explicit reconciliation');
 return {authority:'NATIVE_STUDY_C09_PROJECTION_PENDING_PUBLICATION',bank,capacity,retained:keep.map(q=>({id:q.id,content_hash:digest(q)})),held:held.map(q=>({id:q.id,content_hash:digest(q)})),successors:successors.map(r=>({id:r.id,reviewed_content_hash:r.reviewed_content_hash,content_hash:r.content_hash,bank_role:'estudio',oracle_status:'VERIFIED',semantic_status:'REVIEW'})),historical_admissions:150,new_pass:0};
}
