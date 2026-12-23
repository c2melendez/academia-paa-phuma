// Only the Fracciones Study selector on Pages. Neither BANK nor the exam is extended.
import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';
import {stimulusKey} from '../../src/certification/identity.js';

export function admitFractionStudy(segment, reviewed, teacher, other) {
  assert.equal(digest(segment),'452ddee4dd0ce9cbc97969efd5c5623387b43e55601ed320e7ef20d0c57a4124','R208 decision drift');
  return admitStudyRows(segment,reviewed,teacher,other,"Fracciones");
}
export function admitStudyRows(segment,reviewed,teacher,other,scope){
  const ids=new Set(other.map(q=>q.id)), stimuli=new Set(other.map(stimulusKey));
  const decisions=new Map(segment.records.map(d=>[d.id,d]));
  const displayed=new Map(teacher.map(r=>[r.id,r]));
  assert.deepEqual([reviewed.length,decisions.size,displayed.size,teacher.length],[150,150,150,150]);
  const result=reviewed.map(q=>{
    const d=decisions.get(q.id), row=displayed.get(q.id);
    assert(d && row && !ids.has(q.id) && !stimuli.has(stimulusKey(q)), 'R208 overlap or missing ID '+q.id);
    assert.equal(d.decision,'ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION');
    assert.match(d.criteria_scores,/^[34]{8}$/);
    assert.equal(d.oracle_status,'VERIFIED');
    assert.equal(d.bank_role,'estudio');
    assert.equal(d.level,q.level);
    assert.equal(d.reviewed_content_hash,digest(q),'R208 reviewed identity');
    assert.deepEqual([row.hash,row.role,row.candidate_only,row.review_status,row.level,row.subtopic],
      [d.reviewed_content_hash,'estudio',true,'REVIEW_DOCENTE',q.level,scope]);
    for(const k of ['prompt','options','correct','explanation','optionExplanations'])
      assert.deepEqual(row[k],q[k],'R208 teacher mismatch '+k);
    const {candidateOnly,reviewStatus,...live}=q;
    assert(candidateOnly===true && reviewStatus==='REVIEW');
    assert.equal(digest(live),d.proposed_live_content_hash,'R208 selector identity');
    decisions.delete(q.id);ids.add(q.id);stimuli.add(stimulusKey(q));
    return live;
  });
  assert.equal(decisions.size,0);
  for(const l of ['basico','intermedio','avanzado'])assert.equal(result.filter(q=>q.level===l).length,50);
  return result;
}

// Keep the Proporciones branch byte-identical. Reuse its family rotation and
// history policy with a separate inventory, including the exhausted state.
export function fractionStudySources(bank,ui,pc=false){
  function once(s,from,to){
    assert.equal(s.split(from).length,2,'R208 anchor drift '+from);
    return s.replace(from,()=>to);
  }
  const availability='export function proportionsStudyAvailability(';
  const start=bank.indexOf(availability),end=bank.indexOf('\n}',start)+3;
  assert(start>=0&&end>start);
  const scope='if(area==="matematicas"&&topic==="Aritmética"&&subtopic==="Proporciones"){';
  const branch=bank.indexOf(scope),last=bank.indexOf('\n }',branch);
  assert(branch>=end&&last>branch);
  const adapt=s=>s.replaceAll('PROPORTIONS_STUDY',pc?'PERCENTAGES_STUDY':'FRACTIONS_STUDY')
    .replaceAll('proportionsStudyAvailability',pc?'percentageStudyAvailability':'fractionStudyAvailability')
    .replaceAll('"Proporciones"',pc?'"Porcentajes"':'"Fracciones"');
  const selector=bank.slice(branch,last+3);
  assert(selector.includes('remaining=proportionsStudyAvailability(')&&selector.includes('exhausted:!eligible.length'));
  bank=once(bank,scope,adapt(selector)+'\n '+scope);
  bank=once(bank,availability,adapt(bank.slice(start,end))+availability);
  if(pc){
    bank='import {PERCENTAGES_STUDY} from "./percentagesStudyPublished.js";\n'+bank;
    ui=once(ui,'fractionStudyAvailability}', 'fractionStudyAvailability,percentageStudyAvailability}');
    const call='??fractionStudyAvailability(study,state.studySeen)';
    ui=once(ui,call+';',call+'??percentageStudyAvailability(study,state.studySeen);');
    return {bank,ui};
  }
  bank='import {FRACTIONS_STUDY} from "./fractionsStudyPublished.js";\n'+bank;
  ui=once(ui,'proportionsStudyAvailability}', 'proportionsStudyAvailability,fractionStudyAvailability}');
  ui=once(ui,'const proportionsAvailable=proportionsStudyAvailability(study,state.studySeen);',
    'const proportionsAvailable=proportionsStudyAvailability(study,state.studySeen)??fractionStudyAvailability(study,state.studySeen);');
  ui=once(ui,'1 pregunta inédita de Proporciones disponible.','1 pregunta inédita de "+study.subtopic+" disponible.');
  ui=once(ui,'preguntas inéditas de Proporciones disponibles.`','preguntas inéditas de ${study.subtopic} disponibles.`');
  ui=once(ui,'No hay más preguntas inéditas de Proporciones disponibles en este nivel.','No hay más preguntas inéditas de "+study.subtopic+" disponibles en este nivel.');
  return {bank,ui};
}

