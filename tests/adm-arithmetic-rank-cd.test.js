import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {rankItems} from '../qa/certification/adm-arithmetic-rank-difficulty.mjs';
import {sortedRankItems,observeRankCD,inspectRankDistractors,inspectRankClarity} from '../qa/certification/adm-arithmetic-rank-cd.mjs';

const BASE='ab7c7a71ab30633fd3065d5da34b5388b55d39dd';
const cEvidence=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-arithmetic-rank-C-observed.json',import.meta.url),'utf8'));
const dEvidence=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-arithmetic-rank-D-observed.json',import.meta.url),'utf8'));
const scriptSha=digest(readFileSync(new URL('../scripts/audit-adm-arithmetic-study-browser.mjs',import.meta.url),'utf8'));
const oracleShas=[
 ['qa/certification/percentages-r207-oracle.mjs',digest(readFileSync(new URL('../qa/certification/percentages-r207-oracle.mjs',import.meta.url),'utf8'))],
 ['qa/certification/fractions-r208-oracle.mjs',digest(readFileSync(new URL('../qa/certification/fractions-r208-oracle.mjs',import.meta.url),'utf8'))]
];
const byId=new Map(sortedRankItems().map(q=>[q.id,q]));

function checkC(ev,map){
 assert.equal(ev.schema,'ADM-arithmetic-rank-C-observed/1');
 assert.equal(ev.authority,'OBSERVED_INDIVIDUAL_RANK_C_REVIEW_NO_PASS');
 assert.equal(ev.repository,'c2melendez/academia-paa-phuma');
 assert.equal(ev.base_checkout,BASE);
 assert.equal(ev.semantic_status,'REVIEW');assert.equal(ev.new_pass,0);
 assert.deepEqual(ev.oracles,oracleShas.map(([p])=>p));
 assert.equal(map.size,290);
 assert.equal(ev.position_review.length,29);
 assert.deepEqual(ev.summary,{
  families:29,ids:290,pct_ids:150,frac_ids:140,
  distinct_four_options:290,causal_three_causes:290,
  form_signal_ids:20,unique_length_extreme_ids:19,unique_format_class_ids:1,
  position_balanced_families:29,new_pass:0
 });
 assert.equal(ev.records.length,290);
 assert.equal(new Set(ev.records.map(r=>r.id)).size,290);
 for(const r of ev.records){
  const q=map.get(r.id);assert.ok(q,'unexpected '+r.id);
  assert.equal(r.content_hash,digest(q),'hash drift '+r.id);
  assert.equal(r.family_id,q.familyId);assert.equal(r.subtopic,q.subtopic);assert.equal(r.level,q.level);
  assert.deepEqual(r.option_values,q.options,'options '+r.id);
  assert.equal(r.key_index,q.correct);
  assert.equal(r.key,q.options[q.correct]);
  assert.equal(r.distinct_values,4);assert.equal(r.distinct_causes,3);
  assert.equal(r.semantic_status,'REVIEW');
  assert.equal(r.form_signal,r.unique_format_class||r.unique_length_extreme);
  assert.equal(r.C.criterion,'C');
  assert.equal(r.C.status,r.form_signal?'REVIEW_FORM_SIGNAL':'ASSESSED_SUFFICIENT');
  assert.equal(r.C.score,r.form_signal?null:3);
  assert.equal(r.C.semantic_status,'REVIEW');
  assert.deepEqual(inspectRankDistractors(q),r,'recompute '+r.id);
 }
 for(const f of ev.position_review){
  assert.equal(f.items,10,f.family_id);
  assert.equal(f.position_histogram.reduce((a,b)=>a+b,0),10,f.family_id);
  assert.ok(f.position_histogram.every(n=>n>=2),f.family_id);
  assert.equal(f.position_balanced,true,f.family_id);
 }
 assert.equal(ev.form_signal_ids.length,20);
 assert.deepEqual(observeRankCD().C,cEvidence);
}

