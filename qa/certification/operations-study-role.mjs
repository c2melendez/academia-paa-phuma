// Role projection over the historical native ledger; no duplicate admissions or PASS transfer.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {readActivation,reconcileR128Publication} from './r128-admission.mjs';
import {digest} from './incremental-index.mjs';
import {stimulusKey} from '../../src/certification/identity.js';
import {assembleFreshStudy,measureFiveSessions} from '../../src/certification/freshExam.js';
import {prepareExclusivePublication} from './exclusive-operations-admission.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url));
const need=(v,m)=>{if(!v)throw Error(m)};
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const path='qa/certification/evidence/ADM-MAT-ARIT-01-estudio-role-reconciliation.json';
export function reconcileOperationsStudyRole(liveBank,{receipt=JSON.parse(read(path)),exclusive=prepareExclusivePublication(),reader=read}={}){
 const p=receipt.publication;
 need(receipt.authority==='HISTORICAL_NATIVE_ROLE_RECONCILIATION_NO_NEW_PASS'&&receipt.scope==='MAT-ARIT-01'&&receipt.bank_role==='estudio'&&receipt.new_pass===0&&receipt.source_ledger.path==='qa/certification/verified-checks.json'&&receipt.source_ledger.segment==='semantic_admissions'&&blob(reader(receipt.source_ledger.path))===receipt.source_ledger.git_blob,'Study source authority');
 need(p.checkout==='589cc278311966bc0da16cebb4ca510a0c211576'&&p.ci.checkout===p.checkout&&p.ci.run===47045772991&&p.ci.validate_job===144045046814&&p.ci.browser_job===144045046569&&p.ci.conclusion==='success'&&p.render.checkout===p.checkout&&p.render.id==='dep-dc8g77ivcj2c73907ih0'&&p.render.status==='live','Study publication provenance');
 const native=reconcileR128Publication(readActivation(),liveBank),byId=new Map(liveBank.map(q=>[q.id,q]));
 need(native.semantic_pass===150&&native.records.length===150&&byId.size===liveBank.length,'Study admission cohort');
 need(exclusive.semantic_pass===24&&exclusive.bank.length===24&&exclusive.admissions.length===24,'exclusive Sim cohort');
 const simIds=new Set(exclusive.bank.map(q=>q.id)),simStimuli=new Set(exclusive.bank.map(stimulusKey)),seen=new Set();
 const rows=native.records.map(r=>{
  const q=byId.get(r.id),k=q&&stimulusKey(q);
  need(q&&q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Operaciones'&&r.content_hash===digest(q)&&r.semantic_status==='PASS_SEMANTIC'&&r.oracle_status==='VERIFIED'&&[...'ABCDEFGH'].every(c=>r.criteria[c]?.status==='ASSESSED_SUFFICIENT'&&r.criteria[c].score>=3&&r.criteria[c].score<=4),'Study identity/adjudication '+r.id);
  need(!simIds.has(q.id)&&!simStimuli.has(k)&&!seen.has(k)&&!q.candidateOnly&&!q.reviewStatus,'Study/Sim material overlap '+q.id);seen.add(k);
  return {id:q.id,content_hash:r.content_hash,level:q.level,bank_role:'estudio',semantic_status:r.semantic_status,oracle_status:r.oracle_status,publication:r.publication};
 });
 const studyBank=rows.map(r=>byId.get(r.id)),levels=['basico','intermedio','avanzado'];
 const capacity=levels.map(level=>{
  const scope={area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level};
  const pool=studyBank.filter(q=>q.level===level);
  need(pool.length===50,'Study level quota');
  const m=measureFiveSessions(pool,(bank,history)=>assembleFreshStudy(bank,scope,history,()=>0.5));
  need(m.complete&&m.forms.every(f=>f.length===10)&&m.distinct===50,'Study distinct session capacity');
  return {level,forms:m.forms.length,distinct:m.distinct,recycles:0};
 });
 need(JSON.stringify(capacity)===JSON.stringify(receipt.observed_study)&&receipt.observed_browser.ids===150&&receipt.observed_browser.paths===1200&&receipt.exclusive_sim.inventory===24&&receipt.exclusive_sim.eligible===24&&receipt.exclusive_sim.full_exam_enabled===false,'Study production observation mismatch');
 return {authority:'NATIVE_STUDY_ROLE_PROJECTION_NO_NEW_PASS',scope:receipt.scope,bank_role:'estudio',records:rows,capacity,semantic_pass:rows.length,new_pass:0,c09:'OPEN'};
}
