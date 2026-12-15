import test from 'node:test';
import assert from 'node:assert/strict';
import {cellStudyCandidates,cellExamCandidates} from '../data/cellCandidates.js';
import {verifyCellProposedWitness} from '../qa/certification/cell-proposed-witness.mjs';
import {matchesCellTextRenderer,observeCe03StudyH,observeFiveStudyH} from '../qa/certification/cell-study-ce03-h.mjs';
import {renderVisual} from '../src/visualRenderer.js';
const all=[...cellStudyCandidates,...cellExamCandidates];

 // Scoped dependency compatibility for the historical local-route observation.
 // The only accepted delta is this exact validation of malformed answer maps.
 // For plain maps of form IDs to null or 0..3 the guard is non-mutating and
 // leaves every calculation byte identical to the pinned historical program.
 // Never change the historical receipt, assert a new H run or transfer PASS.
 const SCORING_GUARD=" // A missing key or explicit null is a blank; malformed persisted answers\n // must not be silently counted as ordinary student errors.\n if(!answers||typeof answers!=='object'||Array.isArray(answers)||\n    ![Object.prototype,null].includes(Object.getPrototypeOf(answers)))throw Error('Mapa de respuestas inválido.');\n const ids=new Set(ordered.map(q=>q.id));\n for(const [id,choice] of Object.entries(answers)){\n  if(!ids.has(id))throw Error('Respuesta fuera de la forma rendida.');\n  if(choice!==null&&(!Number.isInteger(choice)||choice<0||choice>3))throw Error('Respuesta de opción inválida.');\n }\n";
 const SCORING_PIN='e0fa131638fbdd388944a93faf4d55d943e1c249';
 function pinnedScoringBytes(bytes,expected,blob){
  assert.equal(expected,SCORING_PIN,'unexpected historical scoring dependency');
  if(blob(bytes)===expected)return bytes;
  const source=bytes.toString('utf8');
  assert.equal(source.split(SCORING_GUARD).length,2,'unreviewed scoring delta');
  const prior=Buffer.from(source.replace(SCORING_GUARD,''));
  assert.equal(blob(prior),expected,'unreviewed scoring delta outside input guard');
  return prior;
 }
 test('STEM DEP-04: exact input-guard delta preserves historical scoring for valid real forms',async()=>{
  const {readFileSync}=await import('node:fs'),{createHash}=await import('node:crypto');
  const {generateExam}=await import('../data/questionBank.js');
  const {evaluateExam}=await import('../src/scoring/models.js');
  const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
  const bytes=readFileSync('src/scoring/models.js'),prior=pinnedScoringBytes(bytes,SCORING_PIN,blob);
  assert.equal(blob(prior),SCORING_PIN);
  const historical=await import('data:text/javascript;base64,'+prior.toString('base64'));
  for(const level of ['basico','intermedio','avanzado']){
   const qs=generateExam(level,[]).questions;
   const maps=[{},Object.fromEntries(qs.map(q=>[q.id,q.correct])),
    Object.fromEntries(qs.map(q=>[q.id,(q.correct+1)%4])),
    Object.fromEntries(qs.filter((_,i)=>i%3===0).map((q,i)=>[q.id,i%2?null:q.correct]))];
   for(const answers of maps){
    assert.deepEqual(evaluateExam(qs,answers),historical.evaluateExam(qs,answers));
    assert.deepEqual(evaluateExam(qs.slice().reverse(),answers),historical.evaluateExam(qs.slice().reverse(),answers));
   }
  }
  for(const altered of [Buffer.concat([bytes,Buffer.from('\n// unrelated')]),
    Buffer.from(bytes.toString('utf8').replace('900+200*theta','900+201*theta')),
    Buffer.from(bytes.toString('utf8').replace('choice>3','choice>4'))]){
   assert.throws(()=>pinnedScoringBytes(altered,SCORING_PIN,blob),/unreviewed scoring delta/);
  }
  assert.throws(()=>pinnedScoringBytes(bytes,'0'.repeat(40),blob),/unexpected historical/);
 });

