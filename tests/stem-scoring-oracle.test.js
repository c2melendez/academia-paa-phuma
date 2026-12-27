// STEM-02 QA-only independent reference, not official UNAH calibration.
import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluarAprobacion} from '../src/scoring/models.js';

const P={muy_facil:[.7,-2],facil:[.8,-1],intermedia:[1,0],dificil:[1.2,1],muy_dificil:[1.3,2]};
const labels=Object.keys(P);
const ids=['lineal_120','lineal_100','lineal_200_1600','rasch','3pl','2pl','porcentaje_100','porcentaje_120'];
const count=a=>a.filter(x=>x===1).length;
// Independent likelihood multiplication, aggregated by difficulty/outcome.
// The product is bounded away from floating-point underflow for 100 items.
function posteriorScore(model,a,d){
 const grouped=labels.map(k=>[k,a.slice(0,100).filter((_,i)=>d[i]===k&&a[i]===1).length,
    a.slice(0,100).filter((_,i)=>d[i]===k&&a[i]===0).length]);
 let mass=0,moment=0;
 for(let k=-40;k<=40;k++){
  const theta=k/10;
  let likelihood=Math.exp(-theta*theta/2);
  for(const [label,hits,misses] of grouped){
   const [discrimination,b]=P[label],slope=model==='2pl'?discrimination:1;
   const odds=Math.exp(1.702*slope*(theta-b));
   const logistic=odds/(1+odds);
   const probability=model==='3pl'?(1+3*logistic)/4:logistic;
   const q=Math.max(1e-9,Math.min(1-1e-9,probability));
   likelihood*=q**hits*(1-q)**misses;
  }
  mass+=likelihood;moment+=theta*likelihood;
 }
 assert.ok(mass>0&&Number.isFinite(moment));
 return Math.max(200,Math.min(1600,Math.floor(900+200*moment/mass+.5)));
}
function reference(a,d){
 const h=count(a.slice(0,100)),n=count(a);
 return {lineal_120:Math.floor((1600*n+60)/120),lineal_100:16*h,
  lineal_200_1600:200+14*h,rasch:posteriorScore('rasch',a,d),
  '3pl':posteriorScore('3pl',a,d),'2pl':posteriorScore('2pl',a,d),
  porcentaje_100:h,porcentaje_120:Math.floor((10000*n+60)/120)/100};
}
const threshold=id=>id.startsWith('porcentaje_')?70:1000;
// Exhaustive scan of the declared remediation order, independent of binary search.
function additional(id,a,d,initial){
 if(initial>=threshold(id))return 0;
 const tri=['rasch','3pl','2pl'].includes(id),total=['lineal_120','porcentaje_120'].includes(id);
 const order=Array.from({length:total?120:100},(_,i)=>i).filter(i=>a[i]===0);
 if(tri)order.sort((i,j)=>id==='2pl'?P[d[j]][0]-P[d[i]][0]:P[d[i]][1]-P[d[j]][1]);
 const next=a.slice();
 for(let k=0;k<order.length;k++){
  next[order[k]]=1;
  const n=count(next),h=count(next.slice(0,100));
  const value=tri?posteriorScore(id,next,d):({
   lineal_120:Math.floor((1600*n+60)/120),lineal_100:16*h,lineal_200_1600:200+14*h,
   porcentaje_100:h,porcentaje_120:Math.floor((10000*n+60)/120)/100
  })[id];
  if(value>=threshold(id))return k+1;
 }
 return null;
}
const mixed=Array.from({length:100},(_,i)=>labels[i%5]);
const pattern=(h,s,order='forward')=>Array.from({length:120},(_,i)=>i>=100?Number(i-100<s):
 Number(order==='reverse'?i>=100-h:order==='hardest'?(i%5)*20+Math.floor(i/5)>=100-h:i<h));
