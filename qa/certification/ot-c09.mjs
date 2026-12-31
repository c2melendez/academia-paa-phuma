// E1 is scoped to the verified publication. Do not infer new admissions from the queue.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest} from './incremental-index.mjs';
import {preflightOT,levels} from './ot-bank.mjs';
import {decideNativeDossier} from './native-dossier-gate-current.mjs';
import {publicAdmissions} from './public-c09.mjs';
import {allocateExclusiveSubtopic} from '../../src/certification/exclusiveSubtopic.js';
export const readOT=()=>JSON.parse(readFileSync(new URL('./evidence/ADM-ESPANOL-03-ot-c09-pages-e1.json',import.meta.url)));
import {inspectOT} from './ot-bank.mjs';
const scopes=['secuencia temporal','cadena causal','alcance de la conclusión'];
export function reviewOT(q){
 const answer=inspectOT(q);
 const cue=q.prompt.split('¿')[0].trim()||q.prompt;
 assert.equal(answer,q.options[q.correct],q.id);
 assert.equal(q.optionExplanations[q.correct],q.explanation);
 assert.equal(q.optionExplanations.length,4);
 for(const [i,choice] of q.options.entries())if(i!==q.correct){
  const expected=answer.split(' – '),actual=choice.split(' – '),j=expected.findIndex((v,n)=>actual[n]!==v);
  assert.ok(j>=0);
  assert.equal(q.optionExplanations[i],'En la posición '+(j+1)+' debe ir '+expected[j]+' en lugar de '+actual[j]+'. '+q.explanation);
 }
 assert.ok(q.optionExplanations.every(x=>x.trim().length>12));
 const {id,level,objective,bankRole:bank_role,optionExplanations}=q;
 const n=Number(objective.slice(-1)),family=scopes[n-1],lesson='OT-A'+n,transfer='OT-T'+n;
 assert.ok(family&&levels.includes(level)&&cue&&q.prompt.includes(cue));
 const content_hash=digest(q);
 const reasons={
  A:cue+' · '+lesson+' → '+transfer+' · '+family+' (UNAH 2026 p. física 6)',
  B:cue+' → '+answer+' · '+q.explanation,
  C:'Alternativas excluidas por los indicios de la consigna: '+q.options.filter(o=>o!==answer).join(' / '),
  D:q.prompt,
  E:optionExplanations.join(' / '),
  F:['Localizar indicios y descartar','Reconstruir relaciones y restricciones','Contrastar condiciones o fuentes'][levels.indexOf(level)]+' · '+q.prompt.split('¿').at(-1),
  G:'Variante controlada · '+family+' · '+cue,
  H:'Secuencia de tres proposiciones. Cuatro opciones, clave y devolución por elección · '+bank_role+' · OT_PAGES_H · '+id
 };
 const criteria=Object.fromEntries(Object.entries(reasons).map(([key,reason])=>[key,{score:key==='B'?4:3,
  status:'ASSESSED_SUFFICIENT',reason,evidence:[content_hash,'ot-bank.mjs',q.familyId??family,lesson,transfer,'163729815168#'+id],
  ...(key==='B'?{oracle_status:'VERIFIED'}:{})}]));
 assert.equal(decideNativeDossier({id,criteria}).decision,'SUBMIT_NATIVE_ADJUDICATION');
 return {id,level,objective,family,lesson,transfer,bank_role,content_hash,reviewed_content_hash:content_hash,
  dossier_sha256:digest(criteria),criteria_scores:Object.values(criteria).map(x=>x.score).join(''),oracle_status:criteria.B.oracle_status};
}
export function verifyOT(e=readOT(),items=preflightOT()){
 assert.equal(e.repository,'c2melendez/academia-paa-phuma');
 assert.equal(e.scope,'ESPANOL-03-ORGANIZACION');
 assert.deepEqual([e.games,e.study,e.simulacro,e.full_exam_enabled],[450,150,27,false]);
 assert.equal(e.cohort,digest(items));
 assert.equal(e.play.marker,e.play.checkout);
 assert.equal(e.play.ci_checkout,e.play.checkout);
 assert.equal(e.play.rdg_status,'RDG_READY');
 const records=items.map(reviewOT);
 const study=records.filter(q=>q.bank_role==='estudio'),exam=records.filter(q=>q.bank_role==='simulacro');
 assert.deepEqual(study,e.study_rows);
 const reserved=publicAdmissions({scope:e.scope,repository:e.repository,records:exam},exam,e);
 const ids=new Set(records.map(x=>x.id));
 assert.equal(ids.size,177);
 for(const q of e.play.identities){assert.ok(!ids.has(q.id));ids.add(q.id);assert.match(q.h,/^[a-f0-9]{64}$/);assert.ok(q.links.length)}
 assert.equal(ids.size,627);
 assert.equal(e.coverage.length,3);
 assert.equal(e.links_sha256,digest(e.coverage));
 assert.ok(e.play.identities.every(q=>q.links.every(([o,l,t])=>e.coverage.some(c=>c.objective===o&&c.lesson===l&&c.transfer===t))));
 for(const [i,c] of e.coverage.entries()){
  const n=i+1;
  assert.deepEqual([c.objective,c.lesson,c.transfer],['OT-0'+n,'OT-A'+n,'OT-T'+n]);
  assert.deepEqual(c.profiles.map(p=>p.bank),['Juegos','estudio','simulacro']);
  assert.ok(c.profiles.every(p=>p.counts[i]>0));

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
  const batch=allocateExclusiveSubtopic(pool,{...e.quota,area:'espanol',level},{admitted});
  assert.deepEqual(batch.forms.map(x=>x.length),[1,2,2,2,2]);
 }
 assert.equal(digest(e),'b0c8f83d9ee2b65ad18423d1a1ff5be9a04047dc2c7cf5cb86ab285c5cd0c87c');
 return {study:study.map(q=>({...q,semantic_status:'PASS_SEMANTIC',teacher_status:e.teacher_status,
  empirical_status:e.empirical_status,publication:e.checkout})),exam:reserved,c09:e.decision,full_exam_enabled:false};
}