// Recovered E1 from successful GitHub job logs, exact PR merge checkout.
// Artifact metadata/digest identifies the associated ZIP; ZIP bytes were not
// independently downloaded here. This receipt is component-scoped, not PASS.
const cellDeferredH = {
  "run": 47224524729,
  "job": 144675193133,
  "head": "0b630bccf96803c08a8a21df06620e55af91f389",
  "artifact": 15783213478,
  "artifact_digest": "sha256:3bce493c18a4f1f2cd2d14ea7f21d65c0c6b11986457e57d850e5c1b77d3e453",
  "conclusion": "success",
  "authority": "CELL_EXCLUSIVE_COMPONENT_BROWSER_NO_PASS",
  "checkout": "98a8c17fd99d022b708364a0877e1e5b80530c81",
  "forms": 15,
  "actual_visible_candidates": 18,
  "deferred_review_verified": 18,
  "distractor_feedback_paths": 15,
  "qa_fillers": 1782,
  "distinct": 1800,
  "real_public_adapter": true,
  "fixture_only": true,
  "semantic_pass": 0,
  "records": [
    {
      "id": "adm-simulacro-celula-basico-001",
      "visible_sha": "9d5c3a40f237229e5b21d02f1af5f62ffaaf7c849824b4b9bf5f753a6ebd5c7f",
      "level": "basico",
      "form": 0,
      "answer": 0,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": false
    },
    {
      "id": "adm-simulacro-celula-basico-002",
      "visible_sha": "90e8a4303660428f7f8c33e71e6d7f1a9d78302ef5e2c5789af16ab9ac805d37",
      "level": "basico",
      "form": 0,
      "answer": 1,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": false
    },
    {
      "id": "adm-simulacro-celula-basico-003",
      "visible_sha": "c5df30efad0da4352c3b90aff4287857b5dfff4e1ae088fdd5dced9002319015",
      "level": "basico",
      "form": 1,
      "answer": 1,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": true
    },
    {
      "id": "adm-simulacro-celula-basico-004",
      "visible_sha": "0f7e61b87774e64168a76a8e68fbf4ecb21de3a513a0b785e403f5c7def8c6fc",
      "level": "basico",
      "form": 2,
      "answer": 2,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": true
    },
    {
      "id": "adm-simulacro-celula-basico-005",
      "visible_sha": "f419f32952d3dfb188df7fd882c634f5b5142442e7f3c608e4b1172b9e5b6b0a",
      "level": "basico",
      "form": 3,
      "answer": 3,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": true
    },
    {
      "id": "adm-simulacro-celula-basico-006",
      "visible_sha": "ada420c91c15cfdb546e58982be19ceef47bed0f367d498f30b56b2c8d077ef3",
      "level": "basico",
      "form": 4,
      "answer": 0,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": true
    },
    {
      "id": "adm-simulacro-celula-intermedio-001",
      "visible_sha": "03f550946b430892e89cc8b0a3fda2ff39a25d18523799eb4f578b43cdf372ad",
      "level": "intermedio",
      "form": 0,
      "answer": 0,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": true
    },
    {
      "id": "adm-simulacro-celula-intermedio-002",
      "visible_sha": "09e1d0721d55a4362256933cfd3b2d4db2f4c1f834dcccd2245ecf486a2fcd6c",
      "level": "intermedio",
      "form": 0,
      "answer": 1,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": true
    },
    {
      "id": "adm-simulacro-celula-intermedio-003",
      "visible_sha": "e19cc01af8e7f1e4488c9daa4c902df4f9f5d5297e84695da25bf93ce1a35b76",
      "level": "intermedio",
      "form": 1,
      "answer": 1,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": true
    },
    {
      "id": "adm-simulacro-celula-intermedio-004",
      "visible_sha": "84da0303f6207f473b38c024b45cf37d5465c594bda3227c0c398231b0d41bff",
      "level": "intermedio",
      "form": 2,
      "answer": 2,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": true
    },
    {
      "id": "adm-simulacro-celula-intermedio-005",
      "visible_sha": "7bf6cfa4f7e370ca9dc7bfec30d2307bb8f6cffdf2840f1e9a07e65831a171e9",
      "level": "intermedio",
      "form": 3,
      "answer": 3,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": true
    },
    {
      "id": "adm-simulacro-celula-intermedio-006",
      "visible_sha": "1dca46a1fe9778a2d91086288ff6c529e5cbf5b50657e4443b9009b836e1c97b",
      "level": "intermedio",
      "form": 4,
      "answer": 0,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": true
    },
    {
      "id": "adm-simulacro-celula-avanzado-001",
      "visible_sha": "77b863117925c75b9fdd50d8cc0c7c7cf6a166ecf63c51639b0ccc3054fcb95a",
      "level": "avanzado",
      "form": 0,
      "answer": 0,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": true
    },
    {
      "id": "adm-simulacro-celula-avanzado-002",
      "visible_sha": "ec486af2855c5b6abed83c97e891fe9c4fe57f5d781f373c96895a53d644c541",
      "level": "avanzado",
      "form": 0,
      "answer": 1,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": true
    },
    {
      "id": "adm-simulacro-celula-avanzado-003",
      "visible_sha": "610d3be76569a49de361937a2fe5d5868c884e796969aee5160630b48f1d33e9",
      "level": "avanzado",
      "form": 1,
      "answer": 1,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": true
    },
    {
      "id": "adm-simulacro-celula-avanzado-004",
      "visible_sha": "e125a65bfc6fe47aaaea32fd342d59be0ad0ce3dc4ae8ef9f0234bd9c57902ce",
      "level": "avanzado",
      "form": 2,
      "answer": 2,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": false
    },
    {
      "id": "adm-simulacro-celula-avanzado-005",
      "visible_sha": "dcf345640da3ff4e912aeb837c868ee100519baac10b0440d7bb8da139682b1f",
      "level": "avanzado",
      "form": 3,
      "answer": 3,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": true
    },
    {
      "id": "adm-simulacro-celula-avanzado-006",
      "visible_sha": "64ec959ee4d45ee6d7eec66334c1952a81620ed001fe12b020e87bd8723fba6e",
      "level": "avanzado",
      "form": 4,
      "answer": 0,
      "fixture_only": true,
      "new_pass": 0,
      "deferred_review_verified": true,
      "visible_options_verified": true,
      "distractor_feedback_verified": true
    }
  ],
  "git_blobs": {
    "scripts/audit-cell-exclusive-browser.mjs": "753ad702bb5f771b5aab31fea6a8960a31ab6172",
    "scripts/build.mjs": "b257337a1630b52655286a92e157295a5324c388",
    "scripts/publish-reviewed-exclusive.mjs": "47320516d0d4b2e799ab74d47567b7bea659a7c2",
    "scripts/publish-contractual.mjs": "f9449b81929d2dd472c6d32e6604ed62b0e08d79",
    "data/cellCandidates.js": "f0e3673ac76c6740b1aa32451dda9b3b5f3e52e2",
    "src/main.js": "2647960f1560756bfcecf367aaaeab3ba0609ac1",
    "src/feedback.js": "7d395346b32b6fc0f7a9b064dcc57f9ebcafefbf",
    "src/certification/exclusiveController.js": "2b94586674f46ca6ece731777e9d3c40ae355745",
    "src/certification/contractualExam.js": "6c5c53ee01317f057ab71b40b5b907e75112bfcf",
    "src/certification/exclusiveView.js": "5fdfcd81994618ecb322a53f5bc160176a403482",
    "qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json": "b26b3e523c7f1bae63496100a7c8799870192a21"
  }
};
function verifyDeferredH(r,bank,reader,blob,sha){
 assert.equal(r.authority,'CELL_EXCLUSIVE_COMPONENT_BROWSER_NO_PASS');
 assert.equal(r.run,47224524729);assert.equal(r.job,144675193133);
 assert.equal(r.head,'0b630bccf96803c08a8a21df06620e55af91f389');
 assert.equal(r.checkout,'98a8c17fd99d022b708364a0877e1e5b80530c81');
 assert.equal(r.artifact,15783213478);assert.equal(r.artifact_digest,'sha256:3bce493c18a4f1f2cd2d14ea7f21d65c0c6b11986457e57d850e5c1b77d3e453');
 assert.equal(r.conclusion,'success');assert.equal(r.fixture_only,true);
 assert.equal(r.real_public_adapter,true);assert.equal(r.forms,15);
 assert.equal(r.qa_fillers,1782);assert.equal(r.distinct,1800);assert.equal(r.semantic_pass,0);
 assert.equal(r.actual_visible_candidates,18);assert.equal(r.deferred_review_verified,18);
 assert.equal(r.distractor_feedback_paths,15);
 assert.deepEqual(Object.keys(r.git_blobs).sort(),["data/cellCandidates.js","qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json","scripts/audit-cell-exclusive-browser.mjs","scripts/build.mjs","scripts/publish-contractual.mjs","scripts/publish-reviewed-exclusive.mjs","src/certification/contractualExam.js","src/certification/exclusiveController.js","src/certification/exclusiveView.js","src/feedback.js","src/main.js"]);
 for(const [path,expected] of Object.entries(r.git_blobs))assert.equal(blob(reader(path)),expected,'stale deferred H dependency '+path);
 assert.equal(bank.length,18);assert.equal(r.records.length,18);
 const map=new Map(r.records.map(x=>[x.id,x]));assert.equal(map.size,18);
 let wrong=0;
 for(const q of bank){
  const h=map.get(q.id);
  assert.ok(h&&h.visible_sha===sha(JSON.stringify(q)),'stale deferred H identity '+q.id);
  assert.equal(h.level,q.level);assert.equal(h.fixture_only,true);assert.equal(h.new_pass,0);
  assert.ok(Number.isInteger(h.form)&&h.form>=0&&h.form<5);
  assert.ok(Number.isInteger(h.answer)&&h.answer>=0&&h.answer<4);
  assert.equal(h.deferred_review_verified,true);assert.equal(h.visible_options_verified,true);
  assert.equal(h.distractor_feedback_verified,h.answer!==q.correct);
  wrong+=Number(h.distractor_feedback_verified);
 }
 assert.equal(wrong,15);return map;
}

