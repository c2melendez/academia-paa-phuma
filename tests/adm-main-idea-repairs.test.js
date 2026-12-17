import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BANK} from '../data/questionBank.js';
import {digest} from '../qa/certification/incremental-index.mjs';
import {stimulusKey} from '../src/certification/identity.js';
import {projectMainIdeas,verifyMainIdea} from '../qa/certification/main-idea-repairs.mjs';

// Testigos desde el texto, independientes de la posición del proveedor.
// No adjudican B. El primer caso conserva la diferencia entre fin y resultado.
const witnesses=[
 ['para recuperar un parque',/sembraron árboles para recuperar/],
 ['reducir los desechos de plástico',/iniciativa para reducir residuos/],
 ['para abrir una pequeña biblioteca comunal',/colaboraron para crear/],
 ['favorece la atención',/descanso adecuado puede beneficiar/],
 ['la biblioteca abrió cinco tardes',/amplió la disponibilidad/],
 ['registraron la altura de los tallos',/experimento escolar/],
 ['talleres de música',/actividades culturales/],
 ['permanecían sujetos a investigación',/Contrastar fuentes/]
];

test('Idea principal · recuperar ocho identidades sin activar ni invertir la pista de longitud',()=>{
 const prior=digest(BANK),rows=projectMainIdeas();
 assert.equal(rows.length,8);
 assert.equal(new Set(rows.map(x=>x.id)).size,8);
 assert.equal(new Set(rows.map(x=>stimulusKey(x.candidate))).size,8);
 for(const {id,candidate:q,before,after,candidate_digest,private_hash} of rows){
  const source=BANK.find(x=>x.id===id);
  assert.equal(source.level,q.level);
  assert.equal(source.passage,q.passage);
  assert.notEqual(candidate_digest,private_hash);
  const found=witnesses.filter(([anchor])=>(q.passage||q.prompt).includes(anchor));
  assert.equal(found.length,1,id);
  const [[,pattern]]=found;
  const answers=q.options.filter(x=>pattern.test(x));
  assert.equal(answers.length,1,id);
  assert.equal(answers[0],q.options[q.correct],id);
  assert.equal(before.longest,true,id);
  assert.deepEqual(after,{longest:false,shortest:false},id);
  const words=q.options.map(s=>s.trim().split(/\s+/u).length);
  for(const extreme of [Math.min(...words),Math.max(...words)]){
   assert.ok(words[q.correct]!==extreme||words.filter(n=>n===extreme).length>1,id);
  }
  assert.equal(new Set(Object.values(q.optionExplanations)).size,4);
  assert.throws(()=>verifyMainIdea({...q,candidateOnly:false}),/scope drift/);
  assert.throws(()=>verifyMainIdea({...q,correct:(q.correct+1)%4}),/distractor drift/);
  assert.throws(()=>verifyMainIdea({...q,options:Array(4).fill(answers[0])}),/duplicate option/);
  assert.throws(()=>verifyMainIdea({...q,optionExplanations:Array(4).fill(q.explanation)}),/feedback drift/);
  assert.throws(()=>projectMainIdeas(BANK.map(x=>x.id===id?q:x)),/predecessor drift/);
 }
 assert.equal(digest(BANK),prior);
});

