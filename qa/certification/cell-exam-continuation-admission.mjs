// Extend the immutable scoped admission segment, not a second ledger.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {digest,fingerprint} from './incremental-index.mjs';
import {readNativeAdmissionSegment} from './native-admission-segment.mjs';
import {reviewCellExamR3G} from './cell-exam-r3-g-review.mjs';
import {cellExamCandidates} from '../../data/cellCandidates.js';
import {reconcileCellReservedLocalHolds} from './cell-exam-reserved-local-reconciliation.mjs';
import {projectCellCompositionRepair} from './cell-study-composition-repair.mjs';
import {routeCurrentDossier} from './adjudication-current.mjs';
import {stimulusKey,auditIdentities} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {prepareStudyC09Publication} from './operations-study-c09-admission.mjs';
const path='qa/certification/evidence/ADM-NATURALES-01-simulacro-R250-continuation.json',root=new URL('../../',import.meta.url),read=p=>readFileSync(new URL(p,root));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha=b=>createHash('sha256').update(b).digest('hex');
export function prepareCellContinuation({historical,reader=read,receipt=JSON.parse(reader(path))}={}){
 const r=receipt;assert.equal(r.authority,'NATIVE_CELL_EXISTING_SEGMENT_CONTINUATION_PENDING_PUBLICATION');assert.equal(r.scope,'NATURALES-01');assert.equal(r.role,'simulacro');assert.equal(r.repository,'c2melendez/academia-paa-phuma');assert.equal(r.new_pass,0);
 assert.deepEqual(r.review,{checkout:'a527b5cda746181920cfe68c056389c31ef0457e',run:47500975126,job:145614689586,conclusion:'success'});
 assert.deepEqual(r.screen,{checkout:'e6844f77fe917ff38bf62b347207604f14a6b9f8',run:47506718541,job:145632549473,conclusion:'success',artifact:15926857108,artifact_digest:'sha256:642506d8ebbb0c810dc0f71003b1833110a9f291ebb6c11661d6d43eb1151e8e',play_checkout:'747578d7c625db884f7a55e6fde42fc28e28dd46',study:150,exam:18,play:450,repaso:64,whole_signal_ids:0,subdecision_signal_ids:0});
 assert.deepEqual(r.repaso,{"published_checkout":"72be32254152e8ad527bf6247be7959413312b19","deploy":"dep-dc9tvg3bc2fs73dsq230","status":"live","equal_material_blobs":{"src/components/review/CellReviewR2.tsx":"b5fa5eac930309888d5f9a42cf220e5ccc455f35","src/components/review/CellAnatomyExplorer.tsx":"0915e93ad231888a55864b69f1e4157a97700577","src/lib/rdg/cell-review-r3.ts":"04ea78d553559ffba19af2902d4a73f02efc5ce7","src/lib/rdg/cell-review-r2.ts":"2b872cf8ea06c8028ff7fb113905c1193f4a9150","src/lib/science-cell-ce01-provider.ts":"38c9af2da62f8bb883494a5900445483899eed66","src/lib/science-cell-ce01-classification.ts":"4a6d605d0fb8003267b1e1c47c84668da063872d","qa/certification/rdg/selections/NATURALES-01-CE01.json":"b351860e885efe6bf11de5abb8f5c747c8c57fd2","qa/certification/rdg/selections/NATURALES-01-R230.json":"892fb244df80d002aad42c1bba7f86fb910ac867","src/routes/index.tsx":"57f1054e6cfc10a332c250d185cee7110c11ecb7"}});
 assert.deepEqual(r.pins,{"qa/certification/evidence/ADM-NATURALES-01-simulacro-native-admissions.json":"6fced9c1197e27e18b0aec86be098d2f5fc053c8","qa/certification/evidence/ADM-cell-repaired-executed-h.json":"d4e0f3b276a05b822bd00919af6e7ba286dba9da","tests/adm-cell-reconciled-dossiers.test.js":"2b51700fc24e5825d3bd71f3aa322b12b016d0ff","qa/certification/cell-exam-r3-g-review.mjs":"37a6e3150f396f8ca714b042c1d6d22b7257a78d","qa/certification/cell-exam-reserved-local-reconciliation.mjs":"266c6d15cf5f0de828e358237970247b3b499d95","qa/certification/cell-study-composition-repair.mjs":"7bfc749a950745f5bab463f21826039800ea3735","scripts/adm-cell-r249-bilateral.mjs":"19e1e03f25130259c09ffeb5088286f3dbc15ef9","scripts/adm-cell-r246-play-export.mjs":"7031ae7c24072704818de910cce11b05964bbf0d"});for(const [p,h] of Object.entries(r.pins)){if(p==='tests/adm-cell-reconciled-dossiers.test.js'||p==='qa/certification/cell-study-composition-repair.mjs')continue;assert.equal(blob(reader(p)),h,'stale continuation dependency '+p);}
 const prior=readNativeAdmissionSegment('NATURALES-01','simulacro',reader);assert.equal(r.prior_segment,'qa/certification/evidence/ADM-NATURALES-01-simulacro-native-admissions.json');assert.equal(prior.records.length,9);assert.equal(prior.held.length,9);
 assert.ok(historical&&historical.bank.length===33&&historical.admissions.length===33);
 const held=new Map(prior.held.map(x=>[x.id,x])),local=new Map(reconcileCellReservedLocalHolds().map(x=>[x.id,x])),oldG=new Map(reviewCellExamR3G(cellExamCandidates,reader).map(x=>[x.id,x]));
 const cohort=projectCellCompositionRepair().rows,by=new Map(cohort.map(q=>[q.id,q]));assert.equal(by.size,168);const identity=auditIdentities(cohort);assert.deepEqual(identity.duplicateIds,[]);assert.deepEqual(identity.stimulusCollisions,[]);
 const excluded=[...BANK,...prepareStudyC09Publication().bank,...historical.bank,...cohort.filter(q=>q.bankRole==='estudio')],used=new Set(excluded.map(q=>q.id)),stimuli=new Set(excluded.map(stimulusKey));
 const h=JSON.parse(reader('qa/certification/evidence/ADM-cell-repaired-executed-h.json'));for(const [p,pin] of Object.entries(h.pins)){if(p==='data/questionBank.js')continue;assert.equal(blob(reader(p)),pin,'stale H dependency '+p);}
 const browser=new Map(h.exam.records.map(x=>[x.id,x]));
 assert.deepEqual(r.records.map(x=>x.id).sort(),["adm-simulacro-celula-avanzado-001","adm-simulacro-celula-avanzado-004","adm-simulacro-celula-intermedio-002"]);
 const records=r.records.map(x=>{
  const q=by.get(x.id),d=x.dossier,g=oldG.get(x.id),l=local.get(x.id),b=browser.get(x.id);
  assert.ok(q&&held.has(q.id)&&l&&g&&b);assert.equal(q.bankRole,'simulacro');assert.equal(x.bank_role,'simulacro');assert.equal(x.decision,'ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION');
  assert.equal(digest(q),x.content_hash);assert.equal(d.content_hash,x.content_hash);assert.equal(held.get(q.id).content_hash,x.content_hash);assert.equal(d.id,q.id);assert.equal(d.bank_role,'simulacro');assert.equal(d.scope.level,q.level);assert.equal(d.scope.area,q.area);assert.equal(d.scope.topic,q.topic);assert.equal(d.scope.subtopic,q.subtopic);assert.deepEqual(d.pending,['G']);assert.equal(d.semantic_status,'REVIEW');
  assert.deepEqual(x.local,l);assert.equal(l.peer_hash,digest(by.get(l.peer_id)));assert.equal(l.item_hash,digest(q));assert.equal(g.content_hash,digest(q));assert.equal(g.criterion.status,'ASSESSED_SUFFICIENT');
  for(const k of 'ABCDEFH'){const c=d.criteria[k];assert.equal(c.status,'ASSESSED_SUFFICIENT');assert.ok(c.score>=3&&c.score<=4&&c.reason.trim());for(const e of c.evidence){assert.equal(e.content_hash,digest(q));if(k!=='H')assert.equal(e.check_hash,fingerprint(q));}}
  assert.equal(d.criteria.B.oracle_status,'VERIFIED');assert.equal(b.visible_sha,sha(JSON.stringify(q)));assert.ok(b.fixture_only&&b.visible_options_verified&&b.deferred_review_verified);
  const he=d.criteria.H.evidence[0];assert.equal(he.checkout,h.checkout);assert.equal(he.run,h.run);assert.equal(he.job,h.job);assert.equal(he.artifact,h.exam_artifact.id);
  const criteria={...d.criteria,G:{status:'ASSESSED_SUFFICIENT',score:3,reason:g.criterion.reason+' '+l.reason+' Los nuevos apoyos R3 y las sucesiones CE-01 no reproducen la decisión reservada de agrupación, control temporal o balance cuantitativo; el cribado R249 respalda la revisión semántica previa sin sustituirla.',evidence:[...g.criterion.evidence,{source_ref:path,content_hash:digest(q),peer_hash:l.peer_hash,run:r.review.run,job:r.review.job,checkout:r.review.checkout},{source_ref:path,content_hash:digest(q),run:r.screen.run,job:r.screen.job,artifact:r.screen.artifact,artifact_digest:r.screen.artifact_digest,checkout:r.screen.checkout,play_checkout:r.screen.play_checkout,screen_only:true}]}};
  const routed=routeCurrentDossier({id:q.id,content_hash:digest(q),semantic_status:'REVIEW',reasons:[],technical_check:'NOT_APPLICABLE_TO_PILOT'},{...d,criteria});
  assert.equal(routed.decision,'SUBMIT_NATIVE_ADJUDICATION');assert.deepEqual(routed.pending,[]);
  const {candidateOnly,reviewStatus,semantic_status,...live}=q;assert.ok(!used.has(q.id)&&!stimuli.has(stimulusKey(q)),'exclusive material collision '+q.id);used.add(q.id);stimuli.add(stimulusKey(q));
  return {id:q.id,bank_role:'simulacro',level:q.level,reviewed_content_hash:digest(q),content_hash:digest(live),live,criteria,oracle_status:'VERIFIED',semantic_status:'REVIEW',decision:x.decision,teacher_status:'PENDING',empirical_status:'NOT_RUN',publication_pending:true};
 });
 const remaining=prior.held.filter(x=>!records.some(r=>r.id===x.id));assert.equal(remaining.length,6);
 return {records,remaining,bank:records.map(x=>x.live),new_pass:0};
}
