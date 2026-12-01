import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK,generateExam} from '../data/questionBank.js';
import {spanishEditorialQuestions} from '../data/spanishEditorialBank.js';
import {distinctOptionFeedback} from '../src/feedback.js';
import {digest} from '../qa/certification/incremental-index.mjs';
const expected=[["spanish-editorial-intermedio-0",0,"Introduce una subordinada concesiva"],["spanish-editorial-intermedio-1",3,"Moderada"],["spanish-editorial-intermedio-2",2,"Por consiguiente"],["spanish-editorial-intermedio-3",1,"La mayoría de las alumnas presentó sus proyectos."],["spanish-editorial-intermedio-4",0,"Los resultados sugieren una posible relación con el taller."],["spanish-editorial-intermedio-5",3,"sin embargo"],["spanish-editorial-intermedio-6",2,"Una síntesis que vincule la postura con las evidencias y la objeción resuelta"],["spanish-editorial-intermedio-7",1,"Se atribuye al mar una acción propia de una persona"],["spanish-editorial-intermedio-8",0,"Dramático"],["spanish-editorial-intermedio-9",3,"introdujo precisiones y límites"],["spanish-editorial-intermedio-10",2,"Instrumento musical → violín"],["spanish-editorial-intermedio-11",1,"El proyecto fue aprobado por unanimidad."],["spanish-editorial-avanzado-12",0,"Los investigadores no hicieron otra cosa que revisar los documentos."],["spanish-editorial-avanzado-13",3,"Sin embargo, aún se desconoce su impacto social."],["spanish-editorial-avanzado-14",2,"Relación observada entre hábitos de estudio y rendimiento"],["spanish-editorial-avanzado-15",1,"Revisar la conclusión para que se derive de los argumentos efectivamente desarrollados"],["spanish-editorial-avanzado-16",0,"Personificación del reloj y de la ciudad"],["spanish-editorial-avanzado-17",3,"La presencia dominante de un narrador que organiza acciones"],["spanish-editorial-avanzado-18",2,"Que no podía ignorarse o eludirse"],["spanish-editorial-avanzado-19",1,"Sujetas a revisión según nueva evidencia"]];
test('ADM R92: 20 active Spanish successors, every distractor has distinct causal feedback and key',()=>{
 assert.equal(spanishEditorialQuestions.length,20);
 const byId=new Map(BANK.map(q=>[q.id,q]));
 for(const [id,key,answer] of expected){
  const q=byId.get(id);assert.ok(q);assert.equal(q.correct,key);assert.equal(q.options[q.correct],answer);
  assert.equal(q.reviewStatus,'REVIEW');assert.equal(q.editorialRevision,'ADM-R92');
  assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);
  const details=q.options.flatMap((_,i)=>i===key?[]:[distinctOptionFeedback(q,i)]);
  assert.equal(details.length,3);assert.equal(new Set(details).size,3);assert.ok(details.every(s=>s.length>25&&!s.includes('La alternativa elegida no conserva')));
  assert.equal(distinctOptionFeedback(q,key),'');
  console.log('SIM_R92_REPAIR_ID '+JSON.stringify({id,hash:digest(q),prompt:q.prompt,key:answer,distractors:details,semantic_status:'REVIEW'}));
 }
 for(const level of ['intermedio','avanzado'])assert.equal(generateExam(level,[]).questions.length,120);
 console.log('SIM_R92_REPAIR_SUMMARY '+JSON.stringify({ids:20,causal_distractors:60,new_pass:0}));
});
