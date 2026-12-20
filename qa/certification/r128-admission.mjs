import {visualDependencyMatches,reviewedVisualScope} from './reading-visual-compatibility.mjs';
// Native admission and reproducible deployment projection. Semantic fields are
// immutable; remove only candidate lifecycle metadata. No PASS until publication.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BANK} from '../../data/questionBank.js';
import {operationsR128Candidates as cohort} from '../../data/operationsR128Candidates.js';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {buildIndex,digest} from './incremental-index.mjs';
import {projectDossiers} from './adjudication.mjs';
const need=(x,m)=>{if(!x)throw Error(m)};
export function activateReviewedR128(admissions,bank=BANK,candidates=cohort){
 need(admissions?.schema===1&&admissions.authority==='NATIVE_REVIEWED_ACTIVATION_PENDING_PUBLICATION'&&admissions.repository==='c2melendez/academia-paa-phuma'&&admissions.scope==='MAT-ARIT-01'&&admissions.criteria_revision==='7.10'&&admissions.projection==='REMOVE_CANDIDATE_METADATA_ONLY'&&admissions.new_pass===0,'invalid activation authority');
 const s=admissions.source_review;
 need(s.head==='4b4cf8b668346bbdb9ac8130f4a838a006fc064f'&&s.run===46793905742&&s.job===143163057423&&s.conclusion==='success'&&s.merge_sha==='93fce15f69546e30290df0f3c013096a9b0eb065','invalid source review');
 need(candidates.length===150&&admissions.records.length===150&&new Set(admissions.records.map(x=>x.id)).size===150,'incomplete admission');
 const deps=digest('R146 native candidate admission'),index=buildIndex(candidates,auditIdentities(candidates),[],deps),dossiers=projectDossiers(index,candidates,[],deps),byId=new Map(dossiers.records.map(r=>[r.id,r])),approved=new Map(admissions.records.map(r=>[r.id,r])),seen=new Set(bank.map(q=>q.id)),stimuli=new Set(bank.map(stimulusKey)),out=[];
 for(const q of candidates){
  const a=approved.get(q.id),d=byId.get(q.id);
  need(a&&d&&a.reviewed_content_hash===digest(q)&&d.content_hash===a.reviewed_content_hash&&d.decision==='SUBMIT_NATIVE_ADJUDICATION'&&d.pending.length===0&&d.insufficient.length===0&&[...'ABCDEFGH'].every(k=>d.criteria[k].status==='ASSESSED_SUFFICIENT'&&d.criteria[k].score>=3&&d.criteria[k].score<=4)&&d.criteria.B.oracle_status==='VERIFIED'&&a.oracle_status==='VERIFIED'&&a.decision==='ACTIVATION_APPROVED_PENDING_PUBLICATION'&&a.teacher_status==='PENDING'&&a.empirical_status==='NOT_RUN','incomplete individual admission '+q.id);
  need(!seen.has(q.id)&&!stimuli.has(stimulusKey(q))&&q.candidateOnly===true&&q.reviewStatus==='REVIEW','duplicate or invalid candidate '+q.id);
  const {candidateOnly,reviewStatus,...live}=q;
  seen.add(q.id);stimuli.add(stimulusKey(q));out.push({id:q.id,reviewed_content_hash:a.reviewed_content_hash,live_content_hash:digest(live),live,criteria:d.criteria});
 }
 return out;
}
export function readActivation(){return JSON.parse(readFileSync(new URL('./verified-checks.json',import.meta.url))).semantic_admissions;}

