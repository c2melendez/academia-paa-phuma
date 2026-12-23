import test from 'node:test';
import assert from 'node:assert/strict';
import {fractionsR208Candidates as cohort} from '../data/fractionsR208Candidates.js';
import {digest} from '../qa/certification/incremental-index.mjs';
import {measureFiveSessions,assembleFreshStudy} from '../src/certification/freshExam.js';
import {checkFraction} from '../qa/certification/fractions-r208-oracle.mjs';
import {projectFractionRankReview} from '../scripts/audit-adm-arithmetic-study-browser.mjs';

const value=s=>{const [a,b]=s.split('/').map(Number);return b?a/b:a;};
const tuple=q=>[...q.prompt.match(/\d+/g),checkFraction(q).key].join('|');
const histogram=items=>{
 const bins=[0,0,0,0];
 for(const q of items){
  const {key}=checkFraction(q);
  bins[q.options.filter(t=>value(t)<value(key)-1e-9).length]++;
 }
 return bins;
};

test('R208 numérico: proyecciones privadas sin pista de rango en las catorce familias',()=>{
 const beforeBins={
  'r208-parte-entero':[10,0,0,0],'r208-equivalencia':[0,0,10,0],'r208-simplificacion':[0,10,0,0],'r208-suma-homogenea':[0,0,10,0],
  'r208-suma-heterogenea':[0,0,10,0],'r208-resta-heterogenea':[0,0,10,0],'r208-producto':[10,0,0,0],'r208-cociente':[0,0,10,0],'r208-fraccion-de-cantidad':[0,10,0,0],
  'r208-operacion-compuesta':[0,10,0,0],'r208-division-suma':[0,0,10,0],'r208-fraccion-restante':[0,0,10,0],'r208-recuperacion-total':[0,0,10,0],'r208-diferencia-productos':[10,0,0,0]
 };
 const repaired={};
 for(const family of Object.keys(beforeBins)){
  const before=cohort.filter(q=>q.familyId===family);
  const next=projectFractionRankReview(family);
  assert.equal(next.length,10,family);
  assert.equal(new Set(next.map(q=>q.id)).size,10,family);
  assert.deepEqual(histogram(before),beforeBins[family],family);
  assert.deepEqual(histogram(next),[2,3,2,3],family);
  for(const [i,q] of next.entries()){
   const old=before[i];
   assert.equal(q.id,old.id);assert.equal(q.prompt,old.prompt);assert.equal(q.correct,old.correct);
   assert.equal(q.options[q.correct],old.options[old.correct]);
   assert.equal(q.explanation,old.explanation);assert.equal(q.wrongExplanation,old.wrongExplanation);
   assert.equal(q.familyId,family);assert.equal(q.level,old.level);
   assert.equal(q.candidateOnly,true);assert.equal(q.reviewStatus,'REVIEW');
   const {key,option_index}=checkFraction(q);
   assert.equal(option_index,q.correct);
   assert.equal(q.options[q.correct],key);
   assert.ok(q.explanation.endsWith(' Resultado: '+key+'.'),q.id);
   assert.equal(q.optionExplanations[q.correct],q.explanation);
   assert.equal(Object.keys(q.optionExplanations).length,4);
   for(let j=0;j<4;j++){
    if(j===q.correct)continue;
    const message=q.optionExplanations[j];
    assert.ok(message.endsWith(' '+q.explanation),q.id+' '+j);
    assert.ok(message.length>q.explanation.length+1,q.id+' '+j);
    assert.match(q.options[j],/^\d+(?:\/\d+)?$/,q.id+' '+j);
    assert.notEqual(value(q.options[j]),value(key),q.id+' '+j);
   }
   assert.throws(()=>checkFraction({...q,correct:(q.correct+1)%4}),/incorrect key/,q.id);
   const duplicate=q.options.slice();duplicate[(q.correct+1)%4]=duplicate[q.correct];
   assert.throws(()=>checkFraction({...q,options:duplicate}),/equivalent options/,q.id);
   const stale=structuredClone(before);stale[i].prompt+='!';
   assert.throws(()=>projectFractionRankReview(family,stale),/source drift/,family);
   console.log('ADM_R208_RANK_ID '+JSON.stringify({id:q.id,family,level:q.level,prior:digest(old),successor:digest(q),rank:q.options.filter(t=>value(t)<value(key)-1e-9).length,new_pass:0}));
  }
  repaired[family]=next;
  console.log('ADM_R208_RANK '+JSON.stringify({family,level:next[0].level,items:10,histogram:[2,3,2,3],new_pass:0}));
 }
 assert.throws(()=>projectFractionRankReview('r208-comparacion'),/unsupported fraction rank family/);
 assert.throws(()=>projectFractionRankReview('r208-desconocida'),/unsupported fraction rank family/);
 const all=[...Object.values(repaired).flat(),...cohort.filter(q=>q.familyId==='r208-comparacion')];
 assert.equal(all.length,150);
 assert.equal(new Set(all.map(q=>q.id)).size,150);
 assert.equal(new Set(all.map(tuple)).size,150);
 for(const level of ['basico','intermedio','avanzado']){
  const pool=all.filter(q=>q.level===level);
  assert.equal(pool.length,50,level);
  assert.equal(new Set(pool.map(tuple)).size,50,level);
  let seed=213;
  const forms=measureFiveSessions(pool,(b,h)=>assembleFreshStudy(b,{area:'matematicas',topic:'Aritmética',subtopic:'Fracciones',level},h,()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)));
  assert.equal(forms.complete,true,level);
  assert.equal(forms.distinct,50,level);
 }
});

