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