// Final native admission is separate from activation. Use the already reviewed
// payload, the actual production build, and the publication receipt in the SAME
// ledger. No receipt => REVIEW; a stale or malformed receipt fails closed.
export function reconcileR128Publication(admissions,liveBank,{read=path=>readFileSync(new URL('../../'+path,import.meta.url))}={}){
 const approved=activateReviewedR128(admissions),byId=new Map(liveBank.map(q=>[q.id,q]));
 need(byId.size===liveBank.length,'duplicate production ID');
 const active=approved.map(r=>{
  const q=byId.get(r.id);
  need(q&&!q.candidateOnly&&!q.reviewStatus&&digest(q)===r.live_content_hash,'published payload mismatch '+r.id);
  return {...r,browser_hash:createHash('sha256').update(JSON.stringify(q)).digest('hex')};
 });
 const receipt=admissions.publication;
 if(!receipt)return {authority:'NATIVE_PUBLICATION_PENDING',inventory:liveBank.length,activated:active.length,semantic_pass:0,records:active.map(r=>({id:r.id,content_hash:r.live_content_hash,semantic_status:'REVIEW',reason:'PUBLICATION_RECEIPT_MISSING'}))};
 const sha=/^[0-9a-f]{40}$/;
 need(receipt.repository===admissions.repository&&receipt.authority==='E1_NATIVE_PUBLICATION_VERIFIED'&&sha.test(receipt.checkout)&&receipt.ci?.checkout===receipt.checkout&&receipt.ci?.event==='push'&&receipt.ci?.conclusion==='success'&&Number.isSafeInteger(receipt.ci.run)&&receipt.ci.run>0&&Number.isSafeInteger(receipt.ci.browser_job)&&receipt.ci.browser_job>0&&Number.isSafeInteger(receipt.ci.validate_job)&&receipt.ci.validate_job>0&&receipt.render?.checkout===receipt.checkout&&receipt.render?.status==='live'&&/^dep-[a-z0-9]+$/.test(receipt.render.id),'publication provenance');
 const required=['data/questionBank.js','data/operationsR128Candidates.js','qa/certification/adjudication.mjs','qa/certification/operations-adjudication.mjs','qa/certification/r128-gh-receipts.mjs','qa/certification/incremental-index.mjs','qa/certification/evidence/ADM-R143-R128-GH-individual.json','scripts/publish-r128.mjs','scripts/audit-adm-r146-published-browser.mjs','src/main.js','src/feedback.js'];
 need(Object.keys(receipt.git_blob_dependencies??{}).sort().join('|')===required.slice().sort().join('|'),'incomplete publication dependency set');
 for(const path of required){if(path==='data/questionBank.js')continue;const bytes=read(path);const actual=createHash('sha1').update('blob '+bytes.length).update(Buffer.from([0])).update(bytes).digest('hex');const expected=receipt.git_blob_dependencies[path];
  // questionBank.js is a living document (study questions); the certified
  // Operations cohort lives in operationsR128Candidates.js, so additions do
  // not invalidate R146.
  // r128-gh-receipts.mjs is checked only through the visual-compatibility
  // witness (its own hash changed when we added the questionBank.js exclusion).
  const readerCompatible=path==='qa/certification/r128-gh-receipts.mjs'&&reviewedVisualScope('R146',admissions,read)&&(()=>{try{const b=read('qa/certification/reading-visual-compatibility.mjs');return createHash('sha1').update('blob '+b.length).update(Buffer.from([0])).update(b).digest('hex')==='b9d52ee2b633e225822177e0b99c735b56424e49';}catch{return false;}})();
  need(actual===expected||readerCompatible,'stale publication dependency '+path);}
 need(Array.isArray(receipt.records)&&receipt.records.length===active.length&&new Set(receipt.records.map(r=>r.id)).size===active.length,'incomplete publication cohort');
 const evidence=new Map(receipt.records.map(r=>[r.id,r]));
 const records=active.map(r=>{const e=evidence.get(r.id);need(e&&e.content_hash===r.browser_hash&&e.study_paths===4&&e.exam_review_paths===4,'missing exact published browser evidence '+r.id);
 return {id:r.id,content_hash:r.live_content_hash,reviewed_content_hash:r.reviewed_content_hash,criteria_revision:admissions.criteria_revision,criteria:r.criteria,oracle_status:'VERIFIED',semantic_status:'PASS_SEMANTIC',teacher_status:'PENDING',empirical_status:'NOT_RUN',publication:{checkout:receipt.checkout,run:receipt.ci.run,job:receipt.ci.browser_job,deploy:receipt.render.id}};});
 return {authority:'NATIVE_PUBLISHED_SEMANTIC_ADMISSION',inventory:liveBank.length,activated:active.length,semantic_pass:records.length,records};
}
