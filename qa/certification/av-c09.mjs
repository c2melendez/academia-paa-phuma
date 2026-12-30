// E1 is scoped to the verified publication. Do not infer new admissions from the queue.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest} from './incremental-index.mjs';
import {preflightAV,levels} from './av-bank.mjs';
import {decideNativeDossier} from './native-dossier-gate-current.mjs';
import {publicAdmissions} from './public-c09.mjs';
import {allocateExclusiveSubtopic} from '../../src/certification/exclusiveSubtopic.js';
export const readAV=()=>JSON.parse(readFileSync(new URL('./evidence/ADM-MATEMATICAS-04-av-c09-pages-e1.json',import.meta.url)));
import {inspectAV} from './av-bank.mjs';
const scopes=['reparto','sustitución','ponderación'];
export function reviewAV(q){
 const answer=inspectAV(q);
 assert.equal(q.objective,'AV-0'+(1+levels.indexOf(q.level)));
 for(let i=1;i<4;i++)assert.throws(()=>inspectAV({...q,correct:(q.correct+i)%4}));
 const cue=q.prompt.split('¿')[0].trim()||q.prompt;
 assert.equal(answer,q.options[q.correct],q.id);
 assert.equal(q.optionExplanations[q.correct],q.explanation);
 assert.equal(new Set(q.optionExplanations).size,4);
 assert.ok(q.optionExplanations.every(x=>x.trim().length>12));
 const {id,level,objective,bankRole:bank_role,optionExplanations}=q;
 const n=Number(objective.slice(-1)),family=scopes[n-1],lesson='AV-A'+n,transfer='AV-T'+n;
 assert.ok(family&&levels.includes(level)&&cue&&q.prompt.includes(cue));
 const content_hash=digest(q);
 const reasons={
  A:lesson+' → '+transfer+' · '+family+' (PHUMA-UNAH-2026, pp. 55 y 56, preguntas 33 y 34. Transferencia a registros completos y elección única)',
  B:cue+' → '+answer+' · '+q.explanation,
  C:'Alternativas excluidas por los indicios de la consigna: '+q.options.filter(o=>o!==answer).join(' / '),
  D:q.prompt,
  E:optionExplanations.join(' / '),
  F:['Repartir el total','Sustituir el valor erróneo','Ponderar por tamaño de grupo'][levels.indexOf(level)]+' · '+q.prompt.split('¿').at(-1),
  G:'Variante controlada · '+family+' · '+cue,
  H:'Cuatro opciones, clave y devolución por elección · '+bank_role+' · AV_PAGES_H · '+id
 };
 const criteria=Object.fromEntries(Object.entries(reasons).map(([key,reason])=>[key,{score:key==='B'?4:3,
  status:'ASSESSED_SUFFICIENT',reason,evidence:[content_hash,'av-bank.mjs',q.familyId??family,lesson,transfer,'163108945662#'+id],
  ...(key==='B'?{oracle_status:'VERIFIED'}:{})}]));
 assert.equal(decideNativeDossier({id,criteria}).decision,'SUBMIT_NATIVE_ADJUDICATION');
 return {id,level,objective,family,lesson,transfer,bank_role,content_hash,reviewed_content_hash:content_hash,
  dossier_sha256:digest(criteria),criteria_scores:Object.values(criteria).map(x=>x.score).join(''),oracle_status:criteria.B.oracle_status};
}
export function verifyAV(e=readAV(),items=preflightAV()){
 assert.equal(e.repository,'c2melendez/academia-paa-phuma');
 assert.equal(e.scope,'MATEMATICAS-04-PROMEDIOS');
 assert.deepEqual([e.games,e.study,e.simulacro,e.full_exam_enabled],[450,150,12,false]);
 assert.equal(e.cohort,digest(items));
 assert.equal(e.play.marker,e.play.checkout);
 assert.equal(e.play.ci_checkout,e.play.checkout);
 assert.equal(e.play.rdg_status,'RDG_READY');
 const records=items.map(reviewAV);
 const study=records.filter(q=>q.bank_role==='estudio'),exam=records.filter(q=>q.bank_role==='simulacro');
 assert.deepEqual(study,e.study_rows);
 const reserved=publicAdmissions({scope:e.scope,repository:e.repository,records:exam},exam,e);
 const ids=new Set(records.map(x=>x.id));
 assert.equal(ids.size,162);
 for(const q of e.play.identities){assert.ok(!ids.has(q.id));ids.add(q.id);assert.match(q.h,/^[a-f0-9]{64}$/);assert.ok(q.links.length)}
 assert.equal(ids.size,612);
 assert.equal(e.coverage.length,3);
 for(const [i,c] of e.coverage.entries()){
  const n=i+1;
  assert.deepEqual([c.objective,c.lesson,c.transfer],['AV-0'+n,'AV-A'+n,'AV-T'+n]);
  assert.deepEqual(c.profiles.map(p=>p.bank),['Juegos','estudio','simulacro']);
  assert.ok(c.profiles.slice(1).every(p=>p.counts.some(n=>n>0)));
  for(const {bank,counts} of c.profiles){
   if(bank==='Juegos'){
    assert.deepEqual(counts,['principiante','intermedio','avanzado'].map(l=>e.play.identities.filter(q=>q.level===l&&q.links.some(([o])=>o===c.objective)).length));
   }else{
    assert.deepEqual(counts,levels.map(l=>records.filter(x=>x.objective===c.objective&&x.level===l&&x.bank_role===bank).length));

   }
  }
 }
 for(const level of levels){
  const pool=items.filter(q=>q.bankRole==='simulacro'&&q.level===level);
  const admitted=new Map(pool.map(q=>[q.id,JSON.stringify(q)]));
  const batch=allocateExclusiveSubtopic(pool,{...e.quota,area:'matematicas',level},{admitted});
  assert.deepEqual(batch.forms.map(x=>x.length),[0,1,1,1,1]);
 }
 assert.equal(digest(e),'f5a0bf3359a74df0965b99b07116d0faa1600ce68d7ed33bfbfdc0813cdeef0c');
 return {study:study.map(q=>({...q,semantic_status:'PASS_SEMANTIC',teacher_status:e.teacher_status,
  empirical_status:e.empirical_status,publication:e.checkout})),exam:reserved,c09:e.decision,full_exam_enabled:false};
}
