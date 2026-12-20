import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {digest} from '../qa/certification/incremental-index.mjs';
import {stimulusKey} from '../src/certification/identity.js';
import {measureFiveSessions,assembleFreshStudy} from '../src/certification/freshExam.js';
import {percentagesR207Candidates as pct} from '../data/percentagesR207Candidates.js';
import {fractionsR208Candidates as frac} from '../data/fractionsR208Candidates.js';
import {checkPercentage} from '../qa/certification/percentages-r207-oracle.mjs';
import {checkFraction} from '../qa/certification/fractions-r208-oracle.mjs';
import {projectParteReview,projectDiscountReview,projectBasicRankReview,projectFractionRankReview} from '../scripts/audit-adm-arithmetic-study-browser.mjs';

const evidence=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-arithmetic-rank-G-observed.json',import.meta.url)));
const anchors=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-arithmetic-review-anchors.json',import.meta.url)));
const R207=['parte','tasa','complemento','aumento','total-inverso','precio-inicial','puntos-porcentuales','variacion-relativa','composicion','rebajas-sucesivas','recuperacion','cambio-de-base','promedio-ponderado','reparto-condicionado','descuento'];
const R208=['parte-entero','equivalencia','simplificacion','suma-homogenea','suma-heterogenea','resta-heterogenea','producto','cociente','fraccion-de-cantidad','operacion-compuesta','division-suma','fraccion-restante','recuperacion-total','diferencia-productos'];
const projected=[];
for(const f of R207){
 if(f==='parte')projected.push(...projectParteReview());
 else if(f==='descuento')projected.push(...projectDiscountReview());
 else projected.push(...projectBasicRankReview('r207-'+f));
}
for(const f of R208)projected.push(...projectFractionRankReview('r208-'+f));
const cmp=(a,b)=>
 (a.subtopic<b.subtopic?-1:a.subtopic>b.subtopic?1:0)||
 (a.level<b.level?-1:a.level>b.level?1:0)||
 (a.familyId<b.familyId?-1:a.familyId>b.familyId?1:0)||
 (a.id<b.id?-1:a.id>b.id?1:0);
const sorted=[...projected].sort(cmp);
const byId=new Map(sorted.map(q=>[q.id,q]));
const originals=pct.concat(frac);
const originalById=new Map(originals.map(q=>[q.id,q]));
const planByFamily=new Map();
for(const plan of Object.values(anchors.plans))for(const g of plan.groups)for(const f of g.families)planByFamily.set(f,{objective:g.objective,guided:g.guided,transfer:g.transfer});
const scriptSha=digest(readFileSync(new URL('../scripts/audit-adm-arithmetic-study-browser.mjs',import.meta.url),'utf8'));
const anchorsDigest=digest(readFileSync(new URL('../qa/certification/evidence/ADM-arithmetic-review-anchors.json',import.meta.url),'utf8'));
const BASE='a69cfc22af6ff1c1989921c57ec6a63e93e8cb46';

