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

// #314: real Chromium observations from the isolated PR checkout. Keep the
// earlier local report separate. This is not a downloadable Actions artifact.
test('Idea principal · vincular los 64 recorridos M2 al intento revisado sin activar el banco',()=>{
 const h=dossier.h_evidence.ci_observation;
 const byId=new Map(projectMainIdeas().map(row=>[row.id,row]));
 const verify=observation=>{
  const {records,summary}=observation;
  assert.deepEqual(records.map(r=>r.id).sort(),[...byId.keys()].sort(),'inventory');
  assert.deepEqual(summary,{ids:8,study_paths:32,exam_review_paths:32,new_pass:0});
  for(const r of records){
   const q=byId.get(r.id).candidate;
   assert.equal(r.content_hash,createHash('sha256').update(JSON.stringify(q)).digest('hex'),'browser identity');
   assert.equal(r.study_paths,4);
   assert.equal(r.exam_review_paths,4);
   assert.equal(r.semantic_status,'REVIEW');
   assert.equal(r.H_status,'BROWSER_SUBCHECK_EXECUTED');
   assert.equal(new Set(r.checks).size,8,'controls');
  }
  // Reviewed log excerpt plus provenance. Includes ordered checks, attempt,
  // checkout, runner, projection and digest of the report reconstructed offline.
  assert.equal(createHash('sha256').update(JSON.stringify(observation)).digest('hex'),
   '891b8e518edd7dfbd0d3002e28cc6abbb147cdf107e4923d66344c65be45e9f1','reviewed observation');
 };
 verify(h);
 for(const field of ['checkout','attempt','job','sha256','runner','projection']){
  assert.throws(()=>verify({...h,[field]:null}),/reviewed observation/);
 }
 const [first,second,...rest]=h.records;
 for(const patch of [{id:second.id},{content_hash:second.content_hash},{checks:first.checks.slice(1)},
  {study_paths:3},{exam_review_paths:3},{semantic_status:'PASS_SEMANTIC'}]){
  assert.throws(()=>verify({...h,records:[{...first,...patch},second,...rest]}),assert.AssertionError);
 }
});

test('Idea principal · los extremos combinados no resuelven la cohorte por descarte',()=>{
 const prior=projectMainIdeas(),next=projectMainIdeas(BANK,{contrast:true});
 const signals=rows=>{
  let alone=0,survives=0;
  const counts=[[0,0],[0,0]];
  for(const {candidate:q} of rows){
   const remaining=new Set([0,1,2,3]);
   for(const [i,measure] of [s=>s.length,s=>s.trim().split(/\s+/u).length].entries()){
    const sizes=q.options.map(measure);
    for(const [j,n] of [Math.min(...sizes),Math.max(...sizes)].entries()){
     if(sizes.filter(k=>k===n).length!==1)continue;
     remaining.delete(sizes.indexOf(n));
     if(sizes[q.correct]===n)counts[i][j]++;
    }
   }
   if(remaining.has(q.correct)){survives++;if(remaining.size===1)alone++;}
  }
  return {alone,survives,counts};
 };
 assert.deepEqual(signals(prior),{alone:2,survives:8,counts:[[0,0],[0,0]]});
 assert.deepEqual(signals(next),{alone:0,survives:4,counts:[[2,2],[2,2]]});
 for(const [i,row] of next.entries()){
  const q=row.candidate,old=prior[i];
  assert.equal(row.id,old.id);
  if(row.candidate_digest===old.candidate_digest){assert.deepEqual(row,old);continue;}
  assert.equal(row.previous_candidate_digest,old.candidate_digest);
  assert.equal(q.semantic_status,'REVIEW');
  assert.equal(q.candidateOnly,true);
  const hits=witnesses.filter(([anchor])=>(q.passage||q.prompt).includes(anchor));
  assert.equal(hits.length,1);
  assert.deepEqual(q.options.filter(s=>hits[0][1].test(s)),[q.options[q.correct]]);
  assert.equal(new Set(Object.values(q.optionExplanations)).size,4);
  assert.throws(()=>verifyMainIdea({...q,correct:(q.correct+1)%4},{contrast:true}),/distractor drift/);
  assert.throws(()=>verifyMainIdea({...q,optionExplanations:Array(4).fill(q.explanation)},{contrast:true}),/feedback drift/);
 }
 assert.deepEqual(projectMainIdeas(),prior);
});

