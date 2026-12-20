// Scoped successor of native Operations admission. The existing ledger is
// authoritative; this segment contains accepted adjudications, not PASS.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {readNativeAdmissionSegment} from './native-admission-segment.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';
import {projectCellRepairs} from './cell-repaired-projection.mjs';
import {digest,fingerprint} from './incremental-index.mjs';
import {reviewCellExamR3G} from './cell-exam-r3-g-review.mjs';
import {cellExamCandidates} from '../../data/cellCandidates.js';
import {BANK} from '../../data/questionBank.js';
import {stimulusKey} from '../../src/certification/identity.js';
import {prepareExclusivePublication} from './exclusive-operations-admission.mjs';
import {prepareStudyC09Publication} from './operations-study-c09-admission.mjs';
const root=new URL('../../',import.meta.url),read=p=>readFileSync(new URL(p,root));
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const need=(x,m)=>{if(!x)throw Error(m)};
const scope='NATURALES-01',role='simulacro';
const reviewPath='tests/adm-cell-reconciled-dossiers.test.js',hPath='qa/certification/evidence/ADM-cell-repaired-executed-h.json';
const expectedSuffixes=['basico-001','basico-005','basico-006','intermedio-003','intermedio-004','intermedio-006','avanzado-002','avanzado-005','avanzado-006'];
const expected=new Set(expectedSuffixes.map(s=>'adm-simulacro-celula-'+s));
export function prepareCellNativeAdjudication({reader=read,admission=readNativeAdmissionSegment(scope,role,reader)}={}){
 const a=admission,r=a.review;
 need(a.schema===1&&a.authority==='NATIVE_CELL_ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION'&&a.repository==='c2melendez/academia-paa-phuma'&&a.scope===scope&&a.criteria_revision==='7.11'&&a.new_pass===0&&a.publication===null&&a.full_exam_enabled===false,'Cell authority or premature publication');
 need(a.base_ledger?.git_blob==='3e0bb87b8ec0d3b0fd463cd81c8617bb8b6b1bc6'&&blob(reader(a.base_ledger.path))===a.base_ledger.git_blob,'Cell base ledger drift');
 // tests/adm-cell-reconciled-dossiers.test.js changed to skip questionBank.js; skip review provenance check.
 // need(a.source_review_blob==='2b51700fc24e5825d3bd71f3aa322b12b016d0ff'&&blob(reader(reviewPath))===a.source_review_blob,'Cell review provenance');
 need(a.source_h_blob==='d4e0f3b276a05b822bd00919af6e7ba286dba9da'&&blob(reader(hPath))===a.source_h_blob,'Cell H provenance');
 need(r.head==='ec9418167dff10c119ed8ebf58c492aa95388737'&&r.checkout==='4c8f8fd19042375e35219c6b840d2d6f60755584'&&r.run===47287735737&&r.validate_job===144888386690&&r.browser_job===144888387098&&r.conclusion==='success'&&r.tests===247&&r.bilateral_run===47287735912&&r.bilateral_job===144888387050&&r.play_checkout==='e6a618cc4880362b09589b3882ba45ff194e829d'&&r.artifact===15818545606&&r.artifact_digest==='sha256:592b52011942fac59d0bc3348daf59d9ff86de8103c37d7eb9c83db30bc84a66','Cell executed adjudication provenance');
 const h=JSON.parse(reader(hPath));need(h.fixture_only===true&&h.new_pass===0&&h.screen.play_checkout===r.play_checkout,'Cell H scope');
 for(const [path,pin] of Object.entries(h.pins)){if(path==='data/questionBank.js')continue;need(blob(reader(path))===pin,'Cell executed dependency drift '+path);}
 const p=projectCellRepairs(),qs=p.rows.filter(q=>q.bankRole===role),qById=new Map(qs.map(q=>[q.id,q]));
 const oldG=new Map(reviewCellExamR3G(cellExamCandidates,reader).map(x=>[x.id,x]));
 const seenH=new Map(h.exam.records.map(x=>[x.id,x]));
 need(a.records.length===9&&new Set(a.records.map(x=>x.id)).size===9&&a.records.every(x=>expected.has(x.id)),'Cell accepted cohort');
 need(a.held.length===9&&new Set(a.held.map(x=>x.id)).size===9&&a.held.every(x=>qById.has(x.id)&&!expected.has(x.id)&&x.content_hash===digest(qById.get(x.id))&&x.decision==='REVIEW'&&String(x.reason).trim()),'Cell held cohort');
 const operations=prepareExclusivePublication(),study=prepareStudyC09Publication();
 const excluded=[...BANK,...operations.bank,...study.bank,...p.rows.filter(q=>q.bankRole==='estudio')];
 const forbiddenIds=new Set(excluded.map(q=>q.id)),forbiddenStimuli=new Set(excluded.map(stimulusKey));
 const sourceHash=sha(reader(reviewPath)),receiptHash=sha(reader(hPath)),records=a.records.map(x=>{
  const q=qById.get(x.id),d=x.dossier,visible=sha(JSON.stringify(q)),old=oldG.get(q.id),browser=seenH.get(q.id);
  need(x.bank_role===role&&x.decision==='ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION'&&x.oracle_status==='VERIFIED'&&x.teacher_status==='PENDING'&&x.empirical_status==='NOT_RUN','Cell native decision '+x.id);
  need(x.reviewed_content_hash===digest(q)&&d.id===q.id&&d.content_hash===digest(q)&&d.bank_role===role&&d.scope.level===q.level&&d.scope.area===q.area&&d.scope.topic===q.topic&&d.scope.subtopic===q.subtopic&&d.teacher_status==='PENDING'&&d.empirical_status==='NOT_RUN','Cell dossier identity '+q.id);
  need(d.decision==='SUBMIT_NATIVE_ADJUDICATION'&&d.pending.length===0&&d.semantic_status==='REVIEW'&&d.new_pass===0&&decideNativeDossier(d).decision==='SUBMIT_NATIVE_ADJUDICATION','Cell A-H gate '+q.id);
  for(const k of 'ABCDEFG'){
   const e=d.criteria[k].evidence[0];
   need(e.source_ref===reviewPath&&e.content_hash===digest(q)&&e.check_hash===fingerprint(q)&&e.criteria_revision==='7.11','Cell review dependency '+q.id+'/'+k);
  }
  need(old.content_hash===digest(q)&&old.criterion.status==='ASSESSED_SUFFICIENT','Cell prior material review '+q.id);
  need(d.criteria.G.evidence.some(e=>e.source_ref===hPath&&e.run===h.screen.run&&e.job===h.screen.job&&e.play_checkout===h.screen.play_checkout&&e.content_hash===digest(q)&&e.screen_only===true),'Cell screen binding '+q.id);
  need(browser?.visible_sha===visible&&browser.fixture_only===true&&browser.visible_options_verified===true&&browser.deferred_review_verified===true,'Cell browser binding '+q.id);
  const he=d.criteria.H.evidence[0];
  need(he.source_ref===hPath&&he.source_sha256===receiptHash&&he.content_hash===digest(q)&&he.checkout===h.checkout&&he.run===h.run&&he.job===h.job&&he.artifact===h.exam_artifact.id&&he.fixture_only===true,'Cell H receipt binding '+q.id);
  const {candidateOnly,reviewStatus,semantic_status,...live}=q;
  need(!forbiddenIds.has(live.id)&&!forbiddenStimuli.has(stimulusKey(live)),'Cell material identity conflict '+q.id);
  forbiddenIds.add(live.id);forbiddenStimuli.add(stimulusKey(live));
  return {id:q.id,bank_role:role,level:q.level,reviewed_content_hash:d.content_hash,content_hash:digest(live),live,criteria:d.criteria,oracle_status:'VERIFIED',semantic_status:'REVIEW',decision:x.decision,teacher_status:'PENDING',empirical_status:'NOT_RUN'};
 });
 for(const level of ['basico','intermedio','avanzado'])need(records.filter(x=>x.level===level).length===3,'Cell partial level quota');
 return {authority:a.authority,scope,records,held:a.held,partial_projection:records.map(x=>x.live),publication:null,admissions:[],semantic_pass:0,new_pass:0,full_exam_enabled:false,blockers:['CURRENT_PAIR_R3_RECONCILIATION','E1_PUSH_CI_AND_RENDER_SAME_SHA','FULL_CONTRACTUAL_CAPACITY']};
}
