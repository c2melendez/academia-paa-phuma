import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluarAprobacion,evaluateExam,defaultDifficulties,itemDifficulty,MODEL_NAMES} from '../src/scoring/models.js';
import {renderModelResults,scoringStatus} from '../src/scoring/view.js';
import {calculateScores} from '../src/scoring.js';
import {integrateScoring} from '../scripts/publish-scoring.mjs';
import {BANK,generateExam} from '../data/questionBank.js';
const d=defaultDifficulties(),rank=['muy_facil','facil','intermedia','dificil','muy_dificil'];
const order=Array.from({length:100},(_,i)=>i).sort((i,j)=>rank.indexOf(d[i])-rank.indexOf(d[j]));
const typical=(n,s=14)=>{const a=Array(120).fill(0);for(const i of order.slice(0,n))a[i]=1;for(let i=100;i<100+s;i++)a[i]=1;return a;};
test('eight models: exact extrema, bounds and existing linear semantics',()=>{
 for(const bit of [0,1]){const e=evaluarAprobacion(Array(120).fill(bit));assert.equal(Object.keys(e.detalle).length,8);
  for(const [id,m] of Object.entries(e.detalle)){assert.ok(Number.isFinite(m.valor));assert.ok(m.valor>=(id==='lineal_120'||id==='lineal_100'||id.startsWith('porcentaje')?0:200));assert.ok(m.valor<=(id.startsWith('porcentaje')?100:1600));}
  assert.equal(e.detalle.lineal_120.valor,calculateScores(bit*120).reference1600);assert.equal(e.detalle.lineal_100.valor,bit*1600);assert.equal(e.detalle.porcentaje_120.valor,bit*100);assert.equal(e.detalle.porcentaje_100.valor,bit*100);assert.equal(e.aprobado,Boolean(bit));
 }
});
test('reference Python EAP: 15 golden values; exact percentages and success thresholds',()=>{
 const gold={rasch:[252,741,905,1068,1550],'3pl':[252,698,859,1028,1519],'2pl':[229,738,913,1069,1531]};
 for(const [i,n] of [0,30,50,70,100].entries()){const e=evaluarAprobacion(typical(n));for(const [m,expected] of Object.entries(gold))assert.ok(Math.abs(e.detalle[m].valor-expected[i])<=2,m+'/'+n);}
 const yes=evaluarAprobacion(typical(70,14));assert.equal(yes.detalle.porcentaje_100.valor,70);assert.equal(yes.detalle.porcentaje_120.valor,70);assert.equal(yes.aprobado,true);
 const no=evaluarAprobacion(typical(70,13));assert.deepEqual(no.modelos_que_fallan,['porcentaje_120']);assert.equal(no.detalle.porcentaje_120.aciertos_adicionales,1);
 assert.equal(evaluarAprobacion(typical(65,20)).aprobado,false);
 console.log('ADM_SCORING_REFERENCE '+JSON.stringify({golden:15,case70_14:yes.detalle,approved:yes.aprobado,case70_13:no.modelos_que_fallan}));
});
test('Rasch pattern invariance, monotonicity, no influence of soft skills in academic models',()=>{
 let last=0;for(const n of [0,10,30,50,70,90,100]){const a=evaluarAprobacion(typical(n,0)),b=evaluarAprobacion([...Array(100-n).fill(0),...Array(n).fill(1),...Array(20).fill(1)]);assert.equal(a.detalle.rasch.valor,b.detalle.rasch.valor);assert.ok(a.detalle.rasch.valor>=last);last=a.detalle.rasch.valor;
 const c=evaluarAprobacion(typical(n,20));for(const id of Object.keys(MODEL_NAMES).filter(x=>!['lineal_120','porcentaje_120'].includes(x)))assert.equal(a.detalle[id].valor,c.detalle[id].valor);}
});
test('input rejects bad length, nonbinary and invalid difficulty',()=>{for(const u of [[],Array(119).fill(1),Array(120).fill('1'),Array(120),Array(120).fill(2)])assert.throws(()=>evaluarAprobacion(u),/120 respuestas binarias/);assert.throws(()=>evaluarAprobacion(typical(70),[]));assert.throws(()=>itemDifficulty({level:'x'}));});
test('actual generated forms, shuffled order, per-item parameters, blanks and original score',()=>{
 for(const level of ['basico','intermedio','avanzado']){
  const qs=generateExam(level,[]).questions,answers=Object.fromEntries(qs.filter((_,i)=>i%3===0).map(q=>[q.id,q.correct]));
  const e=evaluateExam(qs,answers),reverse=evaluateExam(qs.slice().reverse(),answers);assert.deepEqual(e,reverse);
  assert.equal(e.aciertos_totales,40);assert.equal(e.detalle.lineal_120.valor,calculateScores(40).reference1600);
  const all=Object.fromEntries(qs.map(q=>[q.id,q.correct]));assert.equal(evaluateExam(qs,all).aprobado,true);
  assert.throws(()=>evaluateExam(qs.slice(1),answers));assert.equal(evaluateExam(qs,{}).aciertos_totales,0);
 }
 assert.ok(BANK.filter(q=>q.area==='blandas').every(q=>Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4));
 assert.equal(itemDifficulty({level:'basico'}),'facil');assert.equal(itemDifficulty({level:'avanzado',scoringDifficulty:'muy_dificil'}),'muy_dificil');
});
test('comparison UI and legacy history: no invented models, literal labels, status and HTML safe numeric fields',()=>{
 const e=evaluarAprobacion(typical(70,13)),html=renderModelResults(e);assert.match(html,/Aún no alcanzas el objetivo/);assert.match(html,/Porcentaje total/);assert.match(html,/aproximadamente 1 aciertos/);assert.match(html,/No equivale al puntaje oficial de la UNAH/);
 assert.equal(scoringStatus(null),'Sin evaluación por modelos');assert.match(renderModelResults(undefined),/Se conserva el resultado original/);
 assert.match(renderModelResults(evaluarAprobacion(typical(70,14))),/Resultado exitoso/);
 const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8'),out=integrateScoring(source);assert.match(out,/evaluation=evaluateExam\(exam.questions,exam.answers\)/);assert.match(out,/renderModelResults\(r.evaluation\)/);assert.match(out,/state.exams.push\(result\)/);assert.throws(()=>integrateScoring(out),/Deriva/);
});