import {recoverFractions,studyProjection,reviewShortForm} from '../qa/certification/fractions-r208-dossiers.mjs';
test('R208 M2 reconciles rank successors, FV1 and individual causal decisions without activating either bank',()=>{
 const bank=studyProjection();
 const {dossiers,queue}=recoverFractions(bank);
 assert.equal(queue.unique_ids,150);
 assert.equal(queue.new_pass,0);
 const pending={};
 for(const row of dossiers.records){
  assert.equal(row.content_hash,digest(bank.find(q=>q.id===row.id)));
  assert.equal(row.criteria.B.oracle_status,'VERIFIED');
  assert.equal(row.browser_paths_observed,8);
  assert.equal(row.semantic_status,'REVIEW');
  if(!row.pending.includes('H'))assert.match(row.criteria.H.reason,/intermedio-4-|basico-0-/.test(row.id)?/p. 56, pregunta 36/:/pregunta 39/);
  for(const k of row.pending)pending[k]=(pending[k]??0)+1;
 }
 assert.equal(dossiers.records.filter(r=>r.prior_hash!==r.content_hash).length,134);
 assert.deepEqual(pending,{C:22,G:10,H:10});
 assert.equal(queue.adm_operational.admission_candidates,128);
 const flagged=dossiers.records.filter(r=>r.range_clue);
 assert.deepEqual(flagged.map(r=>r.id.replace('adm-r208-fracciones-','')).sort(),[
  'avanzado-2-0','avanzado-2-5','avanzado-3-4','avanzado-3-8','avanzado-3-9',
  'basico-0-5','basico-2-0','basico-2-1','basico-2-2','basico-2-3','basico-2-5','basico-2-8'
 ]);
 for(const r of flagged){
  assert.deepEqual(r.pending,['C']);
  assert.equal(r.criteria.C.score,2);
  assert.equal(r.criteria.H.score,3);
  assert.notEqual(r.decision,'SUBMIT_NATIVE_ADJUDICATION');
 }
 for(const family of ['parte-entero','simplificacion','fraccion-restante','recuperacion-total']){
  const group=bank.filter(q=>q.familyId==='r208-'+family);
  assert.equal(group.length,10);
  for(const q of group){
   const row=dossiers.records.find(x=>x.id===q.id);
   const pc={objective:row.review_nodes.split('/')[0]};
   assert.equal(reviewShortForm(q,pc).rangeClue,!!row.range_clue);
   assert.throws(()=>reviewShortForm(q,{objective:'FR-02'}));
   assert.throws(()=>reviewShortForm({...q,correct:(q.correct+1)%4},pc));
   assert.throws(()=>reviewShortForm({...q,level:'intermedio'},pc));
   assert.throws(()=>reviewShortForm({...q,familyId:'r208-comparacion'},pc));
  }
 }
 const equivalent=bank.filter(q=>q.familyId==='r208-equivalencia');
 assert.equal(equivalent.length,10);
 for(const q of equivalent){
  const row=dossiers.records.find(r=>r.id===q.id);
  assert.match(row.criteria.H.reason,/p. 54, pregunta 26/);
  assert.equal(row.decision,'SUBMIT_NATIVE_ADJUDICATION');
  const check=(delta,objective='FR-01')=>reviewShortForm({...q,...delta},{objective});
  assert.throws(()=>check({},'FR-02'));
  for(const delta of [{level:'avanzado'},{familyId:'r208-comparacion'},
   {correct:(q.correct+1)%4},{options:q.options.with((q.correct+1)%4,q.options[q.correct])},
   {prompt:q.prompt.replace(/= .+?\./,'= ?/0.')}])assert.throws(()=>check(delta));
  assert.equal(check({prompt:'Otra tarea'}),null);
 }
 const priors=studyProjection(projectFractionRankReview);
 const changes=bank.filter((q,i)=>digest(q)!==digest(priors[i]));
 assert.equal(changes.length,26);
 let priorClues=0;
 for(const [i,q] of bank.entries()){
  const row=dossiers.records.find(x=>x.id===q.id);
  if(row.pending.length)continue;
  const pc={objective:row.review_nodes.split('/')[0]};
  if(reviewShortForm(priors[i],pc)?.rangeClue)priorClues++;
  assert.ok(!reviewShortForm(q,pc)?.rangeClue);
  assert.equal(row.criteria.E.reason.includes('Sumaste el numerador al total.'),false);
  assert.ok(!Object.values(q.optionExplanations).some(t=>t.includes('Sumaste el numerador al total.')));
  assert.deepEqual([q.prompt,q.correct,q.explanation],[priors[i].prompt,priors[i].correct,priors[i].explanation]);
 }
 assert.equal(priorClues,13);
 assert.throws(()=>recoverFractions(priors),/unreviewed successor/);
 for(const family of new Set(changes.map(q=>q.familyId))){
  const bins=histogram(bank.filter(q=>q.familyId===family));
  assert.ok(bins.filter(Boolean).length>=3&&Math.max(...bins)<=5);
 }
 const stale=recoverFractions(bank,()=> 'stale UI');
 assert.equal(stale.queue.adm_operational.admission_candidates,0);
 assert.ok(stale.dossiers.records.every(r=>r.pending.includes('H')));
 for(const f of ['r208-comparacion','r208-cociente']){
  const i=bank.findIndex(q=>q.familyId===f);
  const altered=structuredClone(bank);
  altered[i].correct=(altered[i].correct+1)%4;
  assert.throws(()=>recoverFractions(altered),/browser lineage|unreviewed successor/);
 }
 assert.throws(()=>recoverFractions(bank.with(1,bank[0])));
 assert.throws(()=>recoverFractions(bank.slice(1)));
 console.log('ADM_R208_M2',JSON.stringify({ids:queue.unique_ids,pending,paths:1200,new_pass:0}));
});

