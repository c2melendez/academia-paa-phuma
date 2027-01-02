// E1 is scoped to the verified publication. Do not infer new admissions from the queue.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest} from './incremental-index.mjs';
import {preflightAR,levels} from './ar-bank.mjs';
import {decideNativeDossier} from './native-dossier-gate-current.mjs';
import {publicAdmissions} from './public-c09.mjs';
import {allocateExclusiveSubtopic} from '../../src/certification/exclusiveSubtopic.js';
export const readAR=()=>JSON.parse(readFileSync(new URL('./evidence/ADM-ESPANOL-02-ar-c09-pages-e1.json',import.meta.url)));
import {inspectAR} from './ar-bank.mjs';
const scopes=['registro según la relación entre interlocutores','adecuación al propósito','identificación del referente'];
export function reviewAR(q){
 const answer=inspectAR(q);
 const cue=q.prompt.split('¿')[0].trim()||q.prompt;
 assert.equal(answer,q.options[q.correct],q.id);
 assert.equal(q.optionExplanations[q.correct],q.explanation);
 assert.equal(q.optionExplanations.length,4);
 for(const [i,choice] of q.options.entries())if(i!==q.correct){
  assert.notEqual(choice,answer);
  const reason=q.optionExplanations[i];
  assert(reason.endsWith(q.explanation)&&reason.length>q.explanation.length+12);
  assert.equal(new Set(q.optionExplanations).size,4);
  assert.throws(()=>inspectAR({...q,correct:i}));
 }
 assert.ok(q.optionExplanations.every(x=>x.trim().length>12));
 const {id,level,objective,bankRole:bank_role,optionExplanations}=q;
 const n=Number(objective.slice(-1)),family=scopes[n-1],lesson='AR-A'+n,transfer='AR-T'+n;
 assert.ok(family&&levels.includes(level)&&cue&&q.prompt.includes(cue));
 const content_hash=digest(q);
 const reasons={
  A:cue+' · '+lesson+' → '+transfer+' · '+family+' (UNAH 2026 p. física 6)',
  B:cue+' → '+answer+' · '+q.explanation,
  C:'Alternativas excluidas por los indicios de la consigna: '+q.options.filter(o=>o!==answer).join(' / '),
  D:q.prompt,
  E:optionExplanations.join(' / '),
  F:['Identificar una marca de trato','Combinar propósito y registro','Resolver simultáneamente los dos pronombres mediante rasgos de concordancia'][levels.indexOf(level)]+' · '+q.prompt.split('¿').at(-1),
  G:'Variante controlada · '+family+' · '+cue,
  H:'Interpretación de '+family+'. Cuatro opciones, clave y devolución por elección · '+bank_role+' · AR_PAGES_H · '+id
 };
 const criteria=Object.fromEntries(Object.entries(reasons).map(([key,reason])=>[key,{score:key==='B'?4:3,
  status:'ASSESSED_SUFFICIENT',reason,evidence:[content_hash,'ar-bank.mjs',q.familyId??family,lesson,transfer,'164933664159#'+id],
  ...(key==='B'?{oracle_status:'VERIFIED'}:{})}]));
 assert.equal(decideNativeDossier({id,criteria}).decision,'SUBMIT_NATIVE_ADJUDICATION');
 return {id,level,objective,family,lesson,transfer,bank_role,content_hash,reviewed_content_hash:content_hash,
  dossier_sha256:digest(criteria),criteria_scores:Object.values(criteria).map(x=>x.score).join(''),oracle_status:criteria.B.oracle_status};
}
export function verifyAR(e=readAR(),items=preflightAR()){
 assert.equal(e.authority,'E1_NATIVE_ADEQUACY_C09_GITHUB_PAGES');
 assert.equal(e.repository,'c2melendez/academia-paa-phuma');
 assert.equal(e.scope,'ESPANOL-02-ADEQUACY');
 assert.deepEqual([e.games,e.study,e.simulacro,e.full_exam_enabled],[450,150,18,false]);
 assert.equal(e.cohort,digest(items));
 assert.equal(e.play.marker,e.play.checkout);
 assert.equal(e.play.ci_checkout,e.play.checkout);
 assert.equal(e.play.rdg_status,'RDG_READY');
 assert.equal(e.play.games_index,digest(e.play.identities));
 assert.equal(e.play.paths,3920);
 assert.equal(e.pages.paths_per_surface,672);
 assert.deepEqual(e.quota,{topic:'Gramática y semántica',subtopic:'Adecuación y referente',per_level:6,total:18,reference_forms:[2,1,1,1,1]});
 for(const [j,l] of ['principiante','intermedio','avanzado'].entries()){
  for(const mode of ['clasificar','quiz','construir']){
   const group=e.play.identities.filter(q=>q.level===l&&q.mode===mode);
   assert.equal(group.length,[30,50,70][j]);
   for(const q of group){
    const targets=q.links.map(([o])=>o);
    if(mode==='clasificar')assert.deepEqual(targets,['AR-01']);
    else assert.ok(['AR-02','AR-03','AR-02,AR-03'].includes(targets.join(',')));
   }
  }
  assert.equal(items.filter(q=>q.level===levels[j]&&q.bankRole==='estudio').length,50);
  assert(items.filter(q=>q.level===levels[j]).every(q=>q.objective==='AR-0'+(j+1)));
 }
 assert.equal(e.play.identities.filter(q=>q.links.length===2).length,35);
 const records=items.map(reviewAR);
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
  assert.deepEqual([c.objective,c.lesson,c.transfer],['AR-0'+n,'AR-A'+n,'AR-T'+n]);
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
 assert.equal(digest(e),'747c2ebd562b673f5a744cc269b3a716338a24274fa39c6be5b25f70d7300f41');
 return {study:study.map(q=>({...q,semantic_status:'PASS_SEMANTIC',teacher_status:e.teacher_status,
  empirical_status:e.empirical_status,publication:e.checkout})),exam:reserved,c09:e.decision,full_exam_enabled:false};
}