test('legacy practice is visibly distinct and cannot assert contractual activation',()=>{const src=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');const projected=integrateScoring(src);assert.match(projected,/id="contractual-status" role="status"/);assert.match(projected,/disabled aria-describedby="contractual-status"/);assert.match(projected,/bankRole:"legacy-shared-practice",contractual:false/);assert.match(projected,/Resultados de práctica provisional/);});


test('same 70 academic and 14 soft skills: percentages necessary, not sufficient',()=>{
 const favorable=evaluarAprobacion(typical(70,14));
 const harder=Array(120).fill(0);
 for(const i of order.slice(-70))harder[i]=1;
 for(let i=100;i<114;i++)harder[i]=1;
 const adverse=evaluarAprobacion(harder);
 assert.equal(favorable.aprobado,true);
 assert.equal(adverse.detalle.porcentaje_100.valor,70);
 assert.equal(adverse.detalle.porcentaje_120.valor,70);
 assert.equal(adverse.detalle.rasch.valor,favorable.detalle.rasch.valor);
 assert.equal(adverse.detalle['3pl'].cumple,false);
 assert.equal(adverse.aprobado,false);
 console.log('ADM_SCORING_PATTERN '+JSON.stringify({academic:70,soft:14,rasch:adverse.detalle.rasch.valor,threePL:adverse.detalle['3pl'].valor,approved:adverse.aprobado}));
});
test('actual form rejects corrupt answer maps rather than assigning student errors',()=>{
 const qs=generateExam('intermedio',[]).questions,id=qs[0].id;
 for(const value of [undefined,null,[],1,'responses',new Date()])assert.throws(()=>evaluateExam(qs,value),/Mapa de respuestas inválido/);
 for(const value of [undefined,NaN,Infinity,-1,4,.5,'0',true])assert.throws(()=>evaluateExam(qs,{[id]:value}),/Respuesta de opción inválida/);
 assert.throws(()=>evaluateExam(qs,{foreign_id:0}),/fuera de la forma/);
 assert.deepEqual(evaluateExam(qs,{[id]:null}),evaluateExam(qs,{}));
 const valid=Object.create(null);valid[id]=qs[0].correct;
 assert.equal(evaluateExam(qs,valid).aciertos_totales,1);
});