function checkD(ev,map){
 assert.equal(ev.schema,'ADM-arithmetic-rank-D-observed/1');
 assert.equal(ev.authority,'OBSERVED_INDIVIDUAL_RANK_D_REVIEW_NO_PASS');
 assert.equal(ev.base_checkout,BASE);
 assert.equal(ev.semantic_status,'REVIEW');assert.equal(ev.new_pass,0);
 assert.equal(map.size,290);
 assert.deepEqual(ev.summary,{
  families:29,ids:290,pct_ids:150,frac_ids:140,
  unique_rule_parsed:290,unique_key:290,four_valid_options:290,
  explicit_request:290,absent_reference_free:290,placeholder_free:290,new_pass:0
 });
 assert.equal(ev.records.length,290);
 assert.equal(new Set(ev.records.map(r=>r.id)).size,290);
 for(const r of ev.records){
  const q=map.get(r.id);assert.ok(q,'unexpected '+r.id);
  assert.equal(r.content_hash,digest(q),'hash drift '+r.id);
  assert.equal(r.family_id,q.familyId);assert.equal(r.subtopic,q.subtopic);assert.equal(r.level,q.level);
  assert.equal(r.key,q.options[q.correct]);
  assert.equal(r.key_index,q.correct);
  assert.equal(r.parsed_rule,'UNIQUE');
  assert.equal(r.D.criterion,'D');assert.equal(r.D.status,'ASSESSED_SUFFICIENT');assert.equal(r.D.score,3);
  assert.equal(r.D.semantic_status,'REVIEW');assert.equal(r.semantic_status,'REVIEW');
  assert.deepEqual(inspectRankClarity(q),r,'recompute '+r.id);
 }
 assert.deepEqual(observeRankCD().D,dEvidence);
}

test('ADM rango C: 290 proyectados con opciones distintas, causas causales y señales de forma en REVIEW',()=>{
 assert.equal(scriptSha.length,64);
 checkC(cEvidence,byId);
 console.log('ADM_ARITHMETIC_RANK_C '+JSON.stringify({...cEvidence.summary,script_sha256:scriptSha.slice(0,12),new_pass:0}));
});

test('ADM rango D: 290 proyectados con regla visible única, petición explícita y opciones válidas en REVIEW',()=>{
 checkD(dEvidence,byId);
 console.log('ADM_ARITHMETIC_RANK_D '+JSON.stringify({...dEvidence.summary,new_pass:0}));
});

test('ADM rango C/D: rechaza clave equivocada, opción equivalente, causa ausente, referencia ausente y petición no explícita',()=>{
 const q=[...byId.values()].find(x=>x.subtopic==='Porcentajes');
 assert.ok(q);
 const keyWrong=structuredClone(q);keyWrong.correct=(q.correct+1)%4;
 assert.throws(()=>inspectRankDistractors(keyWrong),/incorrect or nonunique key|key option drift|incorrect key/);
 assert.throws(()=>inspectRankClarity(keyWrong),/incorrect or nonunique key|incorrect or nonunique key|incorrect key/);
 const duplicate=structuredClone(q);duplicate.options[(q.correct+1)%4]=duplicate.options[q.correct];
 assert.throws(()=>inspectRankDistractors(duplicate),/equivalent options/);
 assert.throws(()=>inspectRankClarity(duplicate),/literal duplicate options|equivalent options/);
 const noncausal=structuredClone(q);noncausal.optionExplanations[(q.correct+1)%4]='explicación genérica';
 assert.throws(()=>inspectRankDistractors(noncausal),/reviewed cause|not causal/);
 const absent=structuredClone(q);absent.prompt+=' Observa la figura.';
 assert.throws(()=>inspectRankClarity(absent),/absent material/);
 const noRequest=structuredClone(q);noRequest.prompt=noRequest.prompt.replace(/¿[^?]*\?/,'');
 assert.throws(()=>inspectRankClarity(noRequest),/unsupported or ambiguous|missing explicit request/);
 const corrupted=structuredClone(q);corrupted.prompt=corrupted.prompt.replace('á','Ã¡');
 assert.throws(()=>inspectRankClarity(corrupted),/encoding corruption/);
});

test('ADM rango C: identifica señales de longitud y de clase de formato sin marcar PASS',()=>{
 const length=byId.get('adm-r207-porcentajes-intermedio-0-6');
 const format=byId.get('adm-r207-porcentajes-avanzado-3-5');
 assert.ok(length&&format);
 const rl=inspectRankDistractors(length),rf=inspectRankDistractors(format);
 assert.equal(rl.unique_length_extreme,true);assert.equal(rl.unique_format_class,false);
 assert.equal(rl.form_signal,true);assert.equal(rl.C.status,'REVIEW_FORM_SIGNAL');assert.equal(rl.C.score,null);
 assert.equal(rf.unique_format_class,true);assert.equal(rf.form_signal,true);
 assert.equal(rf.C.status,'REVIEW_FORM_SIGNAL');assert.equal(rf.C.score,null);
 const clean=byId.get('adm-r207-porcentajes-basico-0-0');
 assert.equal(inspectRankDistractors(clean).form_signal,false);
});