import {readNativeAdmissionSegment as readFractionSegment} from '../qa/certification/native-admission-segment-current.mjs';
import {projectReviewedFractions,reviewedStudy,verifySuccessorFeedback} from '../qa/certification/fractions-r208-teacher.mjs';
import {prepareArithmeticTeacherBundle} from '../scripts/export-revision-docente.mjs';
import {readFileSync as readEvidence} from 'node:fs';
test('R208 M2 updates only the 150 reviewed records on the teacher surface, never the exam',()=>{
 const original=prepareArithmeticTeacherBundle(),before=digest(original);
 const output=projectReviewedFractions(original);
 assert.equal(digest(original),before);
 const segment=readFractionSegment('MATEMATICAS-01-FRACCIONES','estudio');
 const bank=new Map(reviewedStudy(segment).map(q=>[q.id,q]));
 const updates=output.rows.filter((r,i)=>r!==original.rows[i]);
 assert.equal(updates.length,150);
 const last=new Set(segment.records.slice(128).map(r=>r.id));
 const previous=updates.filter(r=>!last.has(r.id));
 assert.equal(previous.length,128);
 assert.equal(last.size,22);
 for(const id of last){
  const q=bank.get(id);
  verifySuccessorFeedback(q);
  for(let i=0;i<4;i++)if(i!==q.correct){
   assert.throws(()=>verifySuccessorFeedback({...q,correct:i}));
   assert.throws(()=>verifySuccessorFeedback({...q,optionExplanations:{...q.optionExplanations,[i]:'alterado'}}));
  }
 }
 const short=previous.filter(r=>['r208-parte-entero','r208-simplificacion','r208-fraccion-restante','r208-recuperacion-total'].includes(bank.get(r.id).familyId));
 assert.equal(short.length,28);
 const prior=new Map(original.rows.map(row=>[row.id,row]));
 assert.equal(short.filter(r=>r.hash!==prior.get(r.id).hash).length,26);
 for(const r of short){
  const old=prior.get(r.id);
  assert.equal(r.options[r.correct],old.options[old.correct]);
  assert.equal(r.prompt,old.prompt);
 }
 assert.equal(output.rows.filter(r=>r.subtopic==='Fracciones'&&prior.get(r.id)===r).length,0);
 const additional=updates.filter(r=>bank.get(r.id).familyId==='r208-equivalencia');
 assert.equal(additional.length,10);
 assert.equal(previous.filter(r=>!additional.includes(r)&&!short.includes(r)).length,90);
 assert.ok(additional.every(r=>r.level==='basico'&&r.candidate_only&&r.review_status==='REVIEW_DOCENTE'));
 assert.deepEqual(['basico','intermedio','avanzado'].map(l=>updates.filter(q=>q.level===l).length),[50,50,50]);
 for(const r of updates){
  const q=bank.get(r.id);
  assert.deepEqual([r.subtopic,r.role,r.level,r.hash,r.candidate_only,r.review_status],
    ['Fracciones','estudio',q.level,digest(q),true,'REVIEW_DOCENTE']);
  assert.deepEqual([r.prompt,r.options,r.correct,r.explanation,r.optionExplanations],[q.prompt,q.options,q.correct,q.explanation,q.optionExplanations]);
 }
 const bad=structuredClone(original);
 const target=bad.rows.find(q=>q.id===updates[0].id);
 target.hash='0'.repeat(64);
 assert.throws(()=>projectReviewedFractions(bad));
 target.id='unexpected-id';
 assert.throws(()=>projectReviewedFractions(bad),/missing reviewed IDs/);
 for(const change of [a=>a.source.final_study.successors[0].prior="0".repeat(64),a=>a.source.short_forms_28.prior_segment="0".repeat(64),a=>a.records[102].dossier_sha256="0".repeat(64),a=>a.records.pop(),a=>a.records.at(-1).reviewed_content_hash="0".repeat(64),a=>a.source.equivalence.prior_segment="0".repeat(64),a=>a.records.push(a.records[0]),a=>a.records[0].oracle_status='REVIEW',a=>a.records[0].dossier_sha256='0'.repeat(64)]){
  assert.throws(()=>projectReviewedFractions(original,p=>{
   const raw=readEvidence(new URL('../'+p,import.meta.url));
   if(!p.includes('FRACCIONES-estudio'))return raw;
   const a=JSON.parse(raw);change(a);return JSON.stringify(a);
  }));
 }
});

