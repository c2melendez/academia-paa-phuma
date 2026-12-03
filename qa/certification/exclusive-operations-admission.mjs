// Separate semantic review, controlled bank publication and full exam activation.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {operationsExamCandidates} from '../../data/operationsExamCandidates.js';
import {projectOperationsExamReview} from './operations-exam-review.mjs';
import {digest} from './incremental-index.mjs';
import {allocateExclusiveSubtopic} from '../../src/certification/exclusiveSubtopic.js';
import {BANK} from '../../data/questionBank.js';
import {stimulusKey} from '../../src/certification/identity.js';
const need=(x,m)=>{if(!x)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex'),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const root=new URL('../../',import.meta.url),read=p=>readFileSync(new URL(p,root));
const ref='qa/certification/evidence/ADM-OPERATIONS-exclusive-route-receipt.json';
const contract=JSON.parse(read('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json'));
const paths=['scripts/publish-contractual.mjs','scripts/audit-exclusive-controller-browser.mjs','src/certification/exclusiveController.js','src/certification/exclusiveView.js','src/certification/contractualExam.js','src/main.js','scripts/publish-scoring.mjs','scripts/adm-operations-r5-exclusivity.mjs','scripts/adm-operations-r5-play-export.mjs','data/operationsExamCandidates.js'];
export function reviewExclusiveOperations({bank=operationsExamCandidates,receipt=JSON.parse(read(ref)),reader=read}={}){
 need(receipt.authority==='EXECUTED_EXCLUSIVE_COMPONENT_AND_R5_SCREEN_NO_PASS'&&receipt.new_pass===0,'Invalid receipt authority');
 const b=receipt.browser,g=receipt.bilateral;
 need(b.checkout==='b11ec322a7d4a272ea9f1697fd80a1c01e7e8aee'&&b.run===47036815352&&b.job===144014979483&&b.conclusion==='success'&&b.fixture_only===true&&b.forms===15&&b.fillers===1776,'Invalid H provenance');
 need(g.checkout===b.checkout&&g.play_checkout==='e839225b0e525dec5263496b4afd9d66e6c99278'&&g.run===47036815353&&g.job===144014979692&&g.conclusion==='success'&&g.counts.games===450&&g.counts.study===150&&g.counts.sim_candidates===24&&g.counts.review===46,'Invalid G provenance');
 for(const k of ['game_study','game_sim','study_sim','repaso_study','repaso_sim','transfer_game'])need(g.summary[k]?.exact===0&&g.summary[k]?.compound===0&&g.summary[k]?.near===0,'Identity signal '+k);
 need(Object.keys(receipt.git_blob_dependencies).length===paths.length,'Incomplete H dependencies');
 for(const p of paths)need(blob(reader(p))===receipt.git_blob_dependencies[p],'Stale H/G dependency '+p);
 const historical=projectOperationsExamReview(bank),byId=new Map(b.records.map(r=>[r.id,r])),qById=new Map(bank.map(q=>[q.id,q]));
 need(byId.size===24&&b.records.length===24,'Incomplete H cohort');
 const excludedIds=new Set(BANK.map(q=>q.id)),excludedStimuli=new Set(BANK.map(stimulusKey)),seen=new Set();
 const records=historical.records.map(d=>{
  const q=qById.get(d.id),h=byId.get(d.id);
  need(h&&h.visible_sha===sha(JSON.stringify(q))&&h.fixture_only===true&&h.level===q.level&&Number.isInteger(h.form)&&h.form>=0&&h.form<5&&Number.isInteger(h.answer)&&h.answer>=0&&h.answer<4,'H identity mismatch '+d.id);
  const {candidateOnly,reviewStatus,semantic_status,...live}=q;
  need(!excludedIds.has(q.id)&&!excludedStimuli.has(stimulusKey(q))&&!seen.has(stimulusKey(q)),'Identity conflict '+q.id);seen.add(stimulusKey(q));
  const criteria={...d.criteria,H:{status:'ASSESSED_SUFFICIENT',score:3,reason:'Exact item rendered and answered through the actual exclusive controller, persisted and resumed, result and deferred feedback verified by component and prior individual review. Other form items were isolated QA fixtures; full production capacity remains unverified.',evidence:[...d.criteria.H.evidence,{ref,checkout:b.checkout,run:b.run,job:b.job,hash:h.visible_sha,form:h.form,fixture_scope:true}]}};
  need([...'ABCDEFGH'].every(k=>criteria[k].status==='ASSESSED_SUFFICIENT'&&criteria[k].score>=3&&criteria[k].score<=4)&&criteria.B.oracle_status==='VERIFIED','Incomplete individual dossier '+q.id);
  return {id:q.id,bank_role:'simulacro',level:q.level,criteria_revision:'7.10',reviewed_content_hash:d.content_hash,content_hash:digest(live),live,criteria,oracle_status:'VERIFIED',semantic_status:'REVIEW',decision:'SUBMIT_NATIVE_ADJUDICATION',teacher_status:'PENDING',empirical_status:'NOT_RUN'};
 });
 for(const level of contract.levels){const a=contract.areas.find(a=>a.id==='matematicas'),s=a.subtopics.find(s=>s.subtopic==='Operaciones'),qs=records.filter(r=>r.level===level).map(r=>r.live),m=new Map(qs.map(q=>[q.id,JSON.stringify(q)]));need(allocateExclusiveSubtopic(qs,{...s,area:a.id,level},{admitted:m}).distinct===8,'Subtopic quota');}
 return {authority:'NATIVE_EXCLUSIVE_REVIEW_COMPLETE_PENDING_PUBLICATION',records,new_pass:0,scope:'MAT-ARIT-01'};
}

export function prepareExclusivePublication({admission=JSON.parse(read('qa/certification/verified-checks.json')).exclusive_admissions,bank=operationsExamCandidates,receipt=JSON.parse(read(ref)),reader=read}={}){
 const reviewed=reviewExclusiveOperations({bank,receipt,reader});
 need(admission?.schema===1&&admission.authority==='NATIVE_EXCLUSIVE_ACTIVATION_PENDING_PUBLICATION'&&admission.repository==='c2melendez/academia-paa-phuma'&&admission.scope==='MAT-ARIT-01'&&admission.criteria_revision==='7.10'&&admission.new_pass===0,'Admission authority');
 need(blob(reader('qa/certification/operations-exam-individual-review.json'))===admission.source_review_blob&&blob(reader(ref))===admission.source_h_blob,'Admission source drift');
 need(admission.records.length===24&&new Set(admission.records.map(r=>r.id)).size===24,'Incomplete decisions');
 const byId=new Map(admission.records.map(r=>[r.id,r])),items=reviewed.records.map(r=>{
  const d=byId.get(r.id),q=bank.find(q=>q.id===r.id);
  need(d&&d.decision==='ACTIVATION_APPROVED_PENDING_PUBLICATION'&&d.bank_role==='simulacro'&&d.reviewed_visible_hash===sha(JSON.stringify(q))&&d.oracle_status==='VERIFIED'&&d.teacher_status==='PENDING'&&d.empirical_status==='NOT_RUN','Invalid individual decision '+r.id);
  return r;
 });
 // No final semantic receipt yet. The reviewed partial bank may be projected
 // without eligibility; the complete selector must still require 1800 PASS.
 return {authority:'NATIVE_EXCLUSIVE_PARTIAL_PUBLICATION_PENDING',bank:items.map(r=>r.live),admissions:[],records:items,semantic_pass:0,full_exam_enabled:false};
}
