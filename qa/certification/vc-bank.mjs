import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
import {projectVocabulary} from './vocabulary-context-repairs.mjs';
import {digest} from './incremental-index.mjs';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {solveVC} from './vc-oracle.mjs';
export const scope='Vocabulario en contexto',levels=['basico','intermedio','avanzado'];
const legacy={
 'spanish-editorial-intermedio-9':[4,'retiró su afirmación inicial','cambió de tema en su estudio','repitió su conclusión sin cambios'],
 'spanish-editorial-avanzado-19':[5,'Válidas hasta el cierre del año en curso','Confirmadas pese a las objeciones recibidas','Sin fundamento en los datos del informe'],
 'espanol-basico-12':[1,'Largo','Vago','Detallado'],
 'espanol-basico-13':[1,'Impulsivo','Rápido','Descuidado'],
 'espanol-basico-14':[3,'Subjetivo','Parcial','Inexacto'],
 'espanol-basico-15':[4,'Imposible','Disponible','Conveniente'],
 'espanol-intermedio-12':[4,'Definitiva, aunque se ejecute por etapas.','Urgente, con un plazo breve de ejecución.','Insegura por carecer de materiales de construcción adecuados.'],
 'espanol-intermedio-13':[2,'Imprevisto.','Escaso.','Idéntico.']
};
const task=['','La segunda idea reformula el término','El contraste entre las dos situaciones precisa el sentido','El uso concreto permite elegir la acepción','La condición limita el alcance de la palabra','La evidencia indica el grado de certeza'];
const stem=['¿Qué significa aquí','¿Qué expresión conserva el sentido de','¿Qué interpretación respeta el matiz de'];
const objective=n=>'VC-0'+n;
const base={area:'espanol',topic:'Comprensión lectora',subtopic:scope};
const read=()=>readFileSync(new URL('./vc-cases.txt',import.meta.url),'utf8').trim().split('\n');
function item(id,level,bankRole,n,prompt,options,correct,explanation,reasons){
 const optionExplanations=reasons??options.map((o,j)=>j===correct?explanation:'«'+o+'» cambia el sentido de la expresión en este pasaje. '+explanation);
 return {id,...base,level,bankRole,objective:objective(n),prompt,options,correct,explanation,optionExplanations};
}
export function vocabularyBank(){
 const prior=BANK.filter(q=>q.subtopic===scope);
 const repaired=projectVocabulary();
 assert.equal(prior.length,14);
 const all=prior.map(q=>{
  const saved=repaired.find(r=>r.id===q.id);
  if(saved){
   const x=saved.candidate;
   return item(q.id,q.level,'estudio',Number(saved.objective.at(-1)),x.prompt,x.options,x.correct,x.explanation,Object.values(x.optionExplanations));
  }
  const [n,...errors]=legacy[q.id];
  const term=q.prompt.match(/[A-ZÁÉÍÓÚ]{4,}/)?.[0];
  const prompt=q.prompt+(term?' ¿Qué significa «'+term.toLowerCase()+'» en este caso?':'');
  const options=[...errors];options.splice(q.correct,0,q.options[q.correct]);
  return item(q.id,q.level,'estudio',n,prompt,options,q.correct,q.explanation);
 });
 const lines=read();assert.equal(lines.length,154);
 for(const [i,line] of lines.entries()){
  const li=i<52?0:i<103?1:2,level=levels[li],role=[52,103,154][li]-i<=6?'simulacro':'estudio';
  const [n,word,marked,...raw]=line.split('|'),cue=marked.match(/\[([^\]]+)\]/)[1];
  const prompt=marked.replace(/[\[\]]/g,'')+' '+stem[li]+' «'+word+'»?';
  const id='vc-'+role+'-'+level+'-'+(i+1);
  const options=raw.slice().sort((a,b)=>digest([id,a]).localeCompare(digest([id,b])));
  const answer=raw[0];
  const explanation=task[n]+'. La pista «'+cue+'» permite interpretar «'+word+'» como «'+answer+'».';
  all.push(item(id,level,role,n,prompt,options,options.indexOf(answer),explanation));
 }
 return all;
}
export function inspectVC(q){
 const s=solveVC(q.prompt,[...q.options].reverse());
 assert.equal(s.answer,q.options[q.correct],q.id);
 assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);
 assert.equal(new Set(q.optionExplanations).size,4,q.id);
 assert.equal(q.explanation,q.optionExplanations[q.correct]);
 for(const measure of [o=>o.length,o=>o.trim().split(/\s+/).length]){
  const sizes=q.options.map(measure).sort((a,b)=>a-b);
  assert.ok(sizes.slice(1,3).includes(measure(s.answer)),q.id+' '+sizes);
 }
 return s;
}
export function preflightVC(all=vocabularyBank()){
 const ids=new Set(all.map(q=>q.id));
 assert.equal(ids.size,168);assert.equal(all.length,168);
 const original=[...BANK,...GAME_BANK].filter(x=>!ids.has(x.id));
 const inventory=new Set(original.map(stimulusKey));
 assert.equal(auditIdentities(all).distinctStimuli,168);
 for(const q of all){
  assert.ok(!inventory.has(stimulusKey(q)),q.id);
  inspectVC(q);
 }
 for(const level of levels)for(const [role,count] of [['estudio',50],['simulacro',6]]){
  const rows=all.filter(q=>q.level===level&&q.bankRole===role);
  assert.equal(rows.length,count);
  assert.equal(new Set(rows.map(q=>q.objective)).size,5);
 }
 return all;
}
