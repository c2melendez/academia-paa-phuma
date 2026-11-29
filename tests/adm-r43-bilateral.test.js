import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {canonicalPrompt,stimulusKey} from '../src/certification/identity.js';
// Exact visible stimuli from Play selection 09; read-only comparison, no import
// or reuse of Play as examination questions. Keys intentionally absent.
const play=[
 ['math-m3-aritmetica-operaciones-quiz-principiante-0','Calcula 24÷3×2−3. ¿Cuál es el resultado?'],
 ['math-m3-aritmetica-operaciones-quiz-principiante-1','Calcula 44÷4×3−4. ¿Cuál es el resultado?'],
 ['math-m3-aritmetica-operaciones-quiz-principiante-2','Calcula 70÷5×4−5. ¿Cuál es el resultado?'],
 ['math-m3-aritmetica-operaciones-quiz-intermedio-0','Una bodega tiene 8 cajas con 8 piezas cada una. Retira 2 cajas completas y agrega 2 piezas a cada caja restante. ¿Cuántas piezas quedan en total?'],
 ['math-m3-aritmetica-operaciones-quiz-intermedio-1','Una bodega tiene 11 cajas con 9 piezas cada una. Retira 3 cajas completas y agrega 2 piezas a cada caja restante. ¿Cuántas piezas quedan en total?'],
 ['math-m3-aritmetica-operaciones-quiz-intermedio-2','Una bodega tiene 14 cajas con 10 piezas cada una. Retira 4 cajas completas y agrega 2 piezas a cada caja restante. ¿Cuántas piezas quedan en total?']
];
const normalize=s=>canonicalPrompt(s).replace(/×/g,'*').replace(/÷/g,'/').replace(/\s+/g,'');
const expression=s=>{
 const m=canonicalPrompt(s).match(/(?:calcula|resuelve|cuánto vale|valor de|simplifica|evalúa)\s+([\d()+−\-×÷*/\s]+)(?=[.¿?]|$)/i);
 return m?normalize(m[1]):null;
};
const contextNumbers=s=>canonicalPrompt(s).match(/\d+/g)?.join('|')??'';
test('ADM R43: compare six Play stimuli with entire active Sim mathematics inventory, no key transfer',()=>{
 const math=BANK.filter(q=>q.area==='matematicas');
 assert.ok(math.length>=400);
 const results=play.map(([id,prompt])=>{
  const exp=expression(prompt);
  const exact=math.filter(q=>normalize(q.prompt)===normalize(prompt)||exp!==null&&expression(q.prompt)===exp).map(q=>q.id);
  const contextual=exp===null?math.filter(q=>/caja|paquete|bodega|pieza/.test(canonicalPrompt(q.prompt))&&contextNumbers(q.prompt)===contextNumbers(prompt)).map(q=>q.id):[];
  return {id,exact,contextual};
 });
 assert.equal(new Set(play.map(([_,p])=>stimulusKey({prompt:p}))).size,6);
 console.log('ADM_R43_BILATERAL '+JSON.stringify({inventory:BANK.length,math:math.length,results,semanticPass:0}));
 // Signals are reported for qualitative adjudication, not automatically rejected
 // or passed. No change to eligibility or question data.
});
