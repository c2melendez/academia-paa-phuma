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
// Keep the original provider byte-identical for historical E/G/H/PC-PF.
// Apply only the observed distractor deltas, never the keyed response.
export function studyProjection(project){
 const {bounds}=evidence('R208-FV1-fractions-visible-form-successors').recovery;
 assert.deepEqual(Object.keys(bounds.patches).sort(),bounds.records.map(x=>x.id).sort());
 const overlay=family=>projectFractionRankReview(family).map(q=>{
  const changes=bounds.patches[q.id];
  if(!changes)return q;
  const next=structuredClone(q);
  for(const [i,value,reason] of changes){
   assert.ok(Number.isInteger(i)&&i>=0&&i<4&&i!==q.correct&&reason);
   next.options[i]=value;
   next.optionExplanations[i]=reason+' '+q.explanation;
  }
  return next;
 });
 project??=overlay;
 return [...new Set(base.map(q=>q.familyId))].flatMap(f=>f===comparison?
  base.filter(q=>q.familyId===f):project(f));
}
// Compare the operation actually displayed, independently of the keyed index.
// PHUMA Pre-U 2026, printed pp. 56–57 and 60. Same response form at lower
// load: no claim that the guide assigns a difficulty to these exercises.
export function reviewShortForm(q,pc){
 // Compare form and demand separately. A bound that singles out the key
 // blocks C even if the exact oracle and all UI paths succeed.
 const part=/^Una caja contiene (\d+) fichas y (\d+) son azules\. ¿Qué fracción del total es azul\?$/.exec(q.prompt);
 const reduce=/^Reduce (\d+)\/(\d+) a su mínima expresión\.$/.exec(q.prompt);
 const leftOver=/^Hay (\d+) litros de agua\. Se consume 1\/3 del total y después 1\/4 de lo que queda\. ¿Cuántos litros quedan al final\?$/.exec(q.prompt);
 const initial=/^De un fondo se usa 1\/4 del total y después 1\/3 del saldo\. Quedan L (\d+)\. ¿Cuántos lempiras había inicialmente\?$/.exec(q.prompt);
 if(part||reduce||leftOver||initial){
  const basic=!!(part||reduce);
  const family=part?'parte-entero':reduce?'simplificacion':leftOver?'fraccion-restante':'recuperacion-total';
  assert.equal(q.familyId,'r208-'+family);
  assert.equal(q.level,basic?'basico':'avanzado');
  assert.equal(pc.objective,basic?'FR-01':'FR-05');
  const args=(part||reduce||leftOver||initial).slice(1).map(Number);
  assert.ok(args.every(v=>Number.isSafeInteger(v)&&v>0));
  const [n,m]=args;
  const gcd=(a,b)=>b?gcd(b,a%b):a;
  const pairs=q.options.map(s=>{
   assert.match(s,basic?/^[1-9]\d*(?:\/[1-9]\d*)?$/:/^[1-9]\d*$/);
   const [a,b=1]=s.split('/').map(Number);
   assert.ok(Number.isSafeInteger(a)&&Number.isSafeInteger(b));
   return [a,b];
  });
  assert.equal(pairs.length,4);
  const witness=checkFraction(q);
  const [a,b]=pairs[q.correct];
  assert.equal(q.options[q.correct],String(witness.key));
  let comparison,plausible;
  if(basic){
   const [top,bottom]=part?[m,n]:[n,m];
   assert.ok(top<bottom);
   const factor=gcd(top,bottom);
   if(reduce)assert.equal(factor,6);
   assert.deepEqual([a,b],[top/factor,bottom/factor]);
   plausible=pairs.filter(([x,y])=>x<y&&Math.sign(2*x-y)===Math.sign(2*top-bottom)&&(!reduce||gcd(x,y)===1));
   comparison=part?
    'Guía PRE-U 2026 p. 56, pregunta 36. La parte y la base están dadas en fichas. Se pide expresar '+m+' de '+n+' como razón, en vez de calcular una cantidad con una tasa.':
    'Guía PRE-U 2026 p. 57, pregunta 39. Se conserva la expresión fraccionaria autónoma y la selección numérica. Solo se exige reducir '+n+'/'+m+' por el divisor común '+factor+', sin combinar operaciones.';
  }else{
   if(leftOver)assert.equal(2*a,n);
   else assert.equal(a,2*n);
   plausible=pairs.filter(([x])=>leftOver?3*x<2*n:3*x>4*n);
   comparison='Guía PRE-U 2026 p. 56, pregunta 36 y p. 57, pregunta 39. Se combinan dos tasas sobre bases distintas con cuatro respuestas numéricas en la unidad pedida. '+
    (leftOver?'De '+n+' litros quedan dos tercios y luego tres cuartos del saldo. El resultado debe ser menor que el primer saldo.':
     'Desde L '+n+' se deshacen en orden inverso las dos reducciones. El fondo supera cuatro tercios del saldo final.');
  }
  return {comparison,rangeClue:plausible.length<2};
 }
 const simple=/^Calcula (\d+)\/(\d+) ([+−×÷]) (\d+)\/(\d+)\.$/.exec(q.prompt);
 const stock=/^Una bodega contiene (\d+) sacos\. Se despachan 3\/4 del total\. ¿Cuántos sacos se despachan\?$/.exec(q.prompt);
 const equivalent=/^Completa (\d+)\/(\d+) = \?\/(\d+)\. ¿Qué numerador falta\?$/.exec(q.prompt);
 if(equivalent){
  assert.equal(q.familyId,'r208-equivalencia');
  assert.equal(pc.objective,'FR-01');
  assert.equal(q.level,'basico');
  const [part,whole,target]=equivalent.slice(1).map(Number);
  assert.ok([part,whole,target].every(Number.isSafeInteger));
  assert.ok(part>0&&part<whole&&target>whole&&target%whole===0);
  assert.equal(q.options.length,4);
  assert.ok(q.options.every(s=>/^[1-9]\d*$/.test(s)&&Number.isSafeInteger(Number(s))));
  assert.equal(new Set(q.options).size,4);
  const witness=checkFraction(q);
  const scale=target/whole;
  assert.equal(String(witness.key),String(part*scale));
  // Only the demand is shared with 26. The notation and response format
  // are anchored separately. Never infer adequacy from the objective alone.
  const comparison='Guía PRE-U UNAH 2026 p. 54, pregunta 26 y p. 57, pregunta 39. '+
   'Como en 26, se conoce una razón y un término correspondiente. Se busca el otro por escala directa. '+
   'Aquí la igualdad sustituye al contexto verbal. Como en 39 se lee una expresión autónoma con fracciones y se elige un valor entre cuatro, sin exigir operación combinada. '+
   'De '+whole+' a '+target+' el factor es '+scale+'. Se aplica a '+part+' para hallar el numerador. Nivel básico.';
  return {comparison,rangeClue:q.options.filter(s=>Number(s)>part&&Number(s)<target).length<2};
 }
 if(!simple&&!stock)return null;
 const values=q.options.map(x=>{
  assert.match(x,/^\d+(?:\/[1-9]\d*)?$/);
  const [a,b=1]=x.split('/').map(Number);
  return a/b;
 });
 assert.equal(new Set(values).size,4);
 let comparison,objective,family,plausible;
 if(stock){
  const total=Number(stock[1]);
  assert.ok(q.options.every(v=>/^\d+$/.test(v)));
  objective='FR-03';family='fraccion-de-cantidad';
  comparison='Guía UNAH 2026 p. 56, pregunta 36. Base explícita y tasa directa. Se pide la parte, no el saldo. La tasa se expresa como fracción y las cuatro cantidades en sacos toman la unidad del enunciado. Total: '+total+'.';
  plausible=values.filter(v=>v>0&&v<total);
 }else{
  const [,a,b,op,c,d]=simple;
  const left=Number(a)/Number(b),right=Number(c)/Number(d);
  assert.ok(left>0&&left<1&&right>0&&right<1);
  objective=op==='×'?'FR-06':'FR-04';
  const operation={
   '+':b===d?'Sumar partes iguales sin cambiar la unidad':'Igualar unidades y sumar numeradores ajustados',
   '−':'Igualar unidades y restar los numeradores en orden',
   '×':'Multiplicar los dos numeradores y los dos denominadores',
   '÷':'Invertir el divisor y multiplicar'
  }[op];
  family={'+':b===d?'suma-homogenea':'suma-heterogenea','−':'resta-heterogenea','×':'producto','÷':'cociente'}[op];
  comparison='Guía UNAH 2026 p. 57, pregunta 39'+(['×','÷'].includes(op)?' y p. 60, pregunta 50':'')+
    '. Expresión numérica autónoma, petición de valor único y cuatro resultados numéricos. Se aísla una operación de la combinación, sin radical ni datos de contexto. '+operation+' en '+q.prompt.slice(8);
  plausible=values.filter(v=>op==='+'?v>Math.max(left,right):op==='−'?v<left:
    op==='×'?v<Math.min(left,right):v>left);
 }
 assert.equal(q.familyId,'r208-'+family);
 assert.equal(pc.objective,objective);
 assert.equal(q.level,family==='suma-homogenea'?'basico':'intermedio');
 return {comparison,rangeClue:plausible.length<2};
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
 const before=new Map(studyProjection(projectFractionRankReview).map(q=>[q.id,q]));
 const repairs=new Map(r.bounds.records.map(d=>[d.id,d]));
 assert.equal(repairs.size,26);
 assert.deepEqual([...repairs.keys()].sort(),bank.filter(q=>digest(q)!==digest(before.get(q.id))).map(q=>q.id).sort(),'unreviewed successor');
 const browser=numeric.map(q=>before.get(q.id)).map(q=>({id:q.id,content_hash:digest(q),paths})).sort((a,b)=>a.id.localeCompare(b.id));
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
  const prior=before.get(q.id),repair=repairs.get(q.id);
  if(repair){
   assert.equal(repair.prior,digest(prior));
   assert.equal(repair.content_hash,hash);
   assert.deepEqual(repair.paths,paths);
   assert.deepEqual({...q,options:prior.options,optionExplanations:prior.optionExplanations},prior);
   assert.equal(checkFraction(prior).key,checkFraction(q).key);
  }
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
    assert.equal(row.content_hash,digest(prior),k+' identity');
    assert.equal(row.family_id,q.familyId);
    observed[k]=row;
   }
   const pc=observed['PC-PF'];
   assert.equal([pc.objective,pc.guided,pc.transfer].join('/'),link);
   assert.deepEqual(observed.H.paths,paths);
   assert.deepEqual(inspectRankDistractors(prior),observed.C);
   assert.deepEqual(inspectRankClarity(prior),observed.D);
   if(repair){
    observed.C=inspectRankDistractors(q);
    observed.D=inspectRankClarity(q);
    assert.equal(observed.C.form_signal,false);
    assert.equal(actual.wrong.includes('Sumaste el numerador al total.'),false);
    assert.equal(observed.G.key,witness.key);
    assert.equal(observed.G.answer_index,q.correct);
   }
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
  const short=cmp?null:reviewShortForm(q,observed['PC-PF']);
  if(short){
   if(repair)assert.equal(short.rangeClue,false);
   if(short.rangeClue)criteria.C={status:'ASSESSED_INSUFFICIENT',score:2,
    reason:'Solo una alternativa cumple las restricciones inmediatas de magnitud y forma. Revisar distractores.',evidence:[ref]};
   if(q.familyId==='r208-fraccion-de-cantidad'&&actual.wrong.includes('Sumaste el numerador al total.'))
    criteria.E={status:'ASSESSED_INSUFFICIENT',score:2,reason:'Se añadió la cuarta parte del total, no el numerador 3.',evidence:[ref]};
   if(ui)criteria.H=adequate(short.comparison+' Teclado, foco y explicación posterior en 390 y 1365 px.',ref,r.rank.records_digest,form.source_sha256);
  }
  const comparisonRecord=comparisons.get(q.id);
  if(ui&&comparisonRecord){
   const d=comparisonRecord;
   assert.equal(d.content_hash,digest(prior));
   assert.equal(d.family,q.familyId);
   assert.equal(d.numeric_options,4);
   assert.equal(q.options.length,4);
   assert.ok(d.unique&&d.comparison&&q.level==='avanzado'&&q.options.every(x=>/^\d+(?:\/\d+)?$/.test(x)));
   assert.ok(d.visible_terms>=3&&d.visible_terms===q.prompt.match(/\d+\/\d+/g)?.length);
   assert.match(q.prompt,/^Calcula \(.+\) [×÷−] /);
   criteria.H=adequate(d.comparison+' '+form.reason+' Cuatro respuestas por teclado en 390 y 1365 px, con foco y explicación posterior.',ref,r.rank.records_digest,form.source_sha256);
  }
  if(repair){
   const receipt='R208/bounds/'+digest(repair);
   for(const k of ['C','D','E','G','H'])if(criteria[k].score>=3)
    criteria[k]={...criteria[k],evidence:[...criteria[k].evidence,receipt]};
   if(criteria.G.score>=3)criteria.G.reason+=' Se mantienen enunciado, objetivo y resultado, con nuevas opciones contrastadas por causa.';
  }
  const routed=routeCurrentDossier(entries.get(q.id),{...record,criteria});
  return {...routed,...(short?.rangeClue?{range_clue:true}:{}),review_nodes:link,prior_hash:digest(old),browser_paths_observed:ui?paths.length:null,
   form_signal:cmp?null:observed.C.form_signal};
 });
 return {dossiers,queue:simBatches(index,dossiers,bank),new_pass:0};
}