import {admitFractionStudy, fractionStudySources} from '../qa/certification/fractions-r208-practice.mjs';
import {projectProportionsStudySources} from '../scripts/export-revision-docente.mjs';
test('R208 Pages only selects exact Study successors, rejects drift and exhausts each level',async()=>{
 const segment=readFractionSegment('MATEMATICAS-01-FRACCIONES','estudio');
 const bank=reviewedStudy(segment);
 const rows=projectReviewedFractions(prepareArithmeticTeacherBundle()).rows.filter(q=>q.subtopic==='Fracciones');
 const live=admitFractionStudy(segment,bank,rows,[]);
 assert.throws(()=>admitFractionStudy(segment,bank,rows,[{...live[0],id:'overlap'}]));
 assert.throws(()=>admitFractionStudy(segment,bank,rows.slice(1),[]));
 const bad=structuredClone(rows);bad[100].correct=(bad[100].correct+1)%4;
 assert.throws(()=>admitFractionStudy(segment,bank,bad,[]),/teacher mismatch/);
 assert.ok(live.every(q=>!q.candidateOnly&&!q.reviewStatus&&q.bankRole!=='simulacro'));
 const anchor='export function nextStudy({area,topic,subtopic,level,history=[]}){';
 const scoped='if(area==="matematicas"&&topic==="Aritmética"&&subtopic==="Proporciones"){';
 const pool='const pool=APPROVED_PROPORTIONS.filter(q=>q.level===level),used=new Set(history),remaining=pool.filter(q=>!used.has(q.id)),counts=new Map();';
 const testBank=['import {APPROVED_PROPORTIONS} from "./approvedProportions.js";',anchor,scoped,pool,
 ' const eligible=remaining;return {question:eligible[0]??null,exhausted:!eligible.length};',' }',' return null;','}'].join('\n');
 const input=projectProportionsStudySources(testBank,readEvidence(new URL('../src/main.js',import.meta.url),'utf8'));
 const generated=fractionStudySources(input.bank,input.ui);
 assert.throws(()=>fractionStudySources(generated.bank,generated.ui));
 const code=generated.bank.replace(/^import .*$/gm,'');
 const selector=await import('data:text/javascript;base64,'+Buffer.from('const FRACTIONS_STUDY='+JSON.stringify(live)+';\n'+code).toString('base64'));
 for(const level of ['basico','intermedio','avanzado']){
  const scope={area:'matematicas',topic:'Aritmética',subtopic:'Fracciones',level},history=[];
  for(let i=0;i<50;i++){
   const pick=selector.nextStudy({...scope,history});
   assert.equal(pick.question.level,level);assert(!history.includes(pick.question.id));history.push(pick.question.id);
  }
  assert.equal(selector.nextStudy({...scope,history}).question,null);
  assert.equal(selector.fractionStudyAvailability({...scope,area:'espanol'},history),null);
 }
});