// The M2 dossier is consumed here so it cannot become an orphan report: every
// record must cover all eight criteria by ID, with B independently verified,
// and a claimed PASS or a missing criterion is rejected by the same guard.
const dossier=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-ESPANOL-01-main-idea-repairs-M2.json',import.meta.url),'utf8'));
// Mirror the browser runner's JSON serialization, separate from the canonical
// digest. This binds the declared projection, not the missing CI artifact.
const checkIdentity=(r,row)=>{
 assert.equal(r.id,row.id,'id');
 assert.equal(r.prior_hash,row.prior,'predecessor');
 assert.equal(r.private_hash,row.private_hash,'private projection');
 assert.equal(r.content_sha256,digest(row.candidate),'candidate');
 assert.equal(r.browser_content_hash,createHash('sha256').update(JSON.stringify(row.candidate)).digest('hex'),'browser projection');
 assert.equal(r.criteria.H.evidence_ref,`${dossier.h_evidence.source} sha256:${dossier.h_evidence.sha256}`,'H reference');
 assert.equal(r.level,row.candidate.level,'level');
 assert.equal(r.objective,row.objective,'objective');
 assert.deepEqual(r.before,row.before);
 assert.deepEqual(r.after,row.after);
};
const guard=d=>{
 for(const k of 'ABCDEFGH')if(!(Number.isInteger(d.criteria?.[k]?.score)&&d.criteria[k].score>=3&&d.criteria[k].score<=4&&d.criteria[k].status==='ASSESSED_SUFFICIENT'))throw Error('criterion '+k);
 if(d.criteria.B.oracle_status!=='VERIFIED')throw Error('B oracle');
 if(d.semantic_status==='PASS_SEMANTIC')throw Error('pass not authorized');
 return true;
};
test('Idea principal · el expediente M2 cubre por ID los criterios individuales sin transferir PASS',()=>{
 const rows=projectMainIdeas(),byId=new Map(rows.map(r=>[r.id,r]));
 assert.equal(dossier.authority,'INDIVIDUAL_M2_REVIEW_NO_PASS_NO_EXPORT');
 assert.equal(dossier.new_pass,0);
 assert.equal(dossier.teacher_status,'PENDING');
 assert.equal(dossier.empirical_status,'NOT_RUN');
 assert.deepEqual(dossier.records.map(r=>r.id).sort(),rows.map(r=>r.id).sort());
 assert.match(dossier.h_evidence.sha256,/^[a-f0-9]{64}$/);
 for(const r of dossier.records){
  checkIdentity(r,byId.get(r.id));
  assert.equal(r.semantic_status,'REVIEW');
  assert.equal(r.decision,'M2_REVIEWED_H_EXECUTED_PENDING_C09_AND_NATIVE_ADMISSION');
  assert.equal(r.blocker,'NO_NATIVE_ADMISSION_EXPORT');
  assert.equal(r.pc.status,'VERIFIED_PLAY_LINK');
  assert.equal(r.pf.status,'STRUCTURAL_MATCH_DOCUMENTED_NOT_PSYCHOMETRIC');
  assert.ok(guard(r),r.id);
 }
 assert.throws(()=>guard({...dossier.records[0],semantic_status:'PASS_SEMANTIC'}),/pass not authorized/);
 assert.throws(()=>guard({...dossier.records[0],criteria:{...dossier.records[0].criteria,H:undefined}}),/criterion H/);
 assert.throws(()=>guard({...dossier.records[0],criteria:{...dossier.records[0].criteria,B:{...dossier.records[0].criteria.B,oracle_status:'UNVERIFIED'}}}),/B oracle/);
});

test('Idea principal · rechazar evidencia cruzada, linaje ajeno y notas fuera de escala',()=>{
 const rows=new Map(projectMainIdeas().map(row=>[row.id,row]));
 for(const r of dossier.records){
  const other=dossier.records.find(x=>x.objective!==r.objective);
  for(const field of ['browser_content_hash','prior_hash','private_hash','content_sha256','objective']){
   assert.notEqual(r[field],other[field]);
   assert.throws(()=>checkIdentity({...r,[field]:other[field]},rows.get(r.id)),assert.AssertionError);
  }
  const replaceH=patch=>({...r,criteria:{...r.criteria,H:{...r.criteria.H,...patch}}});
  assert.throws(()=>checkIdentity(replaceH({evidence_ref:'unrelated'}),rows.get(r.id)),/H reference/);
  assert.throws(()=>guard(replaceH({score:5})),/criterion H/);
  assert.throws(()=>guard(replaceH({status:'REVIEW'})),/criterion H/);
 }
});