function mutate(index,change){return all.map((q,i)=>i===index?{...q,...change(q)}:q);}
test('all 168 witnesses bind stimulus, scope, and visible alternatives while remaining REVIEW',()=>{
 const rows=verifyCellProposedWitness(all);
 assert.equal(rows.length,168);
 assert.ok(rows.every(r=>r.status==='PROPOSED_WITNESS_AGREES'&&r.semantic_status==='REVIEW'));
});
for(const [name,change,pattern] of [
 ['stimulus',q=>({prompt:q.prompt+' No se sabe si la observación ocurrió.'}),/visible stimulus differs/],
 ['distractor',q=>({options:q.options.map((o,i)=>i===(q.correct+1)%4?'Alternativa alterada':o)}),/visible options differ/],
 ['objective',q=>({objective:q.objective==='CE-01'?'CE-02':'CE-01'}),/objective differs/],
 ['destination',q=>({bankRole:q.bankRole==='estudio'?'simulacro':'estudio'}),/bank role differs/],
 ['level',q=>({level:q.level==='basico'?'avanzado':'basico'}),/level differs/],
 ['subtopic',()=>({subtopic:'Genética'}),/subtopic differs/]
]){
 test('reject altered '+name+' independently in Study and Simulacro',()=>{
  for(const index of [0,150])assert.throws(()=>verifyCellProposedWitness(mutate(index,change)),pattern);
 });
}
test('a legitimate permutation preserves answer identity, a wrong key does not',()=>{
 const reordered=mutate(150,q=>({options:[...q.options].reverse(),correct:3-q.correct}));
 assert.equal(verifyCellProposedWitness(reordered).length,168);
 assert.throws(()=>verifyCellProposedWitness(mutate(150,q=>({correct:(q.correct+1)%4}))),/proposed key differs/);
});