test('STEM-02 scoring: independent eight-model oracle, threshold and remediation boundaries',()=>{
 const scenarios=[
  [0,0,'forward',mixed],[100,20,'forward',mixed],
  [62,13,'forward',mixed],[63,12,'forward',mixed],
  [69,15,'forward',mixed],[70,13,'forward',mixed],[70,14,'forward',mixed],
  [70,14,'reverse',mixed],[70,14,'hardest',mixed],[71,13,'forward',mixed],
  [70,14,'forward',Array(100).fill('muy_facil')],
  [70,14,'forward',Array(100).fill('muy_dificil')],
  [100,0,'forward',mixed],[0,20,'forward',mixed]
 ];
 let checks=0,thresholdOnlyFails=0;
 for(const [h,s,order,d] of scenarios){
  const a=pattern(h,s,order),actual=evaluarAprobacion(a,d),expected=reference(a,d);
  assert.deepEqual(Object.keys(actual.detalle).sort(),ids.slice().sort());
  const fails=ids.filter(id=>expected[id]<threshold(id));
  for(const id of ids){
   const m=actual.detalle[id];
   assert.equal(m.valor,expected[id],id+'/'+h+'/'+s+'/'+order+'/'+d[0]);
   assert.equal(m.umbral,threshold(id));assert.equal(m.cumple,!fails.includes(id));
   assert.equal(m.aciertos_adicionales,additional(id,a,d,expected[id]),'additional '+id+'/'+h+'/'+s);
   checks++;
  }
  assert.deepEqual(actual.modelos_que_fallan.slice().sort(),fails.slice().sort());
  assert.equal(actual.aprobado,fails.length===0);
  assert.equal(actual.aciertos_academicos,h);assert.equal(actual.aciertos_totales,h+s);
  assert.equal(actual.habilidades_blandas.afinidad_pct,s*5);
  if(h>=70&&h+s>=84&&fails.length)thresholdOnlyFails++;
 }
 assert.ok(thresholdOnlyFails>0,'70/84 is necessary but not sufficient');
 console.log('STEM_SCORING_ORACLE '+JSON.stringify({schema:1,scope:'QA_ONLY_DIDACTIC_EAP',scenarios:scenarios.length,model_checks:checks,threshold_only_counterexamples:thresholdOnlyFails,certification_transfer:false}));
});
test('STEM-02 scoring: invalid input and soft skill separation',()=>{
 const a=pattern(70,0),b=pattern(70,20);
 const x=evaluarAprobacion(a,mixed),y=evaluarAprobacion(b,mixed);
 for(const id of ids.filter(id=>!['lineal_120','porcentaje_120'].includes(id)))assert.deepEqual(x.detalle[id],y.detalle[id]);
 for(const bad of [a.slice(1),a.concat(1),a.map((v,i)=>i===0?true:v),a.map((v,i)=>i===0?NaN:v),Array(120)])assert.throws(()=>evaluarAprobacion(bad,mixed));
 for(const bad of [mixed.slice(1),mixed.concat('facil'),mixed.map((v,i)=>i===0?'unknown':v),Array(100)])assert.throws(()=>evaluarAprobacion(a,bad));
});

import {reconstructPercentage} from '../qa/certification/percentages-r207-oracle.mjs';
import {reconstructFraction} from '../qa/certification/fractions-r208-oracle.mjs';
import {solveExamOperation} from '../qa/certification/operations-exam-oracle.mjs';
import {reconstructGeneticsStudy} from '../qa/certification/genetics-study-oracle.mjs';

test('STEM-02 scoring: four visible families and eight models under paired permutations',()=>{
 for(const [solve,visible,expected] of [
  [reconstructPercentage,'En un vivero hay 240 plantas. El 35% son aromáticas. ¿Cuántas son aromáticas?',84],
  [reconstructFraction,'Una caja contiene 42 fichas y 18 son azules. ¿Qué fracción del total es azul?','3/7'],
  [solveExamOperation,'Calcula 7×(8+3).','77'],
  [reconstructGeneticsStudy,'En un modelo de segregación, un individuo Aa produce 46 gametos. ¿Cuántos se esperan con el alelo A?','23/1']
 ]){
  assert.equal(solve(visible),expected);
  assert.throws(()=>solve('??'+visible));
 }
 for(const h of [68,70,72,83]){
  const answers=pattern(h,15,'hardest');
  const expected=reference(answers,mixed);
  const reversed=[...answers.slice(0,100).reverse(),...answers.slice(100)];
  const got=evaluarAprobacion(reversed,[...mixed].reverse());
  for(const id of ids){
   assert.equal(got.detalle[id].valor,expected[id],id);
   assert.equal(got.detalle[id].cumple,expected[id]>=threshold(id));
  }
 }
});