test('Idea principal · separar las cuatro revisiones de contraste de las cuatro conservadas',()=>{
 const observation=dossier.h_evidence.contrast_observation;
 const rows=projectMainIdeas(BANK,{contrast:true}).filter(row=>row.previous_candidate_digest);
 const ids=rows.map(r=>r.id).sort();
 const hash=value=>createHash('sha256').update(value).digest('hex');
 const check=h=>{
  assert.equal(rows.length,4);
  assert.deepEqual(h.records.map(r=>r.id).sort(),ids,'browser set');
  assert.deepEqual(h.candidates.map(r=>r.id).sort(),ids,'candidate set');
  assert.deepEqual(h.summary,{ids:4,study_paths:16,exam_review_paths:16,new_pass:0});
  assert.equal(h.source,hash(readFileSync(new URL('../scripts/audit-adm-r92-browser.mjs',import.meta.url))),'runner source');
  for(const row of rows){
   const prior=dossier.records.find(r=>r.id===row.id);
   const pin=h.candidates.find(r=>r.id===row.id);
   const receipt=h.records.find(r=>r.id===row.id);
   assert.equal(prior.content_sha256,row.previous_candidate_digest,'lineage');
   assert.equal(pin.candidate_digest,digest(row.candidate),'candidate');
   assert.equal(pin.prior,prior.prior_hash,'original');
   assert.equal(pin.private_hash,prior.private_hash,'private projection');
   assert.equal(pin.objective,row.objective);
   assert.equal(pin.browser_content_hash,hash(JSON.stringify(row.candidate)),'browser digest');
   assert.equal(receipt.content_hash,pin.browser_content_hash,'browser identity');
   assert.deepEqual(receipt.checks,dossier.h_evidence.ci_observation.records.find(r=>r.id===row.id).checks,'checks');
   assert.equal(receipt.study_paths,4);
   assert.equal(receipt.exam_review_paths,4);
   assert.equal(receipt.semantic_status,'REVIEW');
   assert.equal(receipt.H_status,'BROWSER_SUBCHECK_EXECUTED');
  }
  assert.equal(hash(JSON.stringify(h)),'a79b67fe910109f27ee8ef1a4cf95a6ff5fe23b0b7d4d69ffb26843c4b55140a','contrast receipt');
 };
 check(observation);
 const museum=dossier.family_review.contrast_review;
 assert.equal(museum.id,'reading-original-intermedio-5-0');
 assert.equal(museum.content_sha256,rows.find(r=>r.id===museum.id).candidate_digest);
 assert.equal(museum.objective,'IP-02');
 const [first,second,...rest]=observation.records;
 for(const patch of [{content_hash:second.content_hash},{id:second.id},{checks:first.checks.slice(1)},
  {study_paths:3},{exam_review_paths:3},{semantic_status:'PASS_SEMANTIC'}]){
  assert.throws(()=>check({...observation,records:[{...first,...patch},second,...rest]}),assert.AssertionError);
 }
 assert.throws(()=>check({...observation,checkout:dossier.h_evidence.ci_observation.checkout}),/contrast receipt/);
});

test('Idea principal · corregir solo los dos descartes determinantes y conservar seis huellas',()=>{
 const before=projectMainIdeas(),after=projectMainIdeas(BANK,{balanced:true});
 const h=dossier.h_evidence.balanced_observation;
 assert.equal(h.authority,'ISOLATED_CANDIDATE_BROWSER_NO_PASS_NO_ACTIVATION');
 assert.deepEqual(h.summary,{ids:2,study_paths:8,exam_review_paths:8,new_pass:0});
 assert.equal(h.records.length,2);
 assert.throws(()=>projectMainIdeas(BANK,{contrast:true,balanced:true}),/mixed projection/);
 for(const [i,r] of after.entries()){
  const q=r.candidate,old=before[i];
  assert.equal(q.id,old.id);
  const hits=witnesses.filter(([anchor])=>(q.passage||q.prompt).includes(anchor));
  assert.equal(hits.length,1);
  assert.deepEqual(q.options.filter(s=>hits[0][1].test(s)),[q.options[q.correct]]);
  const remaining=new Set([0,1,2,3]);
  for(const measure of [s=>s.length,s=>s.trim().split(/\s+/u).length]){
   const sizes=q.options.map(measure);
   for(const extreme of [Math.min(...sizes),Math.max(...sizes)])
    if(sizes.filter(n=>n===extreme).length===1)remaining.delete(sizes.indexOf(extreme));
  }
  assert.ok(remaining.size>=2&&remaining.has(q.correct),q.id);
  if(!['espanol-basico-3','reading-original-intermedio-5-0'].includes(q.id)){
   assert.deepEqual(r,old);continue;
  }
  assert.equal(r.previous_candidate_digest,old.candidate_digest);
  assert.equal(stimulusKey(q),stimulusKey(old.candidate));
  assert.equal(q.options.filter((text,j)=>text!==old.candidate.options[j]).length,1);
  assert.equal(q.options[q.correct],old.candidate.options[old.candidate.correct]);
  const observed=h.records.find(x=>x.id===q.id);
  assert.equal(observed.content_hash,createHash('sha256').update(JSON.stringify(q)).digest('hex'));
  assert.equal(observed.semantic_status,'REVIEW');
  assert.equal(observed.study_paths,4);
  assert.equal(observed.exam_review_paths,4);
  assert.equal(observed.H_status,'BROWSER_SUBCHECK_EXECUTED');
  assert.equal(h.candidates.find(x=>x.id===q.id).candidate_digest,digest(q));
  assert.throws(()=>verifyMainIdea(old.candidate,{balanced:true}),/distractor drift/);
  assert.throws(()=>verifyMainIdea({...q,correct:(q.correct+1)%4},{balanced:true}));
 }
});

import {reconcileMainIdeaStudy} from '../qa/certification/main-idea-repairs.mjs';
test('IP-01/02: seis modelos conservados y dos sucesores con H vinculada sin transferir aceptación',()=>{
 const rows=reconcileMainIdeaStudy(dossier);
 assert.equal(rows.length,8);
 assert.deepEqual(rows.filter(r=>r.source==='balanced_observation').map(r=>r.id),
  ['espanol-basico-3','reading-original-intermedio-5-0']);
 for(const r of rows){
  assert.deepEqual(r.pending,['H']);
  assert.equal(Boolean(r.revision_ce),r.content_sha256!==r.predecessor);
  assert.equal(r.decision,'COMPLETE_CRITERIA');
  assert.equal(r.new_pass,0);
 }
 for(const mutate of [
  d=>d.h_evidence.balanced_observation.records.reverse()[0].content_hash='0'.repeat(64),
  d=>d.h_evidence.ci_observation.records[0].study_paths=3,
  d=>d.records[1].id=d.records[0].id,
  d=>d.records[0].pc.lesson='IP-A3',
  d=>d.h_evidence.balanced_observation.candidates[0].candidate_digest=d.records[3].content_sha256
 ]){
  const copy=structuredClone(dossier);mutate(copy);
  assert.throws(()=>reconcileMainIdeaStudy(copy),assert.AssertionError);
 }
});