import {reconcileFractionStudy} from '../qa/certification/fractions-r208-practice.mjs';
test('R208 Study reconciles the exact published pair and rejects altered receipts and collisions',()=>{
 const proof=JSON.parse(readEvidence(new URL('../qa/certification/evidence/ADM-MATEMATICAS-01-FRACCIONES-estudio-publication-e1.json',import.meta.url)));
 const segment=readFractionSegment('MATEMATICAS-01-FRACCIONES','estudio');
 const bank=reviewedStudy(segment);
 const rows=projectReviewedFractions(prepareArithmeticTeacherBundle()).rows.filter(q=>q.subtopic==='Fracciones');
 const check=(p,other=[])=>reconcileFractionStudy(segment,bank,rows,other,p);
 const result=check(proof);
 assert.equal(result.semantic_pass,150);
 assert.equal(result.full_exam_enabled,false);
 assert.ok(result.admissions.every(r=>r.teacher_status==='PENDING'&&r.empirical_status==='NOT_RUN'));
 assert.throws(()=>check(proof,[bank[0]]),/overlap/);
 for(const change of [p=>p.pages.marker='0'.repeat(40),p=>p.records.pop(),p=>p.records[7].criteria_scores='33333332',
    p=>p.records[101].content_hash=p.records[100].content_hash,p=>p.ci.run++]) {
   const copy=structuredClone(proof);change(copy);assert.throws(()=>check(copy),/receipt drift/);
 }
});