test('all 168 visible answer identities survive every cyclic option permutation',()=>{
 for(let shift=1;shift<4;shift++){
  const rotated=all.map(q=>({...q,options:q.options.slice(shift).concat(q.options.slice(0,shift)),correct:(q.correct-shift+4)%4}));
  const observed=verifyCellProposedWitness(rotated);
  assert.equal(observed.length,168);
  assert.ok(observed.every((w,i)=>rotated[i].options[rotated[i].correct]===w.expected_answer&&w.semantic_status==='REVIEW'));
 }
});
test('duplicate alternative and substitution of a visible case fail closed',()=>{
 for(const i of [49,99,149,155,161,167]){
  assert.throws(()=>verifyCellProposedWitness(mutate(i,q=>({options:q.options.map((o,j)=>j===(q.correct+1)%4?q.options[q.correct]:o)}))),/visible options differ/);
  assert.throws(()=>verifyCellProposedWitness(mutate(i,q=>({prompt:all[(i+1)%all.length].prompt}))),/visible stimulus differs/);
 }
});

test('advanced Cell causal control excludes treatment-induced cell death, not merely unequal baseline viability',()=>{
 const index=all.findIndex(q=>q.id==='adm-simulacro-celula-avanzado-001');
 assert.ok(index>=0);
 const q=all[index],w=verifyCellProposedWitness(all)[index];
 assert.equal(w.expected_answer,'Comprobar integridad y viabilidad comparables antes y durante la medición posterior al tratamiento');
 assert.match(q.explanation,/viabilidad inicial por sí sola no descarta/);
 assert.throws(()=>verifyCellProposedWitness(mutate(index,q=>({options:q.options.map((s,i)=>i===q.correct?'Comprobar integridad y viabilidad inicial comparables de las células en ambos cultivos':s)}))),/visible options differ/);
});

test('negative nuclear marker requires determining presence OR absence, not presupposing prokaryotic organization',()=>{
 const i=all.findIndex(q=>q.id==='adm-simulacro-celula-avanzado-002');
 assert.ok(i>=0);
 const q=all[i],w=verifyCellProposedWitness(all)[i];
 assert.equal(w.expected_answer,'La organización sigue sin resolverse hasta localizar el genoma y determinar si existe una envoltura nuclear');
 assert.match(q.explanation,/cualquiera de los dos resultados/);
 assert.throws(()=>verifyCellProposedWitness(mutate(i,q=>({options:q.options.map((s,j)=>j===q.correct?'La organización sigue sin resolverse hasta localizar el genoma y confirmar ausencia de envoltura':s)}))),/visible options differ/);
});

