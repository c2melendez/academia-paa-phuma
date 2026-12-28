// Native dossiers are materialized per identity. Never confer publication from a browser test.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {studyIdeas} from './main-idea-study.mjs';
import {adjudicateIdeas,snapshot} from './main-idea-adjudication.mjs';
import {inferIdea} from './ip-study-oracle.mjs';
import {digest} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate-current.mjs';
import {auditIdentities} from '../../src/certification/identity.js';
export const readReview=()=>JSON.parse(readFileSync(new URL('./evidence/ADM-ESPANOL-01-ip-177.json',import.meta.url)));
const levels=['basico','intermedio','avanzado'];
export function checkCoverage(records,reverse){
 const ids=new Set(records.map(r=>r.id));assert.equal(ids.size,177);assert.equal(records.length,177);
 const routes=new Set(['IP-01','IP-02','IP-03']);
 assert.equal(new Set(Object.values(reverse).flat()).size,450);
 const links={};
 for(const key of routes){
  assert.ok(reverse[key]?.length);links[key]={play:reverse[key].length,estudio:[],simulacro:[]};
 }
 for(const r of records){
  assert.ok(routes.has(r.objective)&&levels.includes(r.level));
  const n=r.objective.at(-1);
  assert.equal(r.lesson,'IP-A'+n);assert.equal(r.transfer,'IP-T'+n);
  assert.equal(decideNativeDossier(r).decision,'SUBMIT_NATIVE_ADJUDICATION');
  links[r.objective][r.bank_role].push(r.id);
 }
 for(const role of ['estudio','simulacro'])for(const [i,level]of levels.entries()){
  const group=records.filter(r=>r.bank_role===role&&r.level===level);
  assert.equal(group.length,role==='estudio'?50:9);
  // Basic literal, middle inference, advanced critical. Two retained inference
  // cases may address the next operation in a short passage.
  assert.ok(group.some(r=>r.objective==='IP-0'+(i+1)));
 }
 return links;
}
export function reviewStudy(proof=readReview(),study=studyIdeas()){
 const prior=adjudicateIdeas(),{pair}=snapshot();
 assert.equal(proof.play,pair.play);assert.equal(proof.index,pair.bank_hash);
 assert.equal(digest(proof),'c2f9f9d460c58d7c7c1f297929affca14d1e4a183f5d4bbc81318108704193ca');
 const items=[...study,...prior.exam],identity=auditIdentities(items);
 assert.equal(identity.distinctStimuli,177);assert.deepEqual(identity.duplicateIds,[]);
 const records=items.map(q=>{
  const {id,level,objective,bankRole:bank_role}=q;
  const row=proof.records.find(r=>r.id===id);
  assert.equal(row.hash,digest(q),id);
  const n=objective.at(-1),lesson='IP-A'+n,transfer='IP-T'+n;
  const priorRow=prior.decisions.find(r=>r.id===id);
  if(bank_role==='simulacro'){assert.equal(priorRow.content_hash,row.hash);return {...priorRow,lesson,transfer}}
  const [, ...cases]=proof.cases.find(r=>r[0]===id);
  assert.deepEqual(cases.map(([w,k])=>[w,k]),[[1280,0],[1280,1],[1280,2],[1280,3],[360,(q.correct+1)%4],[640,q.correct]]);
  if(priorRow){
   const {bankRole,objective:_,...original}=q;
   assert.equal(priorRow.content_hash,digest(original));
   assert.deepEqual(row.signals,pair.observed.find(p=>p.id===id).signals);
   return {...priorRow,lesson,transfer,content_hash:row.hash,predecessor:priorRow.content_hash,cases};
  }
  assert.deepEqual(row.signals,[]);assert.equal(objective,'IP-0'+(levels.indexOf(level)+1));
  const {answer,support,synthesis}=inferIdea({passage:q.passage,options:q.options});
  assert.equal(answer,q.options[q.correct]);
  assert.equal(new Set(q.options).size,4);assert.equal(new Set(q.optionExplanations).size,4);
  for(const measure of [s=>s.length,s=>s.trim().split(/\s+/).length]){
   const lengths=q.options.map(measure).sort((a,b)=>a-b);
   assert.ok([lengths[1],lengths[2]].includes(measure(answer)),id);
  }
  const task=['Distinguir la acción explícita de los ejemplos','Inferir la relación entre dos indicios sin añadir causas','Contrastar títulos integrando el matiz o la restricción del texto'][n-1];
  const evidence=[{content:row.hash,play:pair.play,lesson,transfer,cohort:proof.index,stimulus:support}];
  const reasons={
   A:'PHUMA 2026 p. 6 · '+task+'. '+lesson+' → '+transfer+'. '+support.join(' / '),
   B:'«'+support.join('» y «')+'» sustentan la lectura que conserva «'+synthesis.join('» y «')+'». '+answer,
   C:q.optionExplanations.filter((_,j)=>j!==q.correct).join(' '),
   D:'La consigna solicita una sola síntesis. Los referentes «'+support.join('» y «')+'» se encuentran en el texto.',
   E:q.explanation,
   F:level+' · '+task+'. '+answer,
   G:'Consolidación con estímulo distinto. '+support.join(' / ')+'. Se comprobó identidad, proximidad y posición de longitud en palabras y caracteres.',
   H:'PHUMA 2026 p. 68, pregunta 70. Texto breve y cuatro alternativas para distinguir cobertura, detalle y afirmación sin sustento. '+task+'. Elección, explicación inmediata y navegación verificadas.'};
  const criteria=Object.fromEntries(Object.entries(reasons).map(([key,reason])=>[key,{status:'ASSESSED_SUFFICIENT',score:3,reason,evidence}]));
  criteria.B.oracle_status='VERIFIED';criteria.H.evidence=[...evidence,{cases,environment:proof.environment}];
  return {id,content_hash:row.hash,objective,level,lesson,transfer,bank_role,criteria,decision:'ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION',teacher_status:'PENDING',empirical_status:'NOT_RUN'};
 });
 const links=checkCoverage(records,proof.reverse);
 return {study,exam:prior.exam,records,links,full_exam_enabled:false,publication_pending:true,c09:'OPEN',new_pass:0};
}

