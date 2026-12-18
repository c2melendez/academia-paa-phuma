import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {percentagesR207Candidates as cohort} from '../data/percentagesR207Candidates.js';
import {digest} from '../qa/certification/incremental-index.mjs';
import {stimulusKey} from '../src/certification/identity.js';
import {measureFiveSessions,assembleFreshStudy} from '../src/certification/freshExam.js';
import {checkPercentage} from '../qa/certification/percentages-r207-oracle.mjs';

const evidence=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-r207-parte-G-observed.json',import.meta.url)));
const rows=cohort.filter(q=>q.familyId==='r207-parte');
const template=/^En un vivero hay (\d+) plantas\. El (\d+)% son aromáticas\. ¿Cuántas son aromáticas\?$/;

function verifyRecord(q,r){
 assert.equal(r.id,q.id);
 assert.equal(r.content_hash,digest(q));
 assert.equal(r.prompt,q.prompt);
 assert.equal(r.level,q.level);
 assert.equal(r.family,q.familyId);
 assert.equal(r.variation_class,q.variationClass);
 assert.deepEqual(r.options,q.options);
 assert.equal(r.answer_index,q.correct);
 const m=template.exec(q.prompt);assert.ok(m);
 const [base,rate]=m.slice(1).map(Number);
 assert.equal(r.base,base);assert.equal(r.rate,rate);
 assert.equal(r.key,Number(q.options[q.correct]));
 assert.equal(BigInt(base)*BigInt(rate),BigInt(r.key)*100n);
 assert.equal(checkPercentage(q).key,r.key);
 assert.equal(r.G.criterion,'G');assert.equal(r.G.score,3);
 assert.equal(r.G.prohibited_duplicate,false);
 assert.equal(r.semantic_status,'REVIEW');
}

test('R207 r207-parte: revisión G por identidad con pantalla local de duplicado y distribución',async()=>{
 assert.equal(evidence.authority,'OBSERVED_INDIVIDUAL_R207_PARTE_G_NO_PASS');
 assert.equal(evidence.new_pass,0);
 assert.equal(evidence.semantic_status,'REVIEW');
 assert.equal(evidence.records.length,10);
 assert.equal(rows.length,10);
 assert.deepEqual(evidence.records.map(r=>r.id),rows.map(q=>q.id));
 for(const [i,q] of rows.entries())verifyRecord(q,evidence.records[i]);
 assert.equal(rows.filter(q=>q.variationClass==='ORIGINAL_DESIGN_CANDIDATE').length,1);
 assert.equal(rows.filter(q=>q.variationClass==='CONSOLIDACION_PARAMETRICA').length,9);
 assert.equal(new Set(rows.map(stimulusKey)).size,10);

 const pool=cohort.filter(q=>q.level==='basico');assert.equal(pool.length,50);
 const scope={area:'matematicas',topic:'Aritmética',subtopic:'Porcentajes',level:'basico'};
 let seed=213;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const result=measureFiveSessions(pool,(b,h)=>assembleFreshStudy(b,scope,h,rng));
 assert.equal(result.complete,true);assert.equal(result.distinct,50);
 const ids=new Set(rows.map(q=>q.id));
 assert.deepEqual(result.forms.map(f=>f.filter(id=>ids.has(id)).length),[2,2,2,2,2]);
 assert.equal(new Set(result.forms.flat().filter(id=>ids.has(id))).size,10);
 assert.deepEqual(evidence.distribution,{level:'basico',family:'r207-parte',items:10,families_in_level:5,items_per_family:10,sessions:5,items_per_session:10,family_items_per_session:2,all_items_once:true});

 const target=new Set(rows.map(stimulusKey));let files=0,scanned=0;const self=[],external=[];
 const dataDir=fileURLToPath(new URL('../data/',import.meta.url));
 for(const file of readdirSync(dataDir).filter(f=>f.endsWith('.js'))){
  const mod=await import(pathToFileURL(resolve(dataDir,file)).href);files++;
  for(const value of Object.values(mod))if(Array.isArray(value))for(const item of value){
   if(!item||typeof item!=='object'||typeof item.prompt!=='string')continue;scanned++;
   if(target.has(stimulusKey(item)))(file==='percentagesR207Candidates.js'?self:external).push(item.id);
  }
 }
 assert.equal(files,36);assert.equal(scanned,2962);
 assert.equal(external.length,0);assert.equal(self.length,10);
 assert.equal(evidence.duplicate_screen.files,36);
 assert.equal(evidence.duplicate_screen.rows,2962);
 assert.deepEqual(evidence.duplicate_screen.self_matches,self);
 assert.deepEqual(evidence.duplicate_screen.external_matches,[]);

 assert.throws(()=>verifyRecord(rows[0],{...evidence.records[0],content_hash:'0'.repeat(64)}));
 assert.throws(()=>verifyRecord(rows[0],{...evidence.records[0],key:evidence.records[0].key+1}));
 assert.throws(()=>verifyRecord(rows[0],{...evidence.records[0],G:{...evidence.records[0].G,score:2}}));
 assert.throws(()=>verifyRecord(rows[0],{...evidence.records[0],G:{...evidence.records[0].G,prohibited_duplicate:true}}));
});

