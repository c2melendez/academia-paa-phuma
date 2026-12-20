// R208 M2. Assemble the existing private successors without changing either bank.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fractionsR208Candidates as base} from '../../data/fractionsR208Candidates.js';
import {projectFractionRankReview} from '../../scripts/audit-adm-arithmetic-study-browser.mjs';
import {checkFraction,inspectFractionRankCausal} from './fractions-r208-oracle.mjs';
import {inspectFractionCausal} from './fractions-r215-causal.mjs';
import {inspectRankClarity,inspectRankDistractors} from './adm-arithmetic-rank-cd.mjs';
import {auditIdentities} from '../../src/certification/identity.js';
import {buildIndex,digest} from './incremental-index.mjs';
import {projectDossiers,routeCurrentDossier} from './adjudication-current.mjs';
import {inspectRankDifficulty} from './adm-arithmetic-rank-difficulty.mjs';
import {simBatches} from './production-batches.mjs';

const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const evidence=name=>JSON.parse(read('qa/certification/evidence/ADM-'+name+'.json'));
const comparison='r208-comparacion';
export function studyProjection(){
 return [...new Set(base.map(q=>q.familyId))].flatMap(f=>f===comparison?
  base.filter(q=>q.familyId===f):projectFractionRankReview(f));
}
const adequate=(reason,...evidence)=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence});
export function recoverFractions(bank=studyProjection(),reader=read){
 const {recovery:r}=evidence('R208-FV1-fractions-visible-form-successors');
 const anchors=evidence('arithmetic-review-anchors');
 assert.equal(r.plan,anchors.plans.Fracciones.sha256);
 assert.equal(r.plan,'24593fec38aadb6559a91f269555de6211f32fb701d32c456461067ba6b79400');
 assert.equal(anchors.source_sha256,'cd248afe2a90605b1037f3b2fa6d32f070a6a457a6c4830d24b6c6784eaeabf0');
 assert.equal(anchors.repaso_sha256,'8027c60b7217a3d00a16baa2c918d619ca613b6d1d6df3437110ae94460d07cb');
 assert.deepEqual(r.groups.map(g=>[g.objective,g.guided,g.transfer,g.families]),anchors.plans.Fracciones.groups.map(g=>[g.objective,g.guided,g.transfer,g.families]));
 const projection=studyProjection();
 const expected=new Map(projection.map(q=>[q.id,digest(q)]));
 assert.equal(expected.size,150);
 assert.equal(bank.length,150);
 assert.equal(new Set(bank.map(q=>q.id)).size,150);
 const byCriterion={};
 for(const name of ['C','D','E','G','H','PC-PF']){
  const rows=evidence('arithmetic-rank-'+name+'-observed').records.filter(x=>x.subtopic==='Fracciones');
  const map=new Map(rows.map(x=>[x.id,x]));
  assert.equal(rows.length,140);assert.equal(map.size,140);
  byCriterion[name]=map;
 }
 const paths=['1365/0','1365/1','1365/2','1365/3','390/0','390/1','390/2','390/3'];
 assert.deepEqual(r.paths,paths);
 const ui=Object.entries(r.sources).every(([p,h])=>digest(reader(p))===h);
 const form=r.form_review;
 assert.equal(form.source_sha256,anchors.source_sha256);
 assert.deepEqual([form.source,form.page_printed,form.page_pdf,form.question],[r.play,57,58,39]);
 const comparisons=new Map(form.decisions.map(d=>[d.id,d]));
 assert.equal(comparisons.size,form.decisions.length);
 const numeric=bank.filter(q=>q.familyId!==comparison);
 const difficulty=new Map(inspectRankDifficulty(numeric).records.map(x=>[x.id,x]));
 const priorF=new Map(evidence('arithmetic-rank-F-observed').records.map(x=>[x.id,x]));
 const browser=numeric.map(q=>({id:q.id,content_hash:digest(q),paths})).sort((a,b)=>a.id.localeCompare(b.id));
 assert.equal(digest(browser),r.rank.records_digest,'browser lineage');
 const deps=digest({plan:r.plan,source:anchors.source_sha256,oracle:digest(read('qa/certification/fractions-r208-oracle.mjs')),rank:r.rank.records_digest});
 const index=buildIndex(bank,auditIdentities(bank),[],deps);
 const dossiers=projectDossiers(index,bank,[],deps,{includeR128GH:false});
 const original=new Map(base.map(q=>[q.id,q]));
 const byId=new Map(bank.map(q=>[q.id,q]));
 const entries=new Map(index.entries.map(e=>[e.id,e]));
 dossiers.records=dossiers.records.map(record=>{
  const q=byId.get(record.id),old=original.get(record.id),hash=digest(q);
  assert.equal(hash,expected.get(q.id),'unreviewed successor');
  assert.ok(q.candidateOnly&&q.reviewStatus==='REVIEW'&&q.anchorPrintedPage===6);
  assert.equal(old.prompt,q.prompt);
  assert.equal(old.explanation,q.explanation);
  const group=r.groups.find(g=>g.families.includes(q.familyId));
  const members=base.filter(x=>x.familyId===q.familyId);
  assert.equal(digest(members.map(x=>[x.id,digest(x)])),group.review_hashes[q.familyId]);
  const cmp=q.familyId===comparison;
  const witness=checkFraction(q);
  const procedure=inspectFractionCausal(old);
  const actual=cmp?procedure:inspectFractionRankCausal(q);
  assert.equal(witness.key,actual.key);assert.equal(actual.wrong.length,3);
  const criteria={...record.criteria};
  const ref='R208/'+q.id+'@'+hash;
  const link=[group.objective,group.guided,group.transfer].join('/');
  const observed={};
  if(!cmp){
   for(const [k,map] of Object.entries(byCriterion)){
    const row=map.get(q.id);
    assert.equal(row.content_hash,hash,k+' identity');
    assert.equal(row.family_id,q.familyId);
    observed[k]=row;
   }
   const pc=observed['PC-PF'];
   assert.equal([pc.objective,pc.guided,pc.transfer].join('/'),link);
   assert.deepEqual(observed.H.paths,paths);
   assert.deepEqual(inspectRankDistractors(q),observed.C);
   assert.deepEqual(inspectRankClarity(q),observed.D);
   if(!observed.C.form_signal&&observed.C.C.status==='ASSESSED_SUFFICIENT')
    criteria.C=adequate(observed.C.wrong_causes.join(' / '),ref,'ADM-arithmetic-rank-C-observed');
   if(observed.D.D.status==='ASSESSED_SUFFICIENT')
    criteria.D=adequate(q.prompt+' — petición expresa, regla única y cuatro opciones distintas.',ref,'ADM-arithmetic-rank-D-observed');
   assert.deepEqual(difficulty.get(q.id),priorF.get(q.id));
   const facts=difficulty.get(q.id).qualitative_difficulty;
   if(facts.inferences.length&&facts.conditions.length&&facts.representations.length&&
     ((q.level==='basico'&&facts.reasoning_steps===2)||
      (q.level==='intermedio'&&facts.reasoning_steps>=2)||
      (q.level==='avanzado'&&facts.reasoning_steps>=3))){
    const load={basico:'aplicación directa',intermedio:'coordinación de términos, unidades o bases',avanzado:'composición de operaciones o cambios de base'};
    criteria.F=adequate(q.level+' — '+load[q.level]+': '+facts.inferences.join(', ')+'. Condiciones: '+facts.conditions.join(', '),ref,'ADM-arithmetic-rank-F-observed');
   }
   if(observed.G.G.status==='ASSESSED_SUFFICIENT'&&observed.G.G.score===3&&observed.G.G.prohibited_duplicate===false&&observed.G.G.reason&&
      observed.G.objective===group.objective&&observed.G.prior_hash===digest(old))
    criteria.G=adequate(observed.G.G.reason,ref,'ADM-arithmetic-rank-G-observed');
   assert.equal(observed.E.E.correct_rule,true);
   assert.equal(observed.E.E.wrong_causes,3);
  }
  if(cmp){
   assert.match(q.prompt,/^Dos fracciones del mismo entero: 2\/(\d+) y 3\/\1\. ¿Qué afirmación es correcta\?$/);
   criteria.D=adequate('Entero común explícito y dos fracciones literales. Se pide una sola relación verdadera.',ref,witness.subcheck);
   criteria.F=adequate('Aplicación directa: mismo entero y denominador, comparar dos numeradores.',ref,link);
  }
  const operation=cmp?'Comparar numeradores con el mismo entero y denominador.':observed['PC-PF'].operation;
  criteria.A=adequate(operation+' '+link+' — Guía Pre-U UNAH 2026 p. 6, operaciones con reales. La subdivisión es didáctica.',ref,r.plan,anchors.source_sha256);
  criteria.B={...adequate('Solución exacta desde «'+q.prompt+'». Coincide una sola opción, sin equivalentes.',ref,witness.subcheck),oracle_status:'VERIFIED'};
  criteria.E=adequate('Procedimiento del estímulo y tres rutas de error contrastadas con las explicaciones visibles de '+q.familyId+'.',ref,actual.subcheck);
  const comparisonRecord=comparisons.get(q.id);
  if(ui&&comparisonRecord){
   const d=comparisonRecord;
   assert.equal(d.content_hash,hash);
   assert.equal(d.family,q.familyId);
   assert.equal(d.numeric_options,4);
   assert.equal(q.options.length,4);
   assert.ok(d.unique&&d.comparison&&q.level==='avanzado'&&q.options.every(x=>/^\d+(?:\/\d+)?$/.test(x)));
   assert.ok(d.visible_terms>=3&&d.visible_terms===q.prompt.match(/\d+\/\d+/g)?.length);
   assert.match(q.prompt,/^Calcula \(.+\) [×÷−] /);
   criteria.H=adequate(d.comparison+' '+form.reason+' Cuatro respuestas por teclado en 390 y 1365 px, con foco y explicación posterior.',ref,r.rank.records_digest,form.source_sha256);
  }
  const routed=routeCurrentDossier(entries.get(q.id),{...record,criteria});
  return {...routed,review_nodes:link,prior_hash:digest(old),browser_paths_observed:ui?paths.length:null,
   form_signal:cmp?null:observed.C.form_signal};
 });
 return {dossiers,queue:simBatches(index,dossiers,bank),new_pass:0};
}