// Reconcile only the published Study selector. The immutable proposal and
// teacher rows remain REVIEW, and the shared exam inventory is never extended.
export function reconcileFractionStudy(segment, reviewed, teacher, other, proof) {
  assert.equal(digest(proof),'f84338dc82db2b48409cfa31fdb531c3b07b5d63d3f1133833930f9b8947eb23','R208 Pages receipt drift');
  return reconcilePublishedStudy(segment,teacher,proof,admitFractionStudy(segment,reviewed,teacher,other));
}

export function reconcilePercentageStudy(segment, reviewed, teacher, other, proof) {
  assert.equal(digest(proof),'8a49fe43da314a0d53754fd9c0cef99cf99bc7fd24426922b5c5953ddf7d0f7b','R207 Pages receipt drift');
  return reconcilePublishedStudy(segment,teacher,proof,admitStudyRows(segment,reviewed,teacher,other,'Porcentajes'));
}

function reconcilePublishedStudy(segment,teacher,proof,live) {
  const {ci,pages,checkout,source}=proof;
  assert.equal(checkout,ci.checkout);
  assert.equal(checkout,pages.marker);
  assert.equal(ci.conclusion,'success');
  assert.equal(pages.conclusion,'success');
  assert.equal(source.reviewed_segment,digest(segment));
  assert.equal(teacher.length,live.length);
  assert.equal(digest(live),proof.projection);
  const decisions=new Map(segment.records.map(r=>[r.id,r]));
  const evidence=new Map(proof.records.map(r=>[r.id,r]));
  const slots=new Set();
  const admissions=live.map(q=>{
    const d=decisions.get(q.id),r=evidence.get(q.id);
    assert.ok(d && r && evidence.delete(q.id));
    assert.deepEqual([r.content_hash,r.reviewed_content_hash,r.criteria_scores,r.dossier_sha256,r.oracle_status,r.level,r.family],
      [digest(q),d.reviewed_content_hash,d.criteria_scores,d.dossier_sha256,'VERIFIED',q.level,q.familyId]);
    assert.equal(r.semantic_status,'PASS_SEMANTIC');
    assert.ok(Number.isInteger(r.session)&&r.session>=1&&r.session<=5&&Number.isInteger(r.round)&&r.round>=1&&r.round<=10);
    slots.add([q.level,r.session,r.round].join('/'));
    return {...r,bank_role:'estudio',criteria_revision:'7.11',
      publication:{checkout,ci_run:ci.run,pages_run:pages.run,pages_deploy_job:pages.deploy_job,artifact:pages.artifact}};
  });
  assert.equal(evidence.size,0);
  assert.equal(slots.size,150);
  return {checkout,admissions,semantic_pass:admissions.length,full_exam_enabled:false};
}