test('R207 parte: aislar rango, reconstruir cada error y preservar los diez antecedentes',async()=>{
 const {projectParteReview}=await import('../scripts/audit-adm-arithmetic-study-browser.mjs');
 const successors=projectParteReview();
 const histogram=items=>{
  const bins=[0,0,0,0];
  for(const q of items){
   const {key}=checkPercentage(q);
   bins[q.options.filter(x=>Number(x)<key).length]++;
  }
  return bins;
 };
 assert.deepEqual(histogram(rows),[0,0,10,0]);
 assert.deepEqual(histogram(successors),[2,3,2,3]);
 for(const [i,q] of successors.entries()){
  const old=rows[i],match=template.exec(q.prompt);assert.ok(match);
  verifyRecord(old,evidence.records[i]);
  assert.equal(stimulusKey(q),stimulusKey(old));assert.equal(q.id,old.id);
  assert.equal(q.reviewStatus,'REVIEW');assert.equal(q.candidateOnly,true);
  const [base,rate]=match.slice(1).map(Number),one=base/100,part=one*rate;
  assert.equal(Number(q.options[q.correct]),part);
  assert.equal(q.explanation,old.explanation);
  const mistakes=new Map([
   ['Calculaste las plantas que no son aromáticas.',one*(100-rate)],
   ['Aplicaste dos veces la tasa indicada y duplicaste la cantidad.',part+part],
   ['Usaste una tasa cinco puntos porcentuales mayor.',part+5*one],
   ['Confundiste la tasa por cada cien con el número de plantas.',rate],
   ['Calculaste únicamente el 1 % de las plantas.',one],
   ['Dividiste el total entre diez y obtuviste el 10 %.',base/10]
  ]);
  for(const [j,v] of q.options.entries()){
   const feedback=q.optionExplanations[j];
   if(j===q.correct){assert.equal(feedback,q.explanation);continue}
   assert.ok(feedback.endsWith(' '+q.explanation));
   assert.equal(mistakes.get(feedback.slice(0,-q.explanation.length-1)),Number(v),q.id);
  }
  assert.throws(()=>checkPercentage({...q,correct:(q.correct+1)%4}));
  const bad=structuredClone(evidence.rank_review);
  bad.records[i].options[(q.correct+1)%4]=q.options[q.correct];
  assert.throws(()=>projectParteReview(rows,bad));
  const stale=structuredClone(rows);stale[i].explanation+='!';
  assert.throws(()=>projectParteReview(stale));
  console.log('ADM_R207_RANGE '+JSON.stringify({id:q.id,prior:digest(old),successor:digest(q),status:q.reviewStatus,new_pass:0}));
 }
});

test('R207/R208: contraste de rango por familia desde datos visibles, sin adjudicación',async()=>{
 const {fractionsR208Candidates}=await import('../data/fractionsR208Candidates.js');
 const {checkFraction}=await import('../qa/certification/fractions-r208-oracle.mjs');
 const {projectParteReview}=await import('../scripts/audit-adm-arithmetic-study-browser.mjs');
 function ratio(s){
  const match=/^(-?\d+)(?:\.(\d+)|\/(\d+))?$/.exec(s);
  assert.ok(match);
  const [,whole,decimal='',denominator]=match;
  const d=denominator?BigInt(denominator):10n**BigInt(decimal.length);
  assert.ok(d>0n);
  return [BigInt(whole+decimal),d];
 }
 const observe=(items,oracle)=>{
  const cells=new Map();
  for(const q of items){
   const {option_index}=oracle(q);
   const values=q.options.map(ratio),[n,d]=values[option_index];
   const rank=values.filter(([a,b])=>a*d<n*b).length;
   const group=cells.get(q.familyId)??[0,0,0,0];
   group[rank]++;cells.set(q.familyId,group);
  }
  return [...cells].map(([familyId,bins])=>({familyId,count:bins.reduce((s,x)=>s+x,0),maximum:Math.max(...bins)}));
 };
 // R208-FV1: r208-comparacion usa afirmaciones, no valores; el rango numérico no aplica.
 const numeric=fractionsR208Candidates.filter(q=>q.familyId!=='r208-comparacion');
 assert.ok(fractionsR208Candidates.filter(q=>q.familyId==='r208-comparacion').every(q=>q.options.every(t=>!/^-?\d+(?:\/\d+)?$/.test(t))));
 const before=[...observe(cohort,checkPercentage),...observe(numeric,checkFraction)];
 assert.equal(before.length,29);assert.ok(before.every(row=>row.count===10));
 const review=projectParteReview();
 const [after]=observe(review,checkPercentage);
 assert.equal(after.maximum,3);
 const bad=structuredClone(review[0]);bad.correct=(bad.correct+1)%4;
 assert.throws(()=>observe([bad],checkPercentage));
 assert.throws(()=>ratio('1/0'));
 console.log('ADM_ARITHMETIC_RANK '+JSON.stringify({before,after,authority:'SIGNAL_ONLY_NO_PASS',new_pass:0}));
});