test('all 168 authored causal explanations remain attached to their visible option, including actual feedback renderer',async()=>{
 const {cellBasic}=await import('../data/cellStudyBasicDesigns.js');
 const {cellIntermediate}=await import('../data/cellStudyIntermediateDesigns.js');
 const {cellAdvanced}=await import('../data/cellStudyAdvancedDesigns.js');
 const {cellExamDesigns}=await import('../data/cellExamDesigns.js');
 const {distinctOptionFeedback}=await import('../src/feedback.js');
 verifyCellProposedWitness(all);
 const expected=new Map();
 for(const [level,groups] of Object.entries({basico:cellBasic,intermedio:cellIntermediate,avanzado:cellAdvanced})){
  groups.forEach(([, ,options,cases],g)=>cases.forEach(([,key,reason],k)=>{
   const id='adm-estudio-celula-'+level+'-'+String(g*5+k+1).padStart(3,'0'),base=reason+' '+options[key][1];
   expected.set(id,{base,byText:new Map(options.map(([label,principle],j)=>[label,j===key?base:principle+' En este caso: '+reason]))});
  }));
 }
 for(const level of ['basico','intermedio','avanzado']){
  cellExamDesigns.filter(r=>r[0]===level).forEach(([, , , ,answer,base,wrong],i)=>{
   expected.set('adm-simulacro-celula-'+level+'-'+String(i+1).padStart(3,'0'),{base,byText:new Map([[answer,base],...wrong.map(([label,reason])=>[label,reason+' '+base])])});
  });
 }
 assert.equal(expected.size,168);
 function check(q){
  const e=expected.get(q.id);
  assert.equal(q.explanation,e.base,'solution binding '+q.id);
  assert.equal(q.wrongExplanation,e.base,'fallback binding '+q.id);
  for(const [j,label] of q.options.entries()){
   const exact=e.byText.get(label);
   assert.equal(q.optionExplanations[j],exact,'option feedback binding '+q.id);
   if(j===q.correct)assert.equal(distinctOptionFeedback(q,j),'');
   else {
    const detail=exact.endsWith(' '+e.base)?exact.slice(0,-e.base.length-1).trim():exact.trim();
    assert.ok(detail.length>0&&detail!==e.base,'distinct causal detail '+q.id);
    assert.equal(distinctOptionFeedback(q,j),detail,'renderer binding '+q.id);
   }
  }
 }
 all.forEach(check);
 for(const q of all){
  const j=(q.correct+1)%4;
  assert.throws(()=>check({...q,optionExplanations:{...q.optionExplanations,[j]:'Incorrecto. Intenta nuevamente.'}}),/option feedback binding/);
  const swapped={...q,optionExplanations:{...q.optionExplanations,[j]:q.optionExplanations[q.correct]}};
  assert.throws(()=>check(swapped),/option feedback binding/);
 }
 console.log('ADM_CELL_E_BINDING '+JSON.stringify({ids:168,option_paths:672,wrong_option_paths:504,mutants:336,authority:'AUTHORING_AND_RENDERER_BINDING_SUBCHECK_ONLY',new_pass:0}));
});

