import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {projectParteReview,projectDiscountReview,projectBasicRankReview,projectFractionRankReview} from '../scripts/audit-adm-arithmetic-study-browser.mjs';

const evidence=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-arithmetic-rank-H-observed.json',import.meta.url),'utf8'));
const rankFamilies=['tasa','complemento','aumento','total-inverso','precio-inicial','puntos-porcentuales','variacion-relativa','composicion','rebajas-sucesivas','recuperacion','cambio-de-base','promedio-ponderado','reparto-condicionado'];
const fractionFamilies=['parte-entero','equivalencia','simplificacion','suma-homogenea','suma-heterogenea','resta-heterogenea','producto','cociente','fraccion-de-cantidad','operacion-compuesta','division-suma','fraccion-restante','recuperacion-total','diferencia-productos'];
const items=[
 ...projectParteReview(),
 ...rankFamilies.flatMap(f=>projectBasicRankReview('r207-'+f)),
 ...projectDiscountReview(),
 ...fractionFamilies.flatMap(f=>projectFractionRankReview('r208-'+f))
];
const byId=new Map(items.map(q=>[q.id,q]));
const scriptSha=digest(readFileSync(new URL('../scripts/audit-adm-arithmetic-study-browser.mjs',import.meta.url),'utf8'));
const EXPECTED=['1365/0','1365/1','1365/2','1365/3','390/0','390/1','390/2','390/3'];
const BASE='3378ada646ab8c99152f876591c5ea35a75b477e';

function check(ev,map,sha){
 assert.equal(ev.authority,'ISOLATED_STUDY_H_SUBCHECK_NO_PASS');
 assert.equal(ev.new_pass,0);
 assert.equal(ev.base_checkout,BASE);
 assert.equal(ev.observed_script_sha256,sha,'script digest');
 assert.equal(map.size,290);
 assert.equal(ev.families.length,29,'families');
 assert.equal(ev.records.length,290,'records');
 assert.equal(new Set(ev.records.map(r=>r.id)).size,290,'duplicate ID');
 const ids=[...ev.records.map(r=>r.id)].sort();
 assert.deepEqual(ids,[...map.keys()].sort(),'record ID set');
 for(const r of ev.records){
  const q=map.get(r.id);assert.ok(q,'unexpected '+r.id);
  assert.equal(r.content_hash,digest(q),'hash drift '+r.id);
  assert.equal(r.family_id,q.familyId,'family '+r.id);
  assert.equal(r.level,q.level,'level '+r.id);
  assert.equal(r.subtopic,q.subtopic,'subtopic '+r.id);
  assert.deepEqual([...r.paths].sort(),EXPECTED,'paths '+r.id);
 }
 for(const [path,hash] of Object.entries(ev.environment.served_sources))
  assert.equal(digest(readFileSync(new URL('../'+path,import.meta.url),'utf8')),hash,'served source drift '+path);
 assert.equal(ev.summary.families,29);assert.equal(ev.summary.ids,290);assert.equal(ev.summary.paths,2320);assert.equal(ev.summary.new_pass,0);
}

test('ADM rango H: 290 sucesores observados en Chrome local, 2320 rutas, sin PASS',()=>{
 check(evidence,byId,scriptSha);
 console.log('ADM_ARITHMETIC_RANK_H '+JSON.stringify({families:evidence.families.length,ids:evidence.records.length,paths:evidence.summary.paths,browser:evidence.environment.browser,playwright:evidence.environment.playwright,run_id:evidence.environment.run_id,new_pass:0}));
});

test('ADM rango H: rechaza deriva de hash, ruta faltante, script o fuente distinta',()=>{
 const a=structuredClone(evidence);a.records[0].content_hash='0'.repeat(64);
 assert.throws(()=>check(a,byId,scriptSha),/hash drift/);
 const b=structuredClone(evidence);b.records[3].paths=b.records[3].paths.slice(1);
 assert.throws(()=>check(b,byId,scriptSha),/paths/);
 const c=structuredClone(evidence);c.observed_script_sha256='0'.repeat(64);
 assert.throws(()=>check(c,byId,scriptSha),/script digest/);
 const d=structuredClone(evidence);d.environment.served_sources={...d.environment.served_sources,'data/questionBank.js':'0'.repeat(64)};
 assert.throws(()=>check(d,byId,scriptSha),/served source drift/);
 const e=structuredClone(evidence);e.records.push({...e.records[0]});
 assert.throws(()=>check(e,byId,scriptSha),/records/);
 const f=structuredClone(evidence);f.records[0].family_id='r207-otra';
 assert.throws(()=>check(f,byId,scriptSha),/family/);
});
