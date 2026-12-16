import test from 'node:test';import assert from 'node:assert/strict';
import {visualQuestions} from '../data/visualBank.js';
import {precisionQuestions} from '../data/precisionBank.js';
import {stimulusKey} from '../src/certification/identity.js';

function expectedPictograph(q) {
 const {labels, values, scale} = q.visual;
 const counts = new Map(labels.map((label, index) => [label.toLowerCase(), values[index] * scale]));
 const matching = q.options.filter(option => {
  const claim = /^El grupo ([A-D]) donó (\d+) libros$/u.exec(option);
  assert.ok(claim, 'Afirmación que no se puede contrastar en ' + q.id);
  return counts.get('grupo ' + claim[1].toLowerCase()) === Number(claim[2]);
 });
 assert.equal(matching.length, 1, 'Debe haber una única afirmación respaldada en ' + q.id);
 return matching[0];
}

function expectedVisual(q){
 const v=q.visual;
 if(q.id.includes('right-triangle'))return Math.hypot(v.a,v.b)+' cm';
 if(q.id.includes('parallel-lines'))return v.angle+'°';
 if(q.id.includes('bar-total'))return String(v.values.reduce((a,b)=>a+b,0));
 if(q.id.includes('line-change'))return String(v.values.at(-1)-v.values[0]);
 if(q.id.includes('pie-percent'))return v.values[2]+'%';
 if(q.id.includes('scatter-function'))return String((v.points[1][1]-v.points[0][1])/(v.points[1][0]-v.points[0][0]));
 if(q.id.includes('speed-time'))return v.speed*v.duration+' m';
 if(q.id.includes('reading-bars'))return v.labels[v.values.indexOf(Math.max(...v.values))];
 if(q.id.includes('reading-pictograph'))return expectedPictograph(q);
 if(q.id.includes('population-bars'))return '15–29 años';
 throw Error('Visual family without independent validation '+q.id);
}
test('Validez matemática independiente del resultado correcto de las 180 figuras iniciales',()=>{
 assert.equal(visualQuestions.length,180);
 for(const q of visualQuestions){
  const expected=expectedVisual(q),actual=q.options[q.correct];
  assert.equal(String(actual),String(expected),'Error de respuesta en '+q.id);
 }
});
test('Las familias visuales de Lectura crítica exigen leer la figura en cada nivel', () => {
 for (const family of ['reading-bars', 'reading-pictograph']) {
  for (const level of ['basico', 'intermedio', 'avanzado']) {
   const cohort = visualQuestions.filter(q => q.level === level && q.id.includes(family));
   assert.equal(cohort.length, 6);
   const labels = new Set(cohort.map(q => {
    const answer = expectedVisual(q);
    return family === 'reading-bars' ? answer : /^El grupo ([A-D]) /u.exec(answer)[1];
   }));
   assert.equal(labels.size, 4, family + ' ' + level);
  }
 }
});
test('Las figuras de Lectura crítica conservan cuatro opciones y estímulos distintos', () => {
 for (const family of ['reading-bars', 'reading-pictograph']) {
  const cohort = visualQuestions.filter(q => q.id.includes(family));
  assert.equal(cohort.length, 18);
  assert.equal(new Set(cohort.map(stimulusKey)).size, cohort.length, family);
  for (const item of cohort) {
   assert.equal(item.options.length, 4, item.id);
   assert.equal(new Set(item.options).size, 4, item.id);
  }
 }
});
test('Los 18 pictogramas ofrecen cuatro totales distintos y única afirmación respaldada', () => {
 const cohort = visualQuestions.filter(q => q.id.includes('reading-pictograph'));
 assert.equal(cohort.length, 18);
 for (const q of cohort) {
  const totals = q.options.map(o => Number(/^El grupo [A-D] donó (\d+) libros$/u.exec(o)[1]));
  assert.equal(new Set(totals).size, 4, q.id);
  const figureTotals = q.visual.values.map(v => v * q.visual.scale).sort((a, b) => a - b);
  assert.deepEqual([...totals].sort((a, b) => a - b), figureTotals, q.id);
  assert.equal(expectedPictograph(q), q.options[q.correct], q.id);
 }
});
test('El oráculo de pictogramas rechaza una afirmación duplicada o que pierde apoyo', () => {
 const item = visualQuestions.find(q => q.id.includes('reading-pictograph'));
 const expected = expectedPictograph(item);
 const duplicate = structuredClone(item);
 duplicate.options[(duplicate.options.indexOf(expected) + 1) % 4] = expected;
 assert.throws(() => expectedPictograph(duplicate), /única afirmación/);

 const untrue = structuredClone(item);
 const group = /^El (grupo [A-D]) /iu.exec(expected)[1].toLowerCase();
 const index = untrue.visual.labels.findIndex(label => label.toLowerCase() === group);
 untrue.visual.values[index] += 100;
 assert.throws(() => expectedPictograph(untrue), /única afirmación/);
});
test('17 preguntas revisables explican las cuatro alternativas sin contradicciones',()=>{
 assert.equal(precisionQuestions.length,17);
 for(const q of precisionQuestions){
  assert.ok(q.explanation.length>40,q.id);
  assert.equal(Object.keys(q.optionExplanations).length,4,q.id);
  assert.equal(q.options.length,4,q.id);
  assert.equal(new Set(q.options).size,4,q.id);
  assert.ok(q.optionExplanations[q.correct]===q.explanation,q.id);
  for(let n=0;n<4;n++)assert.ok(q.optionExplanations[n].length>40,q.id+' / '+n);
 }
});
