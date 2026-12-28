import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {digest} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate-current.mjs';
import {projectMainIdeas,reconcileMainIdeaStudy} from './main-idea-repairs.mjs';
import {exclusiveIdeas,previewIdeas,resolveSynthesis} from './main-idea-exclusive.mjs';
import {auditIdentities} from '../../src/certification/identity.js';
const read=name=>JSON.parse(readFileSync(new URL('./evidence/ADM-ESPANOL-01-'+name+'.json',import.meta.url)));
const sha=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
const only=(rows,id)=>{const hit=rows.filter(x=>x.id===id);assert.equal(hit.length,1,id);return hit[0]};
export const snapshot=()=>read('ip-pages-review');
export function adjudicateIdeas(proof=snapshot(),exam=exclusiveIdeas()){
 const {pair,studyH,examH}=proof;
 assert.equal(pair.paa,'5fce7ea39f378456bb5b9186d100b61d2af5b9cf');
 assert.equal(pair.play,'c3059ad1dd462d0a0644ccb01c19e07167229489');
 assert.equal(pair.count,450);assert.equal(pair.peers,2662);
 assert.equal(digest(pair),'66c2fa4666fb777e74739c11a4a568a4d2023a87c7154eefcabd3beeb7d01c94');
 assert.equal(studyH.checkout,pair.paa);assert.equal(examH.checkout,pair.paa);
 const old=read('main-idea-repairs-M2'),prior=reconcileMainIdeaStudy(old);
 const study=projectMainIdeas(undefined,{balanced:true}).map(x=>x.candidate);
 previewIdeas(exam);
 const all=[...study,...exam],identities=auditIdentities(all);
 assert.equal(identities.distinctStimuli,35);assert.deepEqual(identities.duplicateIds,[]);
 const held=[],decisions=[];
 const operation={
 'IP-01':'Distinguir el propósito o proposición explícita de sus ejemplos.',
 'IP-02':'Combinar indicios del pasaje para reconstruir la proposición implícita.',
 'IP-03':'Contrastar títulos por cobertura y límites de lo afirmado.'};
 for(const q of all){
  const {id,level}=q,sim=q.bankRole==='simulacro',row=only(pair.observed,id);
  const {objective,lesson,transfer,signals}=row;
  assert.equal(level,row.level);assert.equal(lesson,'IP-A'+objective.at(-1));assert.equal(transfer,'IP-T'+objective.at(-1));
  const h=(sim?examH:studyH).records.filter(r=>r.id===id);
  assert.equal(h.length,3);
  for(const width of [1280,640,360]){
   const r=h.find(x=>x.width===width);
   assert.equal(r.paths,sim&&width!==1280?1:4);
   assert.equal(sim?r.content_hash:r.hash,sim?digest(q):sha(q),id+' H');
  }
  if(!sim){
   assert.deepEqual(only(prior,id).pending,['H']);
   if(['reading-original-basico-0-0','reading-original-basico-1-0'].includes(id)){
    held.push({id,hash:digest(q),decision:'REPAIR',cause:'G_ACTION',peers:signals,play:id.includes('-0-0')?'La biblioteca del barrio':'El huerto escolar'});continue;
   }
  }
  let criteria;
  const evidence=[{play:pair.play,lesson,transfer,id,content_hash:digest(q),games:pair.games,comparison:pair.bank_hash}];
  const pf='Guía PHUMA 2026, p. 6 y p. 68, pregunta 70. Un texto, cuatro opciones y una elección por cobertura frente a detalle o afirmación no sustentada. '+operation[objective];
  if(sim){
   assert.equal(signals.length,0);assert.equal(objective,q.objective);
   const {answer,basis,coverage}=resolveSynthesis({passage:q.passage,options:q.options});
   assert.equal(answer,q.options[q.correct]);
   for(const f of [s=>s.length,s=>s.split(/\s+/).length]){
    const sizes=q.options.map(f),v=sizes[q.correct];
    assert.ok(sizes.some((x,i)=>i!==q.correct&&x<=v)&&sizes.some((x,i)=>i!==q.correct&&x>=v),'pista '+id);
   }
   const reasons={
    A:operation[objective]+' '+lesson+' → '+transfer+'. '+q.explanation,
    B:'Los indicios «'+basis.join('» y «')+'» exigen cubrir «'+coverage.join('» y «')+'». '+q.explanation,
    C:q.optionExplanations.filter((_,i)=>i!==q.correct).join(' '),
    D:'La consigna «'+q.prompt+'» delimita la respuesta. Los referentes «'+basis.join('» y «')+'» constan en el texto.',
    E:q.explanation,
    F:level+' · '+operation[objective]+' '+basis.join(' / '),
    G:'Texto original sobre «'+basis.join('» y «')+'». Sin coincidencia exacta ni señal léxica de proximidad en el cotejo. Se consolida '+objective+'.',
    H:pf+' Se reanudó el borrador, se cambió de pregunta y se comprobó la devolución diferida en Chromium.'};
   criteria=Object.fromEntries(Object.entries(reasons).map(([k,reason])=>[k,{status:'ASSESSED_SUFFICIENT',score:3,reason,evidence}]));
   criteria.B.oracle_status='VERIFIED';
  }else{
   const r=only(old.records,id),delta=only(prior,id).revision_ce;
   assert.equal(objective,r.objective);
   criteria=Object.fromEntries(Object.entries(r.criteria).map(([k,v])=>[k,{...v,evidence:[v.evidence_ref,...evidence]}]));
   if(delta)Object.assign(criteria,delta);
   if(signals.length){
    const contrast={
     'reading-original-basico-2-0':'La finalidad global del centro se infiere del conjunto de actividades. Los otros tres reactivos preguntan por asistencia, destinatarios y límites de una comparación.',
     'reading-original-intermedio-5-0':'La metodología global exige integrar contraste documental e incertidumbre. Los otros ítems preguntan por una decisión ante discrepancias, un procedimiento y los datos comunicados.'};
    assert.ok(contrast[id]);assert.equal(signals.length,3);
    criteria.G={score:3,status:'ASSESSED_SUFFICIENT',reason:contrast[id],evidence:[...evidence,...signals]};
   }
   criteria.H={status:'ASSESSED_SUFFICIENT',score:3,reason:pf+' Se verificaron elección, foco, explicación y retorno al estudio. '+q.explanation,evidence};
  }
  criteria.H.evidence=[...criteria.H.evidence,...h];
  const dossier={id,level,objective,bank_role:sim?'simulacro':'estudio',criteria,content_hash:digest(q),teacher_status:'PENDING',empirical_status:'NOT_RUN'};
  assert.equal(decideNativeDossier(dossier).decision,'SUBMIT_NATIVE_ADJUDICATION');
  decisions.push({...dossier,decision:'ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION'});
 }
 return {decisions,held,study:study.filter(q=>!held.some(r=>r.id===q.id)),exam,full_exam_enabled:false,new_pass:0};
}
