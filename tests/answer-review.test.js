import test from 'node:test';import assert from 'node:assert/strict';
import {visualQuestions} from '../data/visualBank.js';
import {precisionQuestions} from '../data/precisionBank.js';
import {stimulusKey} from '../src/certification/identity.js';
import {distinctOptionFeedback} from '../src/feedback.js';

function expectedPictograph(q) {
 const {labels, values, scale} = q.visual;
 const counts = new Map(labels.map((label, index) => [label.toLowerCase(), values[index] * scale]));
 const matching = q.options.filter(option => {
  const claim = /^El grupo ([A-D]) donó (\d+) libros$/u.exec(option);
  assert.ok(claim, 'Afirmación que no se puede contrastar en ' + q.id);
  return counts.get('grupo ' + claim[1].toLowerCase()) === Number(claim[2]);
 });
 assert.equal(matching.length, 1, 'Debe haber una única afirmación respaldada en ' + q.id);
 const totals = [...counts.values()];
 const claimed = Number(/donó (\d+) libros$/u.exec(matching[0])[1]);
 const prompts = {
  basico: 'Observa el pictograma. ¿Cuál de estas afirmaciones está respaldada por los datos?',
  intermedio: 'Observa el pictograma. ¿Cuál de estas afirmaciones es correcta y corresponde al grupo que donó más libros?',
  avanzado: 'Observa el pictograma. ¿Cuál de estas afirmaciones es correcta y corresponde al grupo cuyo total de libros es igual al promedio de los cuatro grupos?'
 };
 assert.ok(Object.hasOwn(prompts,q.level) && q.prompt===prompts[q.level], 'Revisar consigna de '+q.id);
 if(q.level!=='basico'){
  const target=q.level==='intermedio'?Math.max(...totals):totals.reduce((a,b)=>a+b,0)/totals.length;
  assert.equal(totals.filter(n=>n===target).length,1,'Objetivo no único en '+q.id);
  assert.equal(claimed,target,'La afirmación no cumple la condición de la pregunta en '+q.id);
 }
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
 if(q.id.includes('reading-bars')){
  if(q.level==='basico')return v.labels[v.values.indexOf(Math.max(...v.values))];
  if(q.level==='intermedio'){
   const mean=v.values.reduce((a,b)=>a+b,0)/v.values.length;
   const matches=v.values.flatMap((value,index)=>value===mean?[index]:[]);
   assert.equal(matches.length,1,'Promedio único en '+q.id);
   return v.labels[matches[0]];
  }
  if(q.level==='avanzado'){
   const after=[...v.values];
   const maxIndex=v.values.indexOf(Math.max(...v.values));
   const minIndex=v.values.indexOf(Math.min(...v.values));
   after[maxIndex]-=4;after[minIndex]+=4;
   const top=after.indexOf(Math.max(...after));
   assert.equal(after.filter(value=>value===after[top]).length,1,'Máximo único tras el traslado en '+q.id);
   return v.labels[top];
  }
  throw Error('Nivel sin oráculo de barras '+q.id);
 }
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
test('Los 36 visuales de Lectura crítica dan feedback causal distinto por distractor', () => {
 for (const family of ['reading-bars', 'reading-pictograph']) {
  const cohort = visualQuestions.filter(q => q.id.includes(family));
  assert.equal(cohort.length, 18);
  for (const q of cohort) {
   assert.equal(Object.keys(q.optionExplanations).length, 4, q.id);
   assert.equal(q.optionExplanations[q.correct], q.explanation, q.id);
   const wrong = q.options.flatMap((_, index) => index === q.correct ? [] : [index]);
   const feedback = wrong.map(index => q.optionExplanations[index]);
   assert.ok(feedback.every(text => typeof text === 'string' && text.length > 30), q.id);
   assert.equal(new Set(feedback).size, 3, q.id);
   assert.ok(feedback.every(text => !text.includes('Compara los datos y las unidades de la figura')), q.id);
   for (const index of wrong) assert.equal(distinctOptionFeedback(q, index), q.optionExplanations[index].trim(), q.id);
  }
 }
});
test('Las familias de Lectura crítica progresan de tarea y escala por nivel', () => {
 for (const level of ['basico', 'intermedio', 'avanzado']) {
  const bars = visualQuestions.find(q => q.level === level && q.id.includes('reading-bars'));
  const pictographs = visualQuestions.filter(q => q.level === level && q.id.includes('reading-pictograph'));
  assert.equal(pictographs.length, 6);
  assert.ok(pictographs.every(q => q.visual.scale === (level === 'basico' ? 5 : 10)), level);
  if (level === 'basico') {
   assert.match(bars.prompt, /mayor número de préstamos/);
   assert.ok(pictographs.every(q => /respaldada por los datos/.test(q.prompt)), level);
  } else if (level === 'intermedio') {
   assert.match(bars.prompt, /promedio/);
   assert.ok(pictographs.every(q => /grupo que donó más libros/.test(q.prompt)), level);
  } else {
   assert.match(bars.prompt, /trasladan 4 préstamos/);
   assert.ok(pictographs.every(q => /promedio de los cuatro grupos/.test(q.prompt)), level);
  }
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

test('Lectura crítica exige el máximo o el promedio además de una afirmación verdadera',()=>{
 const rows=visualQuestions.filter(q=>q.id.includes('reading-pictograph')&&q.level!=='basico');
 assert.equal(rows.length,12);
 let rejected=0;
 for(const q of rows){
  const {labels,values,scale}=q.visual;
  const totals=values.map(v=>v*scale);
  const expected=expectedPictograph(q);
  // Mantener cuatro totales reales y solo una afirmación verdadera, pero sobre otro grupo.
  for(const [index,label] of labels.entries()){
   const claim='El grupo '+label.slice(-1)+' donó '+totals[index]+' libros';
   if(claim===expected)continue;
   const rest=totals.filter((_,i)=>i!==index);
   const options=labels.map((name,i)=>{
    const amount=i===index?totals[i]:rest[(rest.indexOf(totals[i])+1)%rest.length];
    return 'El grupo '+name.slice(-1)+' donó '+amount+' libros';
   });
   assert.equal(options[index],claim);
   assert.throws(()=>expectedPictograph({...q,options,correct:index}),/condición de la pregunta/,q.id);
   rejected++;
  }
  assert.throws(()=>expectedPictograph({...q,prompt:'Observa el pictograma.'}),/consigna/,q.id);
 }
 assert.equal(rejected,36);
});