test('native dossiers for the 18 exclusive Cell exam items: case-specific A-F and explicit G/H limits',async()=>{
 const {readFileSync}=await import('node:fs');
 const {createHash}=await import('node:crypto');
 const {buildIndex,digest,fingerprint}=await import('../qa/certification/incremental-index.mjs');
 const {projectDossiers}=await import('../qa/certification/adjudication.mjs');
 const {decideNativeDossier}=await import('../qa/certification/native-dossier-gate.mjs');
 const {checkDependencies}=await import('../qa/certification/check-provenance.mjs');
 const {auditIdentities}=await import('../src/certification/identity.js');
 const {allocateExclusiveSubtopic}=await import('../src/certification/exclusiveSubtopic.js');
 const sha=b=>createHash('sha256').update(b).digest('hex'),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 const pins={
  'data/cellExamDesigns.js':'43fdc7eebce3f4bd1313f219e58af49c47f92b8d',
  'data/cellCandidates.js':'f0e3673ac76c6740b1aa32451dda9b3b5f3e52e2',
  'qa/certification/cell-proposed-witness.mjs':'f08faa186cea5e948f4e399ac83b365d5d18f8fd',
  'qa/certification/native-dossier-gate.mjs':'c0d21d330514eeae4da1e9c559e5504b2794df6b',
  'qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json':'b26b3e523c7f1bae63496100a7c8799870192a21'
 };
 for(const [p,pin] of Object.entries(pins))assert.equal(blob(readFileSync(p)),pin,'stale review dependency '+p);
 const c=JSON.parse(readFileSync('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json'));
 const scope=c.areas.find(a=>a.id==='naturales').subtopics.find(s=>s.subtopic==='Célula');
 assert.equal(scope.total,18);assert.equal(scope.per_level,6);
 const witness=new Map(verifyCellProposedWitness(all).map(w=>[w.id,w]));
 const reviews={
  basico:[
   ['CE-01','Distingue niveles de organización por delimitación, citoplasma y metabolismo.','Tejido es conjunto; ADN es molécula; saco membranoso aislado es componente subcelular.','Reconocimiento directo de unidad celular.'],
   ['CE-01','Virus acelular depende de maquinaria hospedera; bacteria viable tiene organización celular.','Virus no se divide ni tiene ribosomas; bacteria sí contiene ribosomas y ADN.','Comparación directa de rasgos diagnósticos.'],
   ['CE-02','La bacteria típica carece de núcleo delimitado, no de material genético, ribosomas ni membrana.','Los tres distractores eliminan componentes celulares básicos.','Identificar rasgo no universal.'],
   ['CE-03','La ruta secretora se inicia en ribosomas asociados a RER, continúa por Golgi y vesículas.','Los órdenes incorrectos adelantan clasificación o entrega a la síntesis, o invierten retículo y Golgi.','Relacionar cuatro etapas conocidas; secuencia conceptual directa, no cálculo.'],
   ['CE-03','Celulosa exterior aporta soporte; bicapa interior controla el paso selectivo.','Intercambiar funciones confunde pared y membrana; traducción, almacenamiento y núcleo no son esas cubiertas.','Asociar dos estructuras rotuladas con funciones.'],
   ['CE-04','Modelos típicos de hoja y epitelio tienen membrana y mitocondrias.','Cada distractor incluye pared de celulosa o cloroplastos ausentes en modelo animal.','Reconocer rasgos compartidos en modelos típicos.']
  ],
  intermedio:[
   ['CE-01','Se observa división y conservación de marcas: linaje desde células iniciales.','La marca rastrea y no crea células; color no implica tejido; no demuestra pérdida universal de organización.','Inferir postulado mediante dos evidencias concordantes.'],
   ['CE-02','M y P tienen nucleoide; N tiene envoltura nuclear, sin depender del tamaño.','Las agrupaciones alternativas contradicen nucleoide o envoltura; ADN es común.','Integrar tres registros e ignorar distractor tamaño.'],
   ['CE-03','Medir cadenas nuevas distingue traducción; localizar carga retenida identifica etapa Golgi.','Cromosomas, pared, volumen, color, ADN y oxígeno no discriminan directamente ambas causas.','Seleccionar par de mediciones para separar hipótesis.'],
   ['CE-03','La resistencia evalúa pared y flujo selectivo evalúa membrana.','Ribosomas y diámetro nuclear son ajenos; forma previa no mide efecto posterior.','Elegir plan con dos variables funcionales.'],
   ['CE-04','Raíz con cubierta de celulosa es evidencia de origen vegetal sin pigmentos.','Ribosomas, respiración y ADN son compartidos; no sustentan por sí solos el origen.','Rebatir inferencia mediante evidencia diagnóstica.'],
   ['CE-04','Raíz y músculo poseen mitocondrias; pared vegetal diferencia raíz.','Plantas respiran; pared no sustituye membrana; ausencia de cloroplastos no implica origen animal.','Comparar registros y descartar generalizaciones.']
  ],
  avanzado:[
   ['CE-01','Viabilidad comparable antes y durante medición discrimina destrucción celular como confusor del bloqueo de traducción.','Genoma inicial y tamaño no prueban viabilidad; variar temperatura y nutrientes añade confusores.','Control causal con mediciones temporales y alternativa explicativa.'],
   ['CE-02','La tinción negativa no demuestra ausencia de envoltura; localizar ADN y determinar presencia o ausencia discrimina tipos.','Marcador negativo, ADN y ribosomas no justifican las tres clasificaciones absolutas propuestas.','Evaluar insuficiencia de observación y prueba discriminante sin presuponer resultado.'],
   ['CE-03','La carga ya sintetizada y clasificada no llega a superficie: falla entrega, no fabricación de nuevas cadenas.','Restaurar traducción no garantiza liberar carga; acumulación contradice entrega; pérdida de ADN no está demostrada.','Predecir resultado de restaurar una etapa diferente de la afectada.'],
   ['CE-03','Control 60+20=80; tratamiento 25+20=45; descenso 35 mitocondrial con fijación conservada.','ATP no desaparece, otras vías no disminuyen y el registro no muestra caída a cero de fijación.','Integrar balance de dos vías y variable conservada.'],
   ['CE-04','Rehidratar A puede restaurar turgencia; restaurar transportador B puede recuperar flujo con paredes intactas.','No hay lesión de pared; rehidratar no restaura todo transporte ni crea cloroplastos; B no perdió firmeza.','Doble intervención sobre mecanismos separados, predicción condicional.'],
   ['CE-04','Sin luz cae fijación fotosintética de hoja; respiración puede persistir en ambos tejidos con oxígeno y sustratos.','Pared no confiere fotosíntesis; ausencia de luz no elimina todo ATP ni núcleo.','Predecir efectos distintos en dos tejidos y procesos.']
  ]
 };
 const dep=checkDependencies(),bank=cellExamCandidates,idx=buildIndex(bank,auditIdentities(bank),[],dep);
 const native=projectDossiers(idx,bank,[],dep,{includeR128GH:false});
 const by=new Map(bank.map(q=>[q.id,q]));
 const {reviewCellExamR3G}=await import('../qa/certification/cell-exam-r3-g-review.mjs');
 const gById=new Map(reviewCellExamR3G(bank).map(r=>[r.id,r]));
 const evidencePath='tests/adm-cell-witness-visible.test.js',source_sha256=sha(readFileSync(evidencePath));
 const routePath='qa/certification/evidence/ADM-cell-exam-local-browser.json';
 const routeBytes=readFileSync(routePath);
 assert.equal(blob(routeBytes),'58ba26e3da0126e2f4f4b7687848f1701fc7f524','stale local route receipt');
 const route=JSON.parse(routeBytes);
 assert.equal(route.authority,'LOCAL_CELL_EXAM_BROWSER_OBSERVATION_NO_PASS');
 assert.equal(route.checkout,'b29e39a88653fb1e9d41dee1b03203c8bf7d16b6');
 assert.equal(route.forms,15);
 assert.equal(route.semantic_pass,0);
 const routeRows=new Map(route.records.map(row=>[row.id,row]));
 assert.equal(routeRows.size,18);
 assert.equal(route.records.length,18);
 for(const [path,expected] of Object.entries(route.git_blobs)){
  const bytes=readFileSync(path);
  if(path==='src/scoring/models.js')pinnedScoringBytes(bytes,expected,blob);
  else if(path==='src/visualRenderer.js'&&blob(bytes)!==expected){
   // The exact 18 candidate identities are checked below; the 1782 fixtures
   // in the pinned local receipt's harness have no visual field.
   assert.ok(bank.every(q=>matchesCellTextRenderer(bytes,expected,q)&&renderVisual(q.visual)===''),
    'unreviewed local route renderer transition');
  }else assert.equal(blob(bytes),expected,'stale local route observation '+path);
 }
 const deferredRows=verifyDeferredH(cellDeferredH,bank,readFileSync,blob,sha);
 const rows=native.records.map(d=>{
  const q=by.get(d.id),n=Number(q.id.split('-').at(-1))-1,[objective,answer,contrast,depth]=reviews[q.level][n],w=witness.get(q.id);
  assert.equal(q.objective,objective);assert.equal(w.expected_answer,q.options[q.correct]);assert.equal(q.bankRole,'simulacro');
  assert.equal(d.content_hash,digest(q));assert.equal(new Set(q.options).size,4);
  assert.ok(q.optionExplanations[q.correct]===q.explanation&&q.options.every((_,j)=>q.optionExplanations[j]?.length>20));
  const receipt={source_ref:evidencePath,source_sha256,content_hash:d.content_hash,visible_hash:sha(JSON.stringify(q)),check_hash:fingerprint(q),repository:native.repository,scope:'NATURALES-01',criteria_revision:'7.11',bank_role:'simulacro',review_head:'0affec6d02bfee53db9105c09ee9399758c26a23',review_run:47127010175,review_job:144326079993};
  const full=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[receipt],...extra});
  d.criteria.A=full('Guía UNAH PRE-U 2026 p. impresa 7, plan NATURALES-01-R205 '+objective+'; '+answer);
  d.criteria.B=full(answer+' Testigo disciplinar de estímulo y alternativas fijados.',{oracle_status:'VERIFIED'});
  d.criteria.C=full(contrast);
  d.criteria.D=full('Estímulo autosuficiente y cuatro alternativas diferenciadas; '+answer);
  d.criteria.E=full(answer+' '+contrast+'; vinculación de retroalimentación comprobada en CI 47127010175.');
  d.criteria.F=full(depth+' Calibración cualitativa, no psicométrica.');
  const g=gById.get(q.id);assert.equal(g.content_hash,d.content_hash);d.criteria.G=g.criterion;
  const observed=routeRows.get(q.id);
  assert.equal(observed?.visible_sha,sha(JSON.stringify(q)));
  assert.equal(observed.level,q.level);
  assert.equal(observed.fixture_only,true);
  assert.ok(Number.isInteger(observed.form)&&observed.form>=0&&observed.form<5);
  const h=deferredRows.get(q.id);
  d.criteria.H=full('Componente exclusivo: enunciado y cuatro alternativas visibles, selección por teclado, intento sin pistas, reanudación, calificación y revisión causal diferida comprobadas para el ID exacto. Evidencia acotada a forma con rellenos QA; no acredita capacidad ni publicación contractual.',{evidence:[{source_ref:evidencePath,source_sha256,run:cellDeferredH.run,job:cellDeferredH.job,checkout:cellDeferredH.checkout,artifact:cellDeferredH.artifact,artifact_digest:cellDeferredH.artifact_digest,visible_hash:h.visible_sha,form:h.form,fixture_only:true,content_hash:d.content_hash},{source_ref:routePath,source_sha256:sha(readFileSync(routePath)),checkout:route.checkout,visible_hash:observed.visible_sha,form:observed.form,fixture_only:true}]});
  return {...d,...decideNativeDossier(d),bank_role:'simulacro'};
 });
 assert.equal(rows.length,18);assert.ok(rows.every(r=>r.criteria.B.oracle_status==='VERIFIED'&&r.criteria.H.status==='ASSESSED_SUFFICIENT'&&r.semantic_status==='REVIEW'));
 assert.equal(rows.filter(r=>r.decision==='SUBMIT_NATIVE_ADJUDICATION'&&r.pending.length===0).length,12);
 assert.equal(rows.filter(r=>r.decision==='COMPLETE_CRITERIA'&&r.pending.join('')==='G').length,6);
 // Prevent evidence promotion if a record, dependency, or authority changes.
 for(const change of [r=>r.checkout='0'.repeat(40),r=>r.records.pop(),r=>r.records[0].visible_sha='0'.repeat(64),r=>r.records[0].deferred_review_verified=false,r=>r.records[0].visible_options_verified=false,r=>r.records[0].distractor_feedback_verified=true,r=>r.git_blobs['src/main.js']='0'.repeat(40),r=>r.fixture_only=false]){
  const bad=structuredClone(cellDeferredH);change(bad);assert.throws(()=>verifyDeferredH(bad,bank,readFileSync,blob,sha));
 }
 for(const level of c.levels){
  const pool=bank.filter(q=>q.level===level);
  const preview=allocateExclusiveSubtopic(pool,{...scope,area:'naturales',level},{candidatePreview:true});
  assert.equal(preview.distinct,6);assert.deepEqual(preview.forms.map(f=>f.length),[2,1,1,1,1]);assert.equal(preview.contractual,false);
  assert.throws(()=>allocateExclusiveSubtopic(pool,{...scope,area:'naturales',level}),/Déficit/);
 }
 console.log('ADM_CELL_EXAM_NATIVE_DOSSIERS '+JSON.stringify({authority:'NATIVE_CANDIDATE_REVIEW_NO_PASS',records:rows,reviewed:18,verified_B:18,pending_G:6,pending_H:0,submit_native_adjudication:12,new_pass:0}));
});

