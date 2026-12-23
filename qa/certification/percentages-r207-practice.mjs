import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rankItems} from './adm-arithmetic-rank-difficulty.mjs';
import {inspectPercentageRankCausal,checkPercentage} from './percentages-r207-oracle.mjs';
import {digest} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate-current.mjs';

const observed=k=>new Map(JSON.parse(readFileSync(new URL('./evidence/ADM-arithmetic-rank-'+k+'-observed.json',import.meta.url))).records.map(r=>[r.id,r]));
// Reopen C and E on the same stimuli. Keep the reviewed key and its position.
function repair(q){
 const [a,b,c,d]=q.prompt.match(/\d+/g).map(Number),k=Number(q.options[q.correct]);
 const pairs={
  'r207-complemento':[[a*b/100,'Informaste el volumen usado.'],[a*(100-2*b)/100,'Descontaste dos veces el volumen usado.'],[k+a/20,'Restaste cinco puntos porcentuales de menos.']],
  'r207-aumento':[[a*(100+2*b)/100,'Duplicaste el aumento.'],[k-a/20,'Aplicaste cinco puntos porcentuales de menos.'],[a+b,'Sumaste la tasa como si fueran lempiras.']],
  'r207-total-inverso':[[k+a,'Volviste a sumar la parte ya incluida en el total.'],[k-a,'Calculaste solo los libros restantes.'],[k/2,'Duplicaste la tasa al despejar el total.']],
  'r207-precio-inicial':[[b*(100+a)/100,'Reintegraste la tasa sobre el precio rebajado.'],[k+b,'Sumaste al total el pago ya incluido.'],[k+a,'Al recuperar el precio agregaste la tasa como lempiras.']],
  'r207-cambio-de-base':[[a/2,'Omitiste el aumento previo.'],[a*(50+b)/100,'Calculaste la venta sobre la cantidad original.'],[a*(100+b)/100,'Omitiste la venta.']],
  'r207-promedio-ponderado':[[ (b+d)/2,'Diste el mismo peso a ambas sedes.'],[(3*b+d)/4,'Intercambiaste los pesos de las sedes.'],[(b+4*d)/5,'Contaste cuatro grupos grandes por uno pequeño en vez de tres por uno.']]
 }[q.familyId];
 if(!pairs)return q;
 const result=structuredClone(q);
 let j=Number(q.id.slice(-1));
 for(let i=0;i<4;i++)if(i!==q.correct){
  const [v,why]=pairs[j++%3];
  result.options[i]=String(v);
  result.optionExplanations[i]=why+' '+q.explanation;
 }
 return result;
}
export function reviewedPercentages(){
 const refs=Object.fromEntries(['G','H','E','F','C','D','PC-PF'].map(k=>[k,observed(k)]));
 return rankItems().filter(q=>q.subtopic==='Porcentajes').map(base=>{
  const id=base.id,prior=digest(base);
  const evidence=Object.fromEntries(Object.entries(refs).map(([k,m])=>[k,m.get(id)]));
  for(const [k,r] of Object.entries(evidence))if(k!=='F')assert.equal(r.content_hash,prior,id);
  assert.equal(evidence.G.G.status,'ASSESSED_SUFFICIENT');
  assert.equal(evidence.D.D.status,'ASSESSED_SUFFICIENT');
  inspectPercentageRankCausal(base);
  const q=repair(base),{key}=checkPercentage(q),p=evidence['PC-PF'];
  const like=q.options.filter(x=>x.length===String(key).length&&x.includes('.')===String(key).includes('.'));
  const wrong=q.options.flatMap((x,i)=>i===q.correct?[]:[q.optionExplanations[i].replace(q.explanation,'').trim()]);
  assert.equal(new Set(wrong).size,3);assert.ok(wrong.every(Boolean));
  assert.ok(like.length>1||(!evidence.C.form_signal&&q===base),id+' '+q.options);
  const form=q.familyId==='r207-promedio-ponderado'?'58/43 media y 56/36 tasa':q.level==='avanzado'?'56/36 tasa y 57/39 composición de operaciones':q.level==='intermedio'?'54/26 razón y 56/36 tasa':'56/36 porcentaje sobre una base';
  const reasons={
   A:[p.objective,p.operation,p.guided,p.transfer,'Guía Pre-U UNAH 2026 p.6'].join(' · '),
   B:q.prompt+' → '+key+' por reconstrucción racional exacta y única',
   C:q.options.join(' / ')+' · '+wrong.join(' '),
   D:'Datos y pregunta autosuficientes en texto. '+q.prompt,
   E:wrong.join(' ')+' '+q.explanation,
   F:q.level+' · '+evidence.F.qualitative_difficulty.inferences.join(', '),
   G:evidence.G.G.reason,
   H:'Guía Pre-U UNAH 2026 '+form+'. Problema verbal breve con datos explícitos, una cantidad pedida y cuatro alternativas numéricas. Analogía de formato, sin equivalencia psicométrica. '+q.familyId
  };
  const criteria=Object.fromEntries(Object.entries(reasons).map(([k,reason])=>[k,{score:k==='B'?4:3,status:'ASSESSED_SUFFICIENT',reason,evidence:[id,prior,digest(q),digest(evidence)],...(k==='B'?{oracle_status:'VERIFIED'}:{})}]));
  assert.equal(decideNativeDossier({id,criteria}).decision,'SUBMIT_NATIVE_ADJUDICATION');
  const {candidateOnly,reviewStatus,...live}=q;
  return {q,criteria,record:{id,level:q.level,bank_role:'estudio',objective:p.objective,criteria_scores:Object.values(criteria).map(c=>c.score).join(''),dossier_sha256:digest(criteria),oracle_status:'VERIFIED',reviewed_content_hash:digest(q),proposed_live_content_hash:digest(live),decision:'ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION',semantic_status:'REVIEW',teacher_status:'PENDING',empirical_status:'NOT_RUN'}};
 });
}

import {readNativeAdmissionSegment} from './native-admission-segment-current.mjs';
import {admitStudyRows} from './fractions-r208-practice.mjs';
import {validateTeacherBundle} from '../../src/revision-docente.js';
export function percentageProjection(bundle,other){
 const segment=readNativeAdmissionSegment('MATEMATICAS-01-PORCENTAJES','estudio');
 assert.equal(digest(segment),'7f44a67072b2539e015fe81dace705841f620b14479f094a0922cc8a0a3e6dca');
 const rows=reviewedPercentages();
 assert.deepEqual(rows.map(x=>x.record),segment.records);
 const reviewed=rows.map(x=>x.q);
 assert.equal(digest(bundle.rows.filter(r=>r.subtopic==='Porcentajes')),'2be8b332b67d8829d0822eee73e78d5b99284bc89761e9cdaefc9c09985947f1','R207 predecessor drift');
 const updated=bundle.rows.map(r=>{
  if(r.subtopic!=='Porcentajes')return r;
  const {q,record}=rows.find(x=>x.q.id===r.id);
  assert.equal(q.level,r.level);
  const {options,optionExplanations,explanation}=q;
  return {...r,prompt:q.prompt,correct:q.correct,objective:record.objective,hash:digest(q),options,optionExplanations,explanation};
 });
 const next=validateTeacherBundle({...bundle,rows:updated});
 const live=admitStudyRows(segment,reviewed,updated.filter(r=>r.subtopic==='Porcentajes'),other,'Porcentajes');
 return {live,bundle:next};
}