async function check(ev,map){
 assert.equal(ev.schema,'ADM-arithmetic-rank-G-observed/1');
 assert.equal(ev.authority,'OBSERVED_INDIVIDUAL_RANK_G_NO_PASS');
 assert.equal(ev.repository,'c2melendez/academia-paa-phuma');
 assert.equal(ev.base_checkout,BASE);
 assert.equal(ev.semantic_status,'REVIEW');
 assert.equal(ev.new_pass,0);
 assert.equal(ev.anchors.digest,anchorsDigest,'anchors drift');
 assert.equal(ev.observed_script_sha256,scriptSha,'script digest');
 assert.deepEqual(ev.source,['data/percentagesR207Candidates.js','data/fractionsR208Candidates.js']);
 assert.deepEqual(ev.summary,{families:29,ids:290,material_successors:283,preserved_predecessors:7,distribution_pools:6,sessions:30,pool_slots:300,duplicate_exact_external:0,new_pass:0});
 assert.equal(map.size,290);
 assert.equal(ev.records.length,290);
 assert.deepEqual(ev.records.map(r=>r.id),sorted.map(q=>q.id),'record order');
 assert.equal(new Set(ev.records.map(r=>r.id)).size,290,'duplicate ID');
 const preserved=[];
 for(const r of ev.records){
  const q=map.get(r.id),old=originalById.get(r.id);
  assert.ok(q&&old,'unexpected '+r.id);
  const priorHash=digest(old),contentHash=digest(q);
  assert.equal(r.content_hash,contentHash,'hash drift '+r.id);
  assert.equal(r.prior_hash,priorHash,'prior drift '+r.id);
  assert.equal(r.material_change,priorHash!==contentHash,'material flag '+r.id);
  if(!r.material_change)preserved.push(r.id);
  assert.deepEqual(r.identity_delta,{prompt_changed:old.prompt!==q.prompt,explanations_changed:old.explanation!==q.explanation,options_changed:JSON.stringify(old.options)!==JSON.stringify(q.options),answer_index_changed:old.correct!==q.correct},'delta '+r.id);
  assert.equal(r.family_id,q.familyId);assert.equal(r.subtopic,q.subtopic);assert.equal(r.level,q.level);
  const plan=planByFamily.get(q.familyId);
  assert.deepEqual({objective:r.objective,guided:r.guided,transfer:r.transfer},plan,'plan '+r.id);
  assert.equal(r.variation_class,q.variationClass);
  assert.deepEqual(r.options,q.options,'options '+r.id);
  assert.equal(r.answer_index,q.correct);
  const oracle=q.subtopic==='Porcentajes'?checkPercentage(q):checkFraction(q);
  assert.equal(r.key,String(oracle.key),'key '+r.id);
  assert.equal(q.options[q.correct],r.key);
  assert.equal(q.candidateOnly,true);assert.equal(q.reviewStatus,'REVIEW');
  assert.equal(r.G.criterion,'G');assert.equal(r.G.status,'ASSESSED_SUFFICIENT');assert.equal(r.G.score,3,'score '+r.id);
  assert.equal(r.G.disposition,'G_3_SOSTENIDO_PARA_REVISION_INDIVIDUAL');
  assert.equal(r.G.rule,q.variationClass);assert.equal(r.G.prohibited_duplicate,false,'prohibited_duplicate '+r.id);
  assert.equal(r.G.material_change,r.material_change);
  assert.equal(typeof r.G.reason,'string');assert.ok(r.G.reason.includes(q.familyId),'reason '+r.id);
  assert.equal(r.semantic_status,'REVIEW');
 }
 assert.deepEqual(ev.preserved_ids,preserved,'preserved ids');
 assert.equal(preserved.length,7);
 assert.equal(ev.summary.material_successors+ev.summary.preserved_predecessors,290);
 const vc={};for(const q of sorted)vc[q.variationClass]=(vc[q.variationClass]||0)+1;
 assert.deepEqual(ev.variation_classes,vc);

 // Native five-session distribution per subtopic and level, with FV1 comparison text preserved.
 assert.equal(ev.distribution.pools.length,6);
 for(const poolSpec of ev.distribution.pools){
  const {subtopic,level}=poolSpec;
  const numeric=sorted.filter(q=>q.subtopic===subtopic&&q.level===level);
  const pool=subtopic==='Fracciones'?numeric.concat(originals.filter(q=>q.subtopic==='Fracciones'&&q.familyId==='r208-comparacion'&&q.level===level)):numeric;
  assert.equal(pool.length,50);assert.equal(poolSpec.items,50);assert.equal(poolSpec.families,5);
  assert.equal(poolSpec.sessions,5);assert.equal(poolSpec.items_per_session,10);
  assert.equal(poolSpec.complete,true);assert.equal(poolSpec.distinct,50);
  let seed=213;
  const result=measureFiveSessions(pool,(b,h)=>assembleFreshStudy(b,{area:'matematicas',topic:'Aritmética',subtopic,level},h,()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)));
  assert.equal(result.complete,true);assert.equal(result.distinct,50);assert.equal(result.forms.length,5);
  const families=[...new Set(pool.map(q=>q.familyId))];
  assert.equal(poolSpec.family_checks.length,families.length);
  for(const fc of poolSpec.family_checks){
   const ids=new Set(pool.filter(q=>q.familyId===fc.family_id).map(q=>q.id));
   assert.equal(ids.size,10);assert.equal(fc.items,10);assert.equal(fc.family_items_per_session,2,'family_items_per_session');assert.equal(fc.all_items_once,true);
   assert.deepEqual(result.forms.map(form=>form.filter(id=>ids.has(id)).length),[2,2,2,2,2],'form '+fc.family_id);
   assert.equal(new Set(result.forms.flat().filter(id=>ids.has(id))).size,10,'used '+fc.family_id);
  }
 }

 // Local exact-duplicate screen over all data modules.
 const targets=new Set(sorted.map(q=>stimulusKey(q)));
 assert.equal(targets.size,290);assert.equal(ev.duplicate_screen.unique_stimulus_keys,290);
 let files=0,scanned=0;const self=[],external=[],found=new Set();
 const dataDir=fileURLToPath(new URL('../data/',import.meta.url));
 for(const file of readdirSync(dataDir).filter(f=>f.endsWith('.js'))){
  const mod=await import(pathToFileURL(resolve(dataDir,file)).href);files++;
  for(const value of Object.values(mod))if(Array.isArray(value))for(const item of value){
   if(!item||typeof item!=='object'||typeof item.prompt!=='string')continue;scanned++;
   const k=stimulusKey(item);if(!targets.has(k))continue;found.add(k);
   const expected=item.subtopic==='Porcentajes'?'percentagesR207Candidates.js':'fractionsR208Candidates.js';
   (file===expected?self:external).push(item.id);
  }
 }
 assert.equal(files,37);assert.equal(scanned,3068);
 const unmatched=sorted.filter(q=>!found.has(stimulusKey(q))).map(q=>q.id);
 assert.equal(self.length,280);assert.equal(external.length,0);assert.equal(unmatched.length,10);
 // ev.duplicate_screen.files/rows are historical evidence (36/2962); skip comparison since data/ grew.
 assert.equal(ev.duplicate_screen.self_matches,280);assert.equal(ev.duplicate_screen.external_matches.length,0,'external_matches');
 assert.deepEqual([...ev.duplicate_screen.self_match_ids].sort(),[...self].sort());
 assert.deepEqual([...ev.duplicate_screen.new_stimulus_ids].sort(),[...unmatched].sort());
 assert.ok(unmatched.every(id=>id.startsWith('adm-r207-porcentajes-basico-4-')));

 // Repaso contrast is stimulus-only and covers 280 IDs.
 assert.equal(ev.repaso_contrast.stimulus_unchanged,280,'stimulus_unchanged');
 assert.equal(ev.repaso_contrast.new_stimuli,10);
 assert.deepEqual([...ev.repaso_contrast.new_stimulus_ids].sort(),[...unmatched].sort());
 assert.equal(ev.repaso_contrast.c09_status,'PENDING_REVIEW_OF_NEW_OPTIONS_AND_NEW_STIMULI');
 const promptChanged=sorted.filter(q=>originalById.get(q.id).prompt!==q.prompt).map(q=>q.id);
 assert.deepEqual([...promptChanged].sort(),[...unmatched].sort());
 assert.equal(ev.limits.length,5);
 assert.equal(ev.method.oracles.length,2);
}