// E1 is an observation of one deployed pair. Keep reviewStudy pre-publication.
import {publicAdmissions} from './public-c09.mjs';
export const readIdeaE1=()=>JSON.parse(readFileSync(new URL('./evidence/ADM-ESPANOL-01-ip-c09-pages-e1.json',import.meta.url)));
export function publishedIdeas(e=readIdeaE1()){
 const {records,study,exam}=reviewStudy();
 const proof=readReview();
 assert.equal(e.play.checkout,proof.play);
 assert.equal(e.links_sha256,digest(proof.reverse));
 assert.equal(e.pages.marker,e.checkout);
 assert.equal(e.ci.checkout,e.checkout);
 assert.equal(e.ci.conclusion,'success');
 assert.equal(e.pages.conclusion,'success');
 assert.equal(e.pages.destination,'github-pages');
 assert.equal(e.teacher_status,'PENDING');
 assert.equal(e.empirical_status,'NOT_RUN');
 assert.equal(e.full_exam_enabled,false);
 assert.deepEqual([e.games,e.study,e.simulacro],[450,150,27]);
 assert.deepEqual(e.coverage.map(v=>v.objective),['IP-01','IP-02','IP-03']);
 for(const {objective,lesson,transfer,profiles} of e.coverage){
  assert.equal(lesson,'IP-A'+objective.at(-1));
  assert.equal(transfer,'IP-T'+objective.at(-1));
  assert.equal(profiles[0].counts.reduce((a,b)=>a+b),proof.reverse[objective].length);
  for(const role of ['estudio','simulacro']){
   const profile=profiles.find(p=>p.bank===role);
   assert.deepEqual(profile.counts,levels.map(l=>records.filter(r=>r.level===l&&r.bank_role===role&&r.objective===objective).length));
  }
 }
 const segment={scope:'ESPANOL-01-IDEA-PRINCIPAL',repository:'c2melendez/academia-paa-phuma',records:[]};
 const projected=records.map(r=>{
  const {id,level,objective,criteria,bank_role,decision,content_hash:reviewed_content_hash}=r;
  const {candidateOnly,reviewStatus,semantic_status,...item}=(bank_role==='estudio'?study:exam).find(q=>q.id===id);
  assert.equal(decision,'ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION');
  assert.equal(criteria.B.oracle_status,'VERIFIED');
  const scores=[...'ABCDEFGH'].map(k=>criteria[k].score).join('');
  assert.match(scores,/^[34]{8}$/);
  const row={id,level,objective,reviewed_content_hash,dossier_sha256:digest(criteria),content_hash:digest(item)};
  if(bank_role==='simulacro')segment.records.push({...row,oracle_status:criteria.B.oracle_status,criteria_scores:scores});
  return row;
 });
 const studyRows=projected.slice(0,study.length);
 assert.deepEqual(e.study_rows,studyRows);
 assert.deepEqual(e.rows,projected.slice(study.length));
 assert.equal(digest(e),'7c7ffc8556bee6373a228b5933a743bccadf7f8e912bf04aab8fa8c7cbb7f082');
 const reserved=publicAdmissions(segment,e.rows,e);
 const practice=studyRows.map(row=>{
  const r=records.find(x=>x.id===row.id);
  return {...row,bank_role:r.bank_role,semantic_status:'PASS_SEMANTIC',oracle_status:r.criteria.B.oracle_status,
   criteria:r.criteria,teacher_status:e.teacher_status,empirical_status:e.empirical_status,
   publication:{checkout:e.checkout,ci_run:e.ci.run,pages_run:e.pages.run,pages_deploy_job:e.pages.deploy_job,artifact:e.pages.artifact,adjudication_dossier_sha256:row.dossier_sha256}};
 });
 return {study:practice,exam:reserved,checkout:e.checkout,c09:e.decision,full_exam_enabled:false};
}
