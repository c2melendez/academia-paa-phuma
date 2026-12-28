import test from 'node:test';
import assert from 'node:assert/strict';
import {exclusiveIdeas,previewIdeas,resolveSynthesis} from '../qa/certification/main-idea-exclusive.mjs';
import {adjudicateIdeas,snapshot} from '../qa/certification/main-idea-adjudication.mjs';
import {decideNativeDossier} from '../qa/certification/native-dossier-gate-current.mjs';
test('IP · 35 identidades, dos en reparación, ningún PASS anticipado',()=>{
 const {decisions,held,study,exam,new_pass,full_exam_enabled}=adjudicateIdeas();
 assert.deepEqual([decisions.length,held.length,study.length,exam.length,new_pass,full_exam_enabled],[33,2,6,27,0,false]);
 assert.equal(new Set([...decisions,...held].map(r=>r.id)).size,35);
 for(const d of decisions){
  assert.equal(decideNativeDossier(d).decision,'SUBMIT_NATIVE_ADJUDICATION');
  assert.equal(d.criteria.B.oracle_status,'VERIFIED');
  for(const k of 'ABCDEFGH')assert.deepEqual(decideNativeDossier(d,{staleCriteria:[k]}).pending,[k]);
 }
});
test('IP · la distribución no habilita formas y rechaza omisión o duplicación',()=>{
 const rows=exclusiveIdeas();
 for(const r of previewIdeas(rows)){
  assert.equal(r.contractual,false);assert.equal(r.distinct,9);
  assert.deepEqual(r.forms.map(x=>x.length),[2,2,2,2,1]);
 }
 assert.throws(()=>previewIdeas(rows.slice(1)));
 assert.throws(()=>previewIdeas([rows[1],...rows.slice(1)]));
});
test('IP · oráculo sin clave ni orden, ambigüedad y deriva',()=>{
 for(const q of exclusiveIdeas()){
  const {options,passage}=q;
  const answer=resolveSynthesis({passage,options:options.toReversed()}).answer;
  assert.equal(answer,options[q.correct]);
  assert.throws(()=>resolveSynthesis({passage,options:options.filter(x=>x!==answer)}));
  assert.throws(()=>resolveSynthesis({passage,options:[...options,answer]}));
  assert.throws(()=>resolveSynthesis({passage:'Otro estímulo',options}));
 }
});
test('IP · invalida observación ajena, clave alterada y pérdida de transferencia',()=>{
 const p=snapshot();p.studyH.records[0].hash='ajeno';assert.throws(()=>adjudicateIdeas(p));
 const h=snapshot();h.examH.records.pop();assert.throws(()=>adjudicateIdeas(h));
 const a=snapshot();a.pair.observed[0].transfer='IP-T3';assert.throws(()=>adjudicateIdeas(a));
 const m=exclusiveIdeas();m[0].correct=(m[0].correct+1)%4;assert.throws(()=>adjudicateIdeas(snapshot(),m));
});
