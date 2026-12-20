import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {projectParteReview,projectDiscountReview,projectBasicRankReview,projectFractionRankReview} from '../scripts/audit-adm-arithmetic-study-browser.mjs';
import {inspectPercentageRankCausal} from '../qa/certification/percentages-r207-oracle.mjs';
import {inspectFractionRankCausal} from '../qa/certification/fractions-r208-oracle.mjs';
import {percentagesR207Candidates as pct} from '../data/percentagesR207Candidates.js';
import {fractionsR208Candidates as frac} from '../data/fractionsR208Candidates.js';

const evidence=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-arithmetic-rank-E-observed.json',import.meta.url),'utf8'));
const R207=['tasa','complemento','aumento','total-inverso','precio-inicial','variacion-relativa','rebajas-sucesivas','recuperacion','cambio-de-base','promedio-ponderado','reparto-condicionado','puntos-porcentuales','composicion'];
const R208=['parte-entero','equivalencia','simplificacion','suma-homogenea','suma-heterogenea','resta-heterogenea','producto','cociente','fraccion-de-cantidad','operacion-compuesta','division-suma','fraccion-restante','recuperacion-total','diferencia-productos'];
const items=[...projectParteReview(),...projectDiscountReview(),...R207.flatMap(f=>projectBasicRankReview('r207-'+f)),...R208.flatMap(f=>projectFractionRankReview('r208-'+f))];
const cmp=(a,b)=>
 (a.subtopic<b.subtopic?-1:a.subtopic>b.subtopic?1:0)||
 (a.level<b.level?-1:a.level>b.level?1:0)||
 (a.familyId<b.familyId?-1:a.familyId>b.familyId?1:0)||
 (a.id<b.id?-1:a.id>b.id?1:0);
const sorted=[...items].sort(cmp),byId=new Map(sorted.map(q=>[q.id,q]));
const originalById=new Map([...pct,...frac].map(q=>[q.id,q]));
const scriptSha=digest(readFileSync(new URL('../scripts/audit-adm-arithmetic-study-browser.mjs',import.meta.url),'utf8'));
const anchorsDigest=digest(readFileSync(new URL('../qa/certification/evidence/ADM-arithmetic-review-anchors.json',import.meta.url),'utf8'));
// Historical E excludes comparison. Pin both producers and replay all numeric records.
assert.equal(digest(readFileSync(new URL('../qa/certification/fractions-r208-oracle.mjs',import.meta.url),'utf8')),'6da03b50185df4b842de9cc477b8c48b49958bfd28a41249abb0c4ad4c4cf8dd');
const oracleDigests=[
 ['qa/certification/percentages-r207-oracle.mjs',digest(readFileSync(new URL('../qa/certification/percentages-r207-oracle.mjs',import.meta.url),'utf8'))],
 ['qa/certification/fractions-r208-oracle.mjs','e0fd7ca8b93d23278ba3f6168749edb4a6399c1347c0be45efc8a254e17649ac']
];
const BASE='666b5920ff84202b15f1b565ef2b69b11c8db0fe';
const inspect=q=>q.subtopic==='Porcentajes'?inspectPercentageRankCausal(q):inspectFractionRankCausal(q);

