import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {projectParteReview,projectDiscountReview,projectBasicRankReview,projectFractionRankReview} from '../scripts/audit-adm-arithmetic-study-browser.mjs';

const evidence=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-arithmetic-rank-PC-PF-observed.json',import.meta.url)));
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
const planByFamily=new Map();
for(const plan of Object.values(anchors.plans))for(const g of plan.groups)for(const f of g.families)planByFamily.set(f,{objective:g.objective,guided:g.guided,transfer:g.transfer});
const BASE='a69cfc22af6ff1c1989921c57ec6a63e93e8cb46';
const PLAY='2db57eb05680ca66077de4b50419c66cc622cd84';
const PIN='7b0cd745aabec9eb2cbdaddfbe51d6321c5d02fb';
const BLOB='86faa3256a2cd71ed70d911eeae6ab4043d80895';
const scriptSha=digest(readFileSync(new URL('../scripts/audit-adm-arithmetic-study-browser.mjs',import.meta.url),'utf8'));
const anchorsDigest=digest(readFileSync(new URL('../qa/certification/evidence/ADM-arithmetic-review-anchors.json',import.meta.url),'utf8'));

function check(ev,map){
 assert.equal(ev.schema,'ADM-arithmetic-rank-PC-PF-observed/1');
 assert.equal(ev.authority,'OBSERVED_INDIVIDUAL_RANK_PC_PF_REVIEW_NO_PASS');
 assert.equal(ev.repository,'c2melendez/academia-paa-phuma');
 assert.equal(ev.base_checkout,BASE);
 assert.equal(ev.semantic_status,'REVIEW');
 assert.equal(ev.new_pass,0);
 assert.equal(ev.anchors.digest,anchorsDigest,'anchors drift');
 assert.equal(ev.observed_script_sha256,scriptSha,'script digest');
 assert.equal(ev.inspection,anchors.inspection,'inspection drift');
 assert.equal(ev.play.checkout,PLAY);assert.equal(ev.play.pin_checkout,PIN);
 const files=Object.fromEntries(ev.play.files.map(f=>[f.path,f]));
 assert.equal(files['src/lib/rdg/arithmetic-pilots.ts'].blob,BLOB);
 assert.equal(files[anchors.plans.Porcentajes.plan].sha256,anchors.plans.Porcentajes.sha256,'plan percentages');
 assert.equal(files[anchors.plans.Fracciones.plan].sha256,anchors.plans.Fracciones.sha256,'plan fractions');
 assert.deepEqual(ev.shape_contrast.direct_part_example,{family:'r207-parte',anchor:'Guía Pre-U UNAH 2026, p. impresa 56, pregunta 36',basis:'Calcular una parte con base y tasa expresas; formato de cuatro opciones observado.'});
 assert.equal(ev.shape_contrast.table_reading_counterexample.family,'r207-tasa');
 assert.equal(ev.shape_contrast.table_reading_counterexample.anchor,'Guía Pre-U UNAH 2026, p. impresa 58, pregunta 44');
 assert.match(ev.shape_contrast.table_reading_counterexample.basis,/tabla/i);

 assert.equal(ev.families.length,29,'families');
 const families=new Set(map.values().map(q=>q.familyId));
 assert.equal(families.size,29);
 assert.deepEqual(ev.families.map(f=>f.family_id),[...families].sort(),'family order');
 for(const f of ev.families){
  const q=[...map.values()].find(x=>x.familyId===f.family_id);
  const plan=planByFamily.get(f.family_id);
  assert.equal(f.subtopic,q.subtopic);assert.equal(f.level,q.level);
  assert.deepEqual({objective:f.objective,guided:f.guided,transfer:f.transfer},plan,'plan '+f.family_id);
  assert.equal(f.repaso.checkout,PLAY);assert.equal(f.repaso.pin_checkout,PIN);assert.equal(f.repaso.blob,BLOB);
  assert.equal(f.repaso.guided.id,plan.guided);assert.equal(f.repaso.transfer.id,plan.transfer);
  assert.equal(f.repaso.guided.objective??plan.objective,plan.objective);
  assert.ok(f.repaso.guided.title.length>3&&f.repaso.guided.prompt.length>10,'guided task '+f.family_id);
  assert.ok(f.repaso.transfer.title.length>3&&f.repaso.transfer.prompt.length>10,'transfer task '+f.family_id);
  assert.equal(typeof f.operation,'string');assert.ok(f.operation.length>10);
  assert.equal(f.pc.criterion,'A');assert.equal(f.pc.status,'CANDIDATE_SUPPORT_FOR_REVIEW');assert.equal(f.pc.teaching_match,true);
  assert.ok(f.pc.basis.length>20,'pc basis '+f.family_id);
  const parte=f.family_id==='r207-parte';
  assert.equal(f.pc.guide_anchor.page_printed,6);
  assert.equal(f.pc.guide_anchor.kind,parte?'TEMARIO_Y_EJEMPLO_P56':'TEMARIO');
  assert.equal(f.pc.guide_anchor.example,parte?'p. 56, pregunta 36':null);
  assert.equal(f.pf.criterion,'H');
  if(parte){
   assert.equal(f.pf.status,'ANCHORED_EXAMPLE_FOR_REVIEW');
   assert.equal(f.pf.anchor_kind,'EXAMPLE');assert.equal(f.pf.page_printed,56);assert.equal(f.pf.question,36);
  }else{
   assert.equal(f.pf.status,'UNVERIFIED_NO_INSPECTED_EXAMPLE');
   assert.notEqual(f.pf.anchor_kind,'EXAMPLE');
  }
  if(f.family_id==='r207-tasa')assert.match(f.pf.basis,/tabla/i);
  if(f.family_id==='r208-simplificacion')assert.match(f.pf.basis,/MCD/);
 }
 const pf=ev.families.find(f=>f.family_id==='r207-parte');
 assert.equal(pf.pf.status,'ANCHORED_EXAMPLE_FOR_REVIEW');

 assert.equal(ev.records.length,290);assert.deepEqual(ev.records.map(r=>r.id),sorted.map(q=>q.id));
 for(const r of ev.records){
  const q=map.get(r.id);assert.ok(q,'unexpected '+r.id);
  const f=ev.families.find(x=>x.family_id===q.familyId);
  assert.equal(r.content_hash,digest(q),'hash drift '+r.id);
  assert.equal(r.family_id,q.familyId);assert.equal(r.subtopic,q.subtopic);assert.equal(r.level,q.level);
  assert.deepEqual({objective:r.objective,guided:r.guided,transfer:r.transfer},planByFamily.get(q.familyId),'record plan '+r.id);
  assert.equal(r.operation,f.operation);
  assert.deepEqual(r.pc,{criterion:'A',status:f.pc.status,guide_anchor:f.pc.guide_anchor},'record pc '+r.id);
  assert.deepEqual(r.pf,{criterion:'H',status:f.pf.status,anchor_kind:f.pf.anchor_kind,page_printed:f.pf.page_printed,question:f.pf.question},'record pf '+r.id);
  assert.equal(r.semantic_status,'REVIEW');
 }
 const anchored=ev.records.filter(r=>r.pf.status==='ANCHORED_EXAMPLE_FOR_REVIEW').map(r=>r.id);
 const themeOnly=ev.records.filter(r=>r.pc.guide_anchor.kind==='TEMARIO').map(r=>r.id);
 assert.equal(anchored.length,10);assert.equal(themeOnly.length,280);
 assert.ok(anchored.every(id=>id.startsWith('adm-r207-porcentajes-basico-0-')));
 assert.deepEqual(ev.summary,{families:29,ids:290,pc_candidate_support_ids:290,pc_example_anchor_ids:10,pc_theme_only_anchor_ids:280,pf_anchored_example_ids:10,pf_unverified_ids:280,new_pass:0});
 assert.deepEqual([...ev.parsed.pf_anchored_ids].sort(),[...anchored].sort());
 assert.deepEqual([...ev.parsed.pc_theme_only_ids].sort(),[...themeOnly].sort());
 assert.equal(ev.limits.length,5);
}