test('R207 descuento privado: base, tasa, decisión y explicación de cada opción',async()=>{
 const {projectDiscountReview}=await import('../scripts/audit-adm-arithmetic-study-browser.mjs');
 const before=cohort.filter(q=>q.familyId==='r207-descuento');
 const tanks=cohort.filter(q=>q.familyId==='r207-complemento');
 const tuple=q=>[...q.prompt.match(/\d+/g),checkPercentage(q).key].join('|');
 const prior=new Set(tanks.map(tuple));
 assert.ok(before.every(q=>prior.has(tuple(q))));
 const next=projectDiscountReview();
 assert.equal(next.length,10);
 assert.equal(new Set(next.map(stimulusKey)).size,10);
 const pool=cohort.filter(q=>q.level==='basico'&&q.familyId!=='r207-descuento').concat(next);
 assert.equal(new Set(pool.map(tuple)).size,50);
 // Play c52e7291: clasificar-intermedio-5 and first step of construir-avanzado-19.
 const sharedDecisions=new Set(['540|20|432','480|30|336']);
 const rank=[0,0,0,0];
 for(const [i,q] of next.entries()){
  const old=before[i];
  assert.equal(q.id,old.id);assert.equal(q.reviewStatus,'REVIEW');assert.equal(q.candidateOnly,true);
  assert.equal(q.correct,old.correct);
  assert.ok(!prior.has(tuple(q)));
  assert.ok(!sharedDecisions.has(tuple(q)));
  const [a,p]=q.prompt.match(/\d+/g).map(Number);
  const {key}=checkPercentage(q);
  assert.equal(100*key,a*(100-p));
  rank[q.options.filter(v=>Number(v)<key).length]++;
  const expected='Resta el descuento al precio original; paga '+(100-p)+'% de '+a+'. Resultado: '+key+'.';
  assert.equal(q.explanation,expected);assert.equal(q.wrongExplanation,expected);
  const wrong=new Map([
   ['Diste el ahorro en vez del precio final.',a*p],
   ['Restaste dos veces el mismo ahorro.',a*(100-2*p)],
   ['Aumentaste la rebaja en cinco puntos porcentuales.',a*(95-p)],
   ['Sumaste el ahorro al precio inicial en lugar de restarlo.',a*(100+p)],
   ['Conservaste el precio sin aplicar la rebaja.',100*a],
   ['Restaste solo la mitad del ahorro.',a*(100-p/2)]
  ]);
  for(const [j,v] of q.options.entries()){
   const message=q.optionExplanations[j];
   if(j===q.correct){assert.equal(message,expected);continue}
   assert.ok(message.endsWith(' '+expected));
   assert.equal(wrong.get(message.slice(0,-expected.length-1)),100*Number(v));
  }
  assert.throws(()=>checkPercentage({...q,correct:(q.correct+1)%4}));
  const options=q.options.slice();options[(q.correct+1)%4]=options[q.correct];
  assert.throws(()=>checkPercentage({...q,options}));
  const stale=structuredClone(before);stale[i].prompt+='!';
  assert.throws(()=>projectDiscountReview(stale));
  console.log('ADM_R207_DESCUENTO '+JSON.stringify({id:q.id,prior:digest(old),successor:digest(q),new_pass:0}));
 }
 assert.deepEqual(rank,[2,3,3,2]);
 let seed=213;
 const forms=measureFiveSessions(pool,(b,h)=>assembleFreshStudy(b,{area:'matematicas',topic:'Aritmética',subtopic:'Porcentajes',level:'basico'},h,()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)));
 assert.ok(forms.complete);assert.equal(forms.distinct,50);
 const ids=new Set(next.map(q=>q.id));
 assert.deepEqual(forms.forms.map(f=>f.filter(id=>ids.has(id)).length),[2,2,2,2,2]);
});

