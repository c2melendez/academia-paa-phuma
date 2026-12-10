// Attach explicit exclusive-bank receipts to the existing native index/dossier projection.
// Candidate review only: the full contractual selector is not activated.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {operationsExamCandidates} from '../../data/operationsExamCandidates.js';
import {auditIdentities} from '../../src/certification/identity.js';
import {buildIndex,digest,fingerprint} from './incremental-index.mjs';
import {projectDossiers} from './adjudication.mjs';
import {solveExamOperation,canonicalExamAnswer} from './operations-exam-oracle.mjs';
import {checkDependencies} from './check-provenance.mjs';
import {allocateExclusiveSubtopic} from '../../src/certification/exclusiveSubtopic.js';
const sha=x=>createHash('sha256').update(x).digest('hex'),need=(v,m)=>{if(!v)throw Error(m)};
const url=new URL('./operations-exam-individual-review.json',import.meta.url);
const contractUrl=new URL('./contracts/ADM-SIM-EXAM-001_v1.0.json',import.meta.url);
export function projectOperationsExamReview(bank=operationsExamCandidates,raw=readFileSync(url)){
 const e=JSON.parse(raw),c=JSON.parse(readFileSync(contractUrl)),a=c.areas.find(x=>x.id==='matematicas'),scope=a.subtopics.find(x=>x.subtopic==='Operaciones');
 need(e.authority==='INDIVIDUAL_EXAM_REVIEW_NO_PASS'&&e.checkout==='573e8fd49b679ae7eaf56f37a4892ad014364182'&&e.numeric.run===47019513342&&e.numeric.job===143957389145&&e.browser.job===143957388628&&e.bilateral.job===143957388793&&[e.numeric,e.browser,e.bilateral].every(x=>x.conclusion==='success')&&e.browser.fixture_only===true,'invalid exclusive source');
 need(bank.length===24&&e.records.length===24&&new Set(e.records.map(x=>x.id)).size===24,'invalid exclusive cohort');
 const dep=checkDependencies(),idx=buildIndex(bank,auditIdentities(bank),[],dep),native=projectDossiers(idx,bank,[],dep,{includeR128GH:false}),byId=new Map(bank.map(q=>[q.id,q]));
 const distributions=c.levels.map(level=>{const selected=bank.filter(q=>q.level===level);const p=allocateExclusiveSubtopic(selected,{...scope,area:a.id,level},{candidatePreview:true});return {level,forms:p.forms.map(g=>g.map(q=>q.id)),distinct:p.distinct};});
 const records=native.records.map(d=>{
  const q=byId.get(d.id),r=e.records.find(x=>x.id===d.id);
  need(q&&r&&sha(JSON.stringify(q))===r.hash&&d.content_hash===digest(q)&&q.bankRole==='simulacro'&&q.candidateOnly&&q.reviewStatus==='REVIEW'&&r.prompt===q.prompt&&r.level===q.level&&r.objective===q.objective&&r.source_anchor===q.anchorPrintedPage,'exclusive identity mismatch '+d.id);
  const answer=solveExamOperation(q.prompt),options=q.options.map(canonicalExamAnswer);
  need(answer===r.answer&&options[q.correct]===answer&&new Set(options).size===4&&r.correct_explanation===q.explanation,'exclusive B mismatch '+d.id);
  need(r.distractors.length===3&&new Set(r.distractors.map(x=>x.index)).size===3&&r.distractors.every(x=>x.index!==q.correct&&q.options[x.index]===x.option&&q.optionExplanations[x.index]===x.feedback&&canonicalExamAnswer(x.expression)===options[x.index]),'exclusive C/E mismatch '+d.id);
  need(r.G.hash===r.hash&&r.H.hash===r.hash&&r.G.exact_clear===true&&[r.G.local,r.G.bilateral].every(x=>x.exact.length===0&&x.compound.length===0&&x.near.length===0)&&r.H.paths===4&&r.H.browser_subcheck==='VERIFIED','exclusive G/H mismatch '+d.id);
  const receipt={source_ref:'qa/certification/operations-exam-individual-review.json',source_sha256:sha(raw),content_hash:d.content_hash,visible_hash:r.hash,check_hash:fingerprint(q),criteria_revision:'7.10',repository:native.repository,scope:'MAT-ARIT-01',bank_role:'simulacro'};
  const full=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[receipt],...extra});
  d.criteria.A=full(q.objective+'; guía UNAH 2026 p. impresa '+r.source_anchor+', contrato MAT-ARIT-01-R4. '+r.depth+' '+q.prompt);
  d.criteria.B=full('Cálculo independiente desde estímulo visible: '+answer+'; cuatro opciones distintas y una clave.',{oracle_status:'VERIFIED'});
  d.criteria.C=full('Tres distractores reconstruidos sin utilizar la clave: '+r.distractors.map(x=>x.expression+' = '+x.option).join(' | '));
  d.criteria.D=full('Datos y operación delimitados, texto autosuficiente sin figura omitida: '+q.prompt);
  d.criteria.E=full('Causa de cada alternativa y solución correcta contrastadas: '+r.distractors.map(x=>x.option+' → '+x.feedback).join(' | '));
  d.criteria.F=full(q.level+': '+r.depth+' Progresión relativa a los cuatro objetivos R4; calibración cualitativa, no psicométrica.');
  d.criteria.G=full('Identidad exacta y decisiones contrastadas con banco local y Play/Repaso del SHA indicado; cero coincidencias exactas/compuestas y alertas léxicas en alcance observado. Cupo 8 por nivel y cinco formas de reserva sin repetición.');
  d.criteria.H={status:'PARTIAL',score:null,reason:'Cuatro recorridos por hash en UI real con fixture de 119 preguntas legadas; feedback diferido y resultado verificados. Falta conexión al selector contractual y admisión/publicación de banco exclusivo.',evidence:[receipt,{run:e.browser.run,job:e.browser.job,paths:4,fixture_only:true}]};
  d.pending=['H'];d.insufficient=[];d.decision='COMPLETE_CRITERIA';d.bank_role='simulacro';return d;
 });
 return {authority:'NATIVE_EXCLUSIVE_DOSSIERS_NO_PASS',repository:native.repository,scope:'MAT-ARIT-01',inventory:24,review:24,verified_B:24,criteria_A_G:records.filter(r=>[...'ABCDEFG'].every(k=>r.criteria[k].status==='ASSESSED_SUFFICIENT')).length,partial_H:24,distributions,records,new_pass:0,activation_authorized:false};
}