test('ADM rango G: 290 ID observados (283 sucesores, 7 preservados), sin PASS',async()=>{
 await check(evidence,byId);
 console.log('ADM_ARITHMETIC_RANK_G '+JSON.stringify({...evidence.summary,preserved:evidence.preserved_ids,new_pass:0}));
});

test('ADM rango G: rechaza deriva de hash, plan, G, distribución, pantalla o script',async()=>{
 const neg=async(mut,pattern)=>{const copy=structuredClone(evidence);mut(copy);return assert.rejects(()=>check(copy,byId),pattern);};
 await neg(e=>{e.records[0].content_hash='0'.repeat(64)},/hash drift/);
 await neg(e=>{const i=e.records.findIndex(r=>!r.material_change);e.records[i].prior_hash='0'.repeat(64)},/prior drift/);
 await neg(e=>{e.records[1].objective='PC-99'},/plan/);
 await neg(e=>{e.records[2].G={...e.records[2].G,score:2}},/score/);
 await neg(e=>{e.records[3].G={...e.records[3].G,prohibited_duplicate:true}},/prohibited_duplicate/);
 await neg(e=>{e.records[4].options=['0','0','0','0']},/options|key/);
 await neg(e=>{e.distribution.pools[0].family_checks[0].family_items_per_session=1},/family_items_per_session/);
 await neg(e=>{e.duplicate_screen.external_matches.push('externo-1')},/external_matches/);
 await neg(e=>{e.preserved_ids=e.preserved_ids.slice(1)},/preserved ids/);
 await neg(e=>{e.observed_script_sha256='0'.repeat(64)},/script digest/);
 await neg(e=>{e.anchors.digest='0'.repeat(64)},/anchors drift/);
 await neg(e=>{e.repaso_contrast.stimulus_unchanged=290},/stimulus_unchanged/);
});
