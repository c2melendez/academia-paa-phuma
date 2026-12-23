// Only the Fracciones Study selector on Pages. Neither BANK nor the exam is extended.
import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';
import {stimulusKey} from '../../src/certification/identity.js';

export function admitFractionStudy(segment, reviewed, teacher, other) {
  assert.equal(digest(segment),'452ddee4dd0ce9cbc97969efd5c5623387b43e55601ed320e7ef20d0c57a4124','R208 decision drift');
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
      [d.reviewed_content_hash,'estudio',true,'REVIEW_DOCENTE',q.level,'Fracciones']);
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
export function fractionStudySources(bank,ui){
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
  const adapt=s=>s.replaceAll('PROPORTIONS_STUDY','FRACTIONS_STUDY')
    .replaceAll('proportionsStudyAvailability','fractionStudyAvailability')
    .replaceAll('"Proporciones"','"Fracciones"');
  const selector=bank.slice(branch,last+3);
  assert(selector.includes('remaining=proportionsStudyAvailability(')&&selector.includes('exhausted:!eligible.length'));
  bank=once(bank,scope,adapt(selector)+'\n '+scope);
  bank=once(bank,availability,adapt(bank.slice(start,end))+availability);
  bank='import {FRACTIONS_STUDY} from "./fractionsStudyPublished.js";\n'+bank;
  ui=once(ui,'nextStudy,validateBank,proportionsStudyAvailability','nextStudy,validateBank,proportionsStudyAvailability,fractionStudyAvailability');
  ui=once(ui,'const proportionsAvailable=proportionsStudyAvailability(study,state.studySeen);',
    'const proportionsAvailable=proportionsStudyAvailability(study,state.studySeen)??fractionStudyAvailability(study,state.studySeen);');
  ui=once(ui,'1 pregunta inédita de Proporciones disponible.','1 pregunta inédita de "+study.subtopic+" disponible.');
  ui=once(ui,'preguntas inéditas de Proporciones disponibles.`','preguntas inéditas de ${study.subtopic} disponibles.`');
  ui=once(ui,'No hay más preguntas inéditas de Proporciones disponibles en este nivel.','No hay más preguntas inéditas de "+study.subtopic+" disponibles en este nivel.');
  return {bank,ui};
}