test('R207 básico: proyecciones privadas de tasa, complemento y aumento sin pista de rango',async()=>{
 const {projectBasicRankReview,projectParteReview,projectDiscountReview}=await import('../scripts/audit-adm-arithmetic-study-browser.mjs');
 const histogram=items=>{
  const bins=[0,0,0,0];
  for(const q of items){
   const {key}=checkPercentage(q);
   bins[q.options.filter(v=>Number(v)<key).length]++;
  }
  return bins;
 };
 const expectedBefore={'r207-tasa':[10,0,0,0],'r207-complemento':[0,10,0,0],'r207-aumento':[0,0,0,10]};
 for(const family of Object.keys(expectedBefore)){
  const before=cohort.filter(q=>q.familyId===family);
  const next=projectBasicRankReview(family);
  assert.equal(next.length,10);
  assert.equal(new Set(next.map(stimulusKey)).size,10);
  assert.deepEqual(histogram(before),expectedBefore[family]);
  assert.deepEqual(histogram(next),[2,3,2,3]);
  for(const [i,q] of next.entries()){
   const old=before[i];
   assert.equal(q.id,old.id);assert.equal(q.prompt,old.prompt);assert.equal(q.correct,old.correct);
   assert.equal(q.explanation,old.explanation);assert.equal(q.wrongExplanation,old.wrongExplanation);
   assert.equal(q.candidateOnly,true);assert.equal(q.reviewStatus,'REVIEW');
   const {key}=checkPercentage(q);
   assert.equal(Number(q.options[q.correct]),key);
   assert.equal(q.optionExplanations[q.correct],q.explanation);
   assert.equal(Object.keys(q.optionExplanations).length,4);
   for(let j=0;j<4;j++){
    if(j===q.correct)continue;
    const message=q.optionExplanations[j];
    assert.ok(message.endsWith(' '+q.explanation),q.id+' '+j);
    assert.ok(message.length>q.explanation.length+1,q.id+' '+j);
    assert.ok(Number(q.options[j])>=0,q.id+' '+j);
    assert.notEqual(Number(q.options[j]),key,q.id+' '+j);
   }
   assert.throws(()=>checkPercentage({...q,correct:(q.correct+1)%4}));
   const duplicate=q.options.slice();duplicate[(q.correct+1)%4]=duplicate[q.correct];
   assert.throws(()=>checkPercentage({...q,options:duplicate}));
   const stale=structuredClone(before);stale[i].prompt+='!';
   assert.throws(()=>projectBasicRankReview(family,stale),/source drift/);
   console.log('ADM_R207_BASIC_RANK_ID '+JSON.stringify({id:q.id,family,prior:digest(old),successor:digest(q),rank:q.options.filter(v=>Number(v)<key).length,new_pass:0}));
  }
  console.log('ADM_R207_BASIC_RANK '+JSON.stringify({family,items:10,histogram:[2,3,2,3],new_pass:0}));
 }
 assert.throws(()=>projectBasicRankReview('r207-desconocida'),/unsupported rank family/);
 const repaired=[...projectParteReview(),...['tasa','complemento','aumento'].flatMap(f=>projectBasicRankReview('r207-'+f)),...projectDiscountReview()];
 const tuple=q=>[...q.prompt.match(/\d+/g),checkPercentage(q).key].join('|');
 assert.equal(repaired.length,50);
 assert.equal(new Set(repaired.map(q=>q.id)).size,50);
 assert.equal(new Set(repaired.map(tuple)).size,50);
 let seed=213;
 const forms=measureFiveSessions(repaired,(b,h)=>assembleFreshStudy(b,{area:'matematicas',topic:'Aritmética',subtopic:'Porcentajes',level:'basico'},h,()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)));
 assert.equal(forms.complete,true);assert.equal(forms.distinct,50);
});