function check(ev,map){
 assert.equal(ev.schema,'ADM-arithmetic-rank-E-observed/1');
 assert.equal(ev.authority,'OBSERVED_INDIVIDUAL_RANK_E_REVIEW_NO_PASS');
 assert.equal(ev.repository,'c2melendez/academia-paa-phuma');
 assert.equal(ev.base_checkout,BASE);
 assert.equal(ev.semantic_status,'REVIEW');
 assert.equal(ev.new_pass,undefined);
 assert.deepEqual(ev.source,['data/percentagesR207Candidates.js','data/fractionsR208Candidates.js']);
 assert.deepEqual(ev.anchors,{path:'qa/certification/evidence/ADM-arithmetic-review-anchors.json',digest:anchorsDigest});
 assert.equal(ev.observed_script_sha256,scriptSha,'script digest');
 assert.deepEqual(ev.oracles.map(o=>[o.path,o.digest]),oracleDigests,'oracle digest');
 assert.deepEqual(ev.summary,{families:29,ids:290,pct_ids:150,frac_ids:140,verified_feedback_ids:290,repaired_feedback_ids:33,new_pass:0});
 assert.equal(ev.repaired_feedback_ids.length,33);
 assert.equal(new Set(ev.repaired_feedback_ids).size,33);
 assert.ok(ev.repaired_feedback_ids.every(id=>map.get(id)?.familyId.startsWith('r208-')),'repaired ids in fraction families');
 assert.equal(ev.records.length,290,'records');
 assert.equal(new Set(ev.records.map(r=>r.id)).size,290,'duplicate ID');
 assert.deepEqual(ev.records.map(r=>r.id),sorted.map(q=>q.id),'record order');
 let repaired=0;
 for(const r of ev.records){
  const q=map.get(r.id),old=originalById.get(r.id);
  assert.ok(q&&old,'unexpected '+r.id);
  const res=inspect(q);
  assert.equal(r.content_hash,digest(q),'hash drift '+r.id);
  assert.equal(r.family_id,q.familyId);assert.equal(r.subtopic,q.subtopic);assert.equal(r.level,q.level);
  assert.equal(r.key,String(res.key),'key '+r.id);
  assert.deepEqual(r.options,q.options,'options '+r.id);
  assert.equal(r.answer_index,q.correct);
  assert.equal(r.option_explanations_sha256,digest(q.optionExplanations),'feedback hash '+r.id);
  assert.equal(r.correct_feedback_sha256,digest(q.optionExplanations[q.correct]),'correct feedback hash '+r.id);
  assert.equal(Object.keys(q.optionExplanations).length,4,'feedback cardinality '+r.id);
  assert.equal(q.options[q.correct],String(res.key));
  assert.equal(q.optionExplanations[q.correct],q.explanation);
  assert.ok(q.explanation.endsWith(' Resultado: '+res.key+'.'),'correct result '+r.id);
  if(q.familyId==='r207-descuento'){
   const m=/^Una mochila tiene precio de L (\d+) y un descuento de (\d+)%\. ¿Cuánto se paga en lempiras\?$/.exec(q.prompt);
   assert.ok(m,'discount prompt '+r.id);
   assert.equal(q.explanation,'Resta el descuento al precio original; paga '+(100-Number(m[2]))+'% de '+m[1]+'. Resultado: '+res.key+'.','discount rule '+r.id);
  }else{
   assert.equal(q.prompt,old.prompt,'prompt reuse '+r.id);
   assert.equal(q.explanation,old.explanation,'explanation reuse '+r.id);
  }
  assert.equal(r.wrong_causes.length,3,'wrong causes '+r.id);
  const idx=r.wrong_causes.map(w=>w.index);
  assert.equal(new Set(idx).size,3);
  assert.ok(idx.every(i=>i>=0&&i<4&&i!==q.correct));
  assert.deepEqual(idx,[...idx].sort((a,b)=>a-b));
  assert.equal(new Set(r.wrong_causes.map(w=>w.cause)).size,3,'distinct causes '+r.id);
  for(const w of r.wrong_causes){
   assert.equal(w.option,q.options[w.index]);
   assert.equal(typeof w.cause,'string');assert.ok(w.cause.length>=10,'specific cause '+r.id);
   assert.equal(q.optionExplanations[w.index],w.cause+' '+q.explanation,'causal alignment '+r.id);
  }
  assert.deepEqual(r.wrong_causes.map(w=>w.cause),res.wrong,'oracle causes '+r.id);
  assert.equal(r.feedback_repaired,ev.repaired_feedback_ids.includes(r.id),'repair flag '+r.id);
  if(r.feedback_repaired)repaired++;
  assert.deepEqual(r.E,{criterion:'E',status:'ASSESSED_SUFFICIENT',score:3,subcheck:'VISIBLE_MISCONCEPTION_RESULTS_AND_FEEDBACK_ALIGNMENT',correct_rule:true,wrong_causes:3,semantic_status:'REVIEW'});
  assert.equal(r.semantic_status,'REVIEW');
  assert.equal(q.candidateOnly,true);assert.equal(q.reviewStatus,'REVIEW');
 }
 assert.equal(repaired,33);
}

test('ADM rango E: 290 ID con feedback causal individual verificado desde el estímulo, sin PASS',()=>{
 check(evidence,byId);
 console.log('ADM_ARITHMETIC_RANK_E '+JSON.stringify({...evidence.summary,repaired:evidence.repaired_feedback_ids.length,new_pass:0}));
});

test('ADM rango E: rechaza causa genérica, opción sin causa, regla vacía y deriva de evidencia',()=>{
 const pctQ=projectBasicRankReview('r207-tasa')[1];
 const fracQ=projectFractionRankReview('r208-division-suma')[0];
 for(const q of [pctQ,fracQ]){
  const w=q.options.findIndex((_,i)=>i!==q.correct);
  const bad=structuredClone(q);
  bad.optionExplanations[w]='Respuesta incorrecta. '+bad.explanation;
  assert.throws(()=>inspect(bad),/wrong feedback not causal/);
  const missing=structuredClone(q);
  missing.options[w]='999999';
  assert.throws(()=>inspect(missing),/option without reviewed cause/);
  const generic=structuredClone(q);
  generic.explanation='Regla. Resultado: '+missing.options[missing.correct]+'.';
  generic.optionExplanations[generic.correct]=generic.explanation;
  assert.throws(()=>inspect(generic),/correct rule/);
 }
 const neg=(mut,pattern)=>{
  const copy=structuredClone(evidence);mut(copy);
  assert.throws(()=>check(copy,byId),pattern);
 };
 neg(e=>{e.records[0].content_hash='0'.repeat(64)},/hash drift/);
 neg(e=>{e.records[1].wrong_causes[0].cause='Causa genérica.'},/hash drift|causal alignment/);
 neg(e=>{e.records[2].content_hash='0'.repeat(64)},/hash drift/);
 neg(e=>{e.observed_script_sha256='0'.repeat(64)},/script digest/);
 neg(e=>{e.oracles[0].digest='0'.repeat(64)},/oracle digest/);
 neg(e=>{e.anchors.digest='0'.repeat(64)},/anchors/);
 neg(e=>{e.repaired_feedback_ids=e.repaired_feedback_ids.slice(1)},/33|repaired/);
 neg(e=>{e.summary.verified_feedback_ids=289},/summary|Expected/);
 neg(e=>{e.records.pop()},/records/);
 neg(e=>{e.records[0].E={...e.records[0].E,score:2}},/score|E/);
});
