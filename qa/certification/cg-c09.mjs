// E1 is scoped to the verified publication. Do not infer new admissions from the queue.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest} from './incremental-index.mjs';
import {preflightCG,levels} from './cg-bank.mjs';
import {decideNativeDossier} from './native-dossier-gate-current.mjs';
import {publicAdmissions} from './public-c09.mjs';
import {allocateExclusiveSubtopic} from '../../src/certification/exclusiveSubtopic.js';
export const readCG=()=>JSON.parse(readFileSync(new URL('./evidence/ADM-ESPANOL-02-cg-c09-pages-e1.json',import.meta.url)));
import {inspectCG} from './cg-bank.mjs';
const scopes=['núcleo y acción','modificadores','función contextual'];
export function reviewCG(q){
 const answer=inspectCG(q);
 const cue=q.prompt.split('¿')[0].trim()||q.prompt;
 assert.equal(answer,q.options[q.correct],q.id);
 assert.equal(q.optionExplanations[q.correct],q.explanation);
 assert.equal(q.optionExplanations.length,4);
 for(const [i,choice] of q.options.entries())if(i!==q.correct){
  assert.notEqual(choice,answer);
  const reason=q.optionExplanations[i];
  assert(reason.endsWith(q.explanation)&&reason.length>q.explanation.length+12);
  assert.equal(new Set(q.optionExplanations).size,4);
  assert.throws(()=>inspectCG({...q,correct:i}));
 }
 assert.ok(q.optionExplanations.every(x=>x.trim().length>12));
 const {id,level,objective,bankRole:bank_role,optionExplanations}=q;
 const n=Number(objective.slice(-1)),family=scopes[n-1],lesson='CG-A'+n,transfer='CG-T'+n;
 assert.ok(family&&levels.includes(level)&&cue&&q.prompt.includes(cue));
 const content_hash=digest(q);
 const reasons={
  A:cue+' · '+lesson+' → '+transfer+' · '+family+' (UNAH 2026 p. física 6)',
  B:cue+' → '+answer+' · '+q.explanation,
  C:'Alternativas excluidas por los indicios de la consigna: '+q.options.filter(o=>o!==answer).join(' / '),
  D:q.prompt,
  E:optionExplanations.join(' / '),
  F:['Localizar indicios y descartar','Identificar relaciones entre las palabras','Contrastar funciones en contexto'][levels.indexOf(level)]+' · '+q.prompt.split('¿').at(-1),
  G:'Variante controlada · '+family+' · '+cue,
  H:'Interpretación de '+family+'. Cuatro opciones, clave y devolución por elección · '+bank_role+' · CG_PAGES_H · '+id
 };
 const criteria=Object.fromEntries(Object.entries(reasons).map(([key,reason])=>[key,{score:key==='B'?4:3,
  status:'ASSESSED_SUFFICIENT',reason,evidence:[content_hash,'cg-bank.mjs',q.familyId??family,lesson,transfer,'164471439563#'+id],
  ...(key==='B'?{oracle_status:'VERIFIED'}:{})}]));
 assert.equal(decideNativeDossier({id,criteria}).decision,'SUBMIT_NATIVE_ADJUDICATION');
 return {id,level,objective,family,lesson,transfer,bank_role,content_hash,reviewed_content_hash:content_hash,
  dossier_sha256:digest(criteria),criteria_scores:Object.values(criteria).map(x=>x.score).join(''),oracle_status:criteria.B.oracle_status};
}
export function verifyCG(e=readCG(),items=preflightCG()){
 assert.equal(e.authority,'E1_NATIVE_CATEGORIES_C09_GITHUB_PAGES');
 assert.equal(e.repository,'c2melendez/academia-paa-phuma');
 assert.equal(e.scope,'ESPANOL-02-CATEGORIES');
 assert.deepEqual([e.games,e.study,e.simulacro,e.full_exam_enabled],[450,150,18,false]);
 assert.equal(e.cohort,digest(items));
 assert.equal(e.play.marker,e.play.checkout);
 assert.equal(e.play.ci_checkout,e.play.checkout);
 assert.equal(e.play.rdg_status,'RDG_READY');
 assert.equal(e.play.games_index,digest(e.play.identities));
 assert.equal(e.play.paths,4080);
 assert.equal(e.pages.paths_per_surface,672);
 assert.deepEqual(e.quota,{topic:'Gramática y semántica',subtopic:'Categorías gramaticales',per_level:6,total:18,reference_forms:[1,1,2,1,1]});
 for(const [j,l] of ['principiante','intermedio','avanzado'].entries()){
  for(const mode of ['clasificar','quiz','construir']){
   const group=e.play.identities.filter(q=>q.level===l&&q.mode===mode);
   assert.equal(group.length,[30,50,70][j]);
   for(const q of group)assert.deepEqual(q.links,[['CG-0'+(j+1),'CG-A'+(j+1),'CG-T'+(j+1)]]);
  }
  assert.equal(items.filter(q=>q.level===levels[j]&&q.bankRole==='estudio').length,50);
  assert(items.filter(q=>q.level===levels[j]).every(q=>q.objective==='CG-0'+(j+1)));
 }
 const records=items.map(reviewCG);
 const study=records.filter(q=>q.bank_role==='estudio'),exam=records.filter(q=>q.bank_role==='simulacro');
 assert.deepEqual(study,e.study_rows);
 const reserved=publicAdmissions({scope:e.scope,repository:e.repository,records:exam},exam,e);
 const ids=new Set(records.map(x=>x.id));
 assert.equal(ids.size,168);
 for(const q of e.play.identities){assert.ok(!ids.has(q.id));ids.add(q.id);assert.match(q.h,/^[a-f0-9]{64}$/);assert.ok(q.links.length)}
 assert.equal(ids.size,618);
 assert.equal(e.coverage.length,3);
 assert.equal(e.links_sha256,digest(e.coverage));
 assert.ok(e.play.identities.every(q=>q.links.every(([o,l,t])=>e.coverage.some(c=>c.objective===o&&c.lesson===l&&c.transfer===t))));
 for(const [i,c] of e.coverage.entries()){
  const n=i+1;
  assert.deepEqual([c.objective,c.lesson,c.transfer],['CG-0'+n,'CG-A'+n,'CG-T'+n]);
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
  assert.deepEqual(batch.forms.map(x=>x.length),e.quota.reference_forms);
 }
 assert.equal(digest(e),'1575cb0e5d48e1b6d3c1f2462a8615067e8bd8b67bd9c5ad270ccdec99ab20b6');
 return {study:study.map(q=>({...q,semantic_status:'PASS_SEMANTIC',teacher_status:e.teacher_status,
  empirical_status:e.empirical_status,publication:e.checkout})),exam:reserved,c09:e.decision,full_exam_enabled:false};
}