test('ADM rango PC/PF: 29 familias y 290 ID con soporte de Repaso y anclas de forma declaradas, sin PASS',()=>{
 check(evidence,byId);
 console.log('ADM_ARITHMETIC_RANK_PC_PF '+JSON.stringify({...evidence.summary,new_pass:0}));
});

test('ADM rango PC/PF: rechaza deriva de hash, plan, estado PC/PF, pin o ancla',()=>{
 const neg=(mut,pattern)=>{const copy=structuredClone(evidence);mut(copy);assert.throws(()=>check(copy,byId),pattern);};
 neg(e=>{e.records[0].content_hash='0'.repeat(64)},/hash drift/);
 neg(e=>{e.records[1].objective='PC-99'},/record plan/);
 neg(e=>{e.records[2].pc={...e.records[2].pc,status:'PASS'}},/record pc/);
 neg(e=>{const i=e.records.findIndex(r=>r.pf.status==='ANCHORED_EXAMPLE_FOR_REVIEW');e.records[i].pf={...e.records[i].pf,status:'UNVERIFIED_NO_INSPECTED_EXAMPLE'}},/record pf/);
 neg(e=>{e.families[0].pc.guide_anchor={...e.families[0].pc.guide_anchor,kind:'EXAMPLE'}},/TEMARIO/);
 neg(e=>{e.families[0].pc.status='PASS'},/pc\.status|CANDIDATE_SUPPORT/);
 neg(e=>{e.families.find(f=>f.family_id==='r207-parte').pf.status='UNVERIFIED_NO_INSPECTED_EXAMPLE'},/ANCHORED_EXAMPLE/);
 neg(e=>{e.anchors.digest='0'.repeat(64)},/anchors drift/);
 neg(e=>{e.observed_script_sha256='0'.repeat(64)},/script digest/);
 neg(e=>{e.play.checkout='0'.repeat(40)},/strictEqual|Expected/);
 neg(e=>{e.play.files[0].blob='0'.repeat(40)},/strictEqual|Expected/);
 neg(e=>{e.shape_contrast.table_reading_counterexample.anchor='p. 6'},/Expected/);
 neg(e=>{e.parsed.pf_anchored_ids=e.parsed.pf_anchored_ids.slice(1)},/Expected/);
 neg(e=>{e.families[1].pc.basis='x'},/pc basis/);
});