test('R207 intermedio y avanzado: proyecciones privadas sin pista de rango',async()=>{
 const mod=await import('../scripts/audit-adm-arithmetic-study-browser.mjs');
 const {projectBasicRankReview,projectParteReview,projectDiscountReview}=mod;
 const show=q=>checkPercentage(q);
 const histogram=items=>{
  const bins=[0,0,0,0];
  for(const q of items){
   const {key}=show(q);
   bins[q.options.filter(v=>Number(v)<key).length]++;
  }
  return bins;
 };
 const beforeBins={
  'r207-total-inverso':[0,0,0,10],'r207-precio-inicial':[0,0,0,10],'r207-puntos-porcentuales':[8,2,0,0],'r207-variacion-relativa':[0,10,0,0],'r207-composicion':[2,8,0,0],
  'r207-rebajas-sucesivas':[0,10,0,0],'r207-recuperacion':[0,10,0,0],'r207-cambio-de-base':[0,10,0,0],
  'r207-promedio-ponderado':[0,0,10,0],'r207-reparto-condicionado':[0,10,0,0]
 };
 const repairedFamilies={};
 for(const family of Object.keys(beforeBins)){
  const before=cohort.filter(q=>q.familyId===family);
  const next=projectBasicRankReview(family);
  assert.equal(next.length,10);assert.equal(new Set(next.map(stimulusKey)).size,10);
  assert.deepEqual(histogram(before),beforeBins[family],family);
  assert.deepEqual(histogram(next),[2,3,2,3],family);
  for(const [i,q] of next.entries()){
   const old=before[i];
   assert.equal(q.id,old.id);assert.equal(q.prompt,old.prompt);assert.equal(q.correct,old.correct);
   assert.equal(q.explanation,old.explanation);assert.equal(q.wrongExplanation,old.wrongExplanation);
   assert.equal(q.familyId,family);assert.equal(q.level,old.level);
   assert.equal(q.candidateOnly,true);assert.equal(q.reviewStatus,'REVIEW');
   const {key}=show(q);
   assert.equal(Number(q.options[q.correct]),key);
   assert.equal(q.optionExplanations[q.correct],q.explanation);
   assert.equal(Object.keys(q.optionExplanations).length,4);
   for(let j=0;j<4;j++){
    if(j===q.correct)continue;
    const message=q.optionExplanations[j];
    assert.ok(message.endsWith(' '+q.explanation),q.id+' '+j);
    assert.ok(message.length>q.explanation.length+1,q.id+' '+j);
    assert.ok(Number(q.options[j])>=0,q.id+' '+j);
    assert.notEqual(Number(q.options[j]),key,q.id+' '+j);
   }
   assert.throws(()=>checkPercentage({...q,correct:(q.correct+1)%4}));
   const duplicate=q.options.slice();duplicate[(q.correct+1)%4]=duplicate[q.correct];
   assert.throws(()=>checkPercentage({...q,options:duplicate}));
   const stale=structuredClone(before);stale[i].prompt+='!';
   assert.throws(()=>projectBasicRankReview(family,stale),/source drift/);
   console.log('ADM_R207_RANK_ID '+JSON.stringify({id:q.id,family,level:q.level,prior:digest(old),successor:digest(q),rank:q.options.filter(v=>Number(v)<key).length,new_pass:0}));
  }
  repairedFamilies[family]=next;
  console.log('ADM_R207_RANK '+JSON.stringify({family,level:next[0].level,items:10,histogram:[2,3,2,3],new_pass:0}));
 }
 const tuple=q=>[...q.prompt.match(/\d+/g),checkPercentage(q).key].join('|');
 const repairedAll=[...projectParteReview(),...['tasa','complemento','aumento','total-inverso','precio-inicial','puntos-porcentuales','variacion-relativa','composicion','rebajas-sucesivas','recuperacion','cambio-de-base','promedio-ponderado','reparto-condicionado'].flatMap(f=>projectBasicRankReview('r207-'+f)),...projectDiscountReview()];
 assert.equal(repairedAll.length,150);
 assert.equal(new Set(repairedAll.map(q=>q.id)).size,150);
 assert.equal(new Set(repairedAll.map(tuple)).size,150);
 for(const level of ['intermedio','avanzado']){
  const source=cohort.filter(q=>q.level===level);
  const projected=['total-inverso','precio-inicial','puntos-porcentuales','variacion-relativa','composicion','rebajas-sucesivas','recuperacion','cambio-de-base','promedio-ponderado','reparto-condicionado'].filter(f=>repairedFamilies['r207-'+f]&&repairedFamilies['r207-'+f][0].level===level);
  const pool=source.filter(q=>!repairedFamilies[q.familyId]).concat(projected.flatMap(f=>repairedFamilies['r207-'+f]));
  assert.equal(pool.length,50);assert.equal(new Set(pool.map(tuple)).size,50);
  let seed=213;
  const forms=measureFiveSessions(pool,(b,h)=>assembleFreshStudy(b,{area:'matematicas',topic:'Aritmética',subtopic:'Porcentajes',level},h,()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)));
  assert.equal(forms.complete,true,level);assert.equal(forms.distinct,50,level);
 }
});