test('individual R3 G review distinguishes 12 assessment cases from six material overlap holds without granting PASS',async()=>{
 const {reviewCellExamR3G}=await import('../qa/certification/cell-exam-r3-g-review.mjs');
 const rows=reviewCellExamR3G(cellExamCandidates);
 assert.equal(rows.filter(r=>r.criterion.status==='ASSESSED_SUFFICIENT').length,12);
 assert.equal(rows.filter(r=>r.criterion.status==='PARTIAL').length,6);
 assert.ok(rows.every(r=>r.semantic_status==='REVIEW'&&r.new_pass===0));
 assert.throws(()=>reviewCellExamR3G(cellExamCandidates.map((q,i)=>i===0?{...q,prompt:q.prompt+' alterado'}:q)),/stale visible G identity/);
 console.log('ADM_CELL_EXAM_G_REVIEW '+JSON.stringify({reviewed:18,sufficient:12,held:6,records:rows,new_pass:0}));
});

// Negative controls for the same exact transition and the recovered Study IDs.
test('text-only Cell renderer transition preserves the pinned scope, not arbitrary drift',async()=>{
 const {readFileSync}=await import('node:fs');
 const {createHash}=await import('node:crypto');
 const {projectCellTransferSuccessors}=await import('../qa/certification/cell-study-cohort-recovery.mjs');
 const bytes=readFileSync('src/visualRenderer.js'),old='b47c440b1d7dc6bafd227880f6260bc6a5fc9970';
 const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 const reader=path=>readFileSync(path),drift=path=>path==='src/visualRenderer.js'?Buffer.concat([bytes,Buffer.from('\n// unrelated')]):reader(path);
 const study=projectCellTransferSuccessors().rows,readers=[observeCe03StudyH(),observeFiveStudyH()];
 const observed=study.filter(q=>readers.some(f=>f(q)));
 assert.equal(observed.length,5);
 assert.equal(cellExamCandidates.length,18);
 for(const q of [...observed,...cellExamCandidates]){
  assert.equal(q.visual==null,true);
  assert.equal(renderVisual(q.visual),'');
  if(blob(bytes)!==old)assert.equal(matchesCellTextRenderer(bytes,old,q),true);
  assert.equal(matchesCellTextRenderer(bytes,'0'.repeat(40),q),false);
  assert.equal(matchesCellTextRenderer(drift('src/visualRenderer.js'),old,q),false);
  assert.equal(matchesCellTextRenderer(bytes,old,{...q,visual:{type:'bar'}}),false);
  assert.equal(matchesCellTextRenderer(bytes,old,{...q,subtopic:'Otro'}),false);
 }
 for(const q of observed){
  assert.equal(observeFiveStudyH(drift)(q),null);
  assert.equal(observeFiveStudyH()({...q,visual:{type:'bar'}}),null);
 }
});
