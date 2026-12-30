import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'];
const subtopic='Promedios';
export function assessLegacy(){
 return BANK.filter(q=>q.subtopic===subtopic).map(q=>{
  const a=q.prompt.match(/-?\d+/g)?.map(Number);
  if(q.id.startsWith('visual-')){
   assert.match(q.id,/bar-total|line-change/);
   return {id:q.id,reason:'Suma o variación, sin cálculo de la media'};
  }
  assert.equal(a.length,3);
  assert.equal(a[0]+a[2],2*a[1]);
  assert.equal(Number(q.options[q.correct]),a[1]);
  return {id:q.id,reason:'Media idéntica al dato central en la serie equidistante'};
 });
}
function task(k,i){
 const exam=i>=50,m=(exam?84:12)+((i%50)*(17+6*k)+7*k+Math.floor(i/50)*3)%50;
 let prompt,sum,count,explanation;
 if(k===0){
  const a=m-3-i%6,b=m+1,c=m-1,d=4*m-a-b-c;
  prompt=(exam?'El registro de ventas':'El recuento de visitas')+' de cuatro días fue de '+[a,b,c,d].join(', ')+'. ¿Cuál fue el promedio diario?';
  count=4;sum=a+b+c+d;
  explanation='El total de los cuatro días es '+a+' + '+b+' + '+c+' + '+d+' = '+sum+'.';
 }else if(k===1){
  const a=m+3,b=m-4,c=m+1,old=b+2+i%6;
  prompt=(exam?'Una cooperativa pesó tres entregas':'Un almacén pesó tres paquetes')+' y anotó '+a+', '+old+' y '+c+' kg. La segunda lectura debió ser '+b+' kg. ¿Cuál es la masa media corregida en kg?';
  count=3;sum=a+b+c;
  explanation='Retira la segunda lectura antes de agregar la correcta. El total corregido es '+(a+old+c)+' − '+old+' + '+b+' = '+sum+' kg.';
 }else{
  // AV-G-01: nine Study cases had the same weighted samples as Play.
  const a=[9,11,13,15,30,32,33,35,37].includes(i)?8:2+i%4;
  const b=a+1+i%3,x=m-b,y=m+a;
  prompt=(exam?'En un concurso':'En una liga')+', '+a+' participantes promedian '+x+' puntos y otros '+b+' promedian '+y+'. ¿Qué promedio por participante tiene el conjunto?';
  count=a+b;sum=a*x+b*y;
  explanation='Recupera los puntos de ambos grupos. '+a+' × '+x+' + '+b+' × '+y+' = '+sum+' puntos entre '+count+' participantes.';
 }
 const rank=(i+Math.floor(i/7)+k)%4;
 const raw=[m,...[1,2,3].map((v,j)=>m+(j<rank?-1:1)*(v+(i+j)%2*3))].map(String);
 const offset=(Math.floor(i/4)+3*i+k)%4;
 const options=raw.slice(offset).concat(raw.slice(0,offset)),correct=options.indexOf(String(m));
 explanation+=' Divide '+sum+' entre '+count+' para obtener '+m+'.';
 const optionExplanations=options.map((v,j)=>j===correct?explanation:'Si la media fuese '+v+', el total sería '+count+' × '+v+' = '+count*Number(v)+'. '+explanation);
 const bankRole=exam?'simulacro':'estudio',level=levels[k],objective='AV-0'+(k+1);
 return {id:'adm-av-'+bankRole+'-'+level+'-'+(i%50+1),level,area:'matematicas',topic:'Estadística y probabilidad',subtopic,bankRole,objective,prompt,options,correct,explanation,optionExplanations,familyId:objective+'-'+['reparto','sustitucion','ponderacion'][k],source:'Guía PRE-U UNAH 2026 · preguntas 33 y 34, pp. 54–55 impresas · adaptación original'};
}
export function inspectAV(q){
 const nums=q.prompt.match(/\d+/g).map(Number);
 let values;
 if(q.prompt.includes('cuatro días'))values=nums;
 else if(q.prompt.includes('segunda lectura'))values=[nums[0],nums[3],nums[2]];
 else {const [a,u,b,v]=nums;values=Array(a).fill(u).concat(Array(b).fill(v))}
 const total=values.reduce((a,b)=>a+b);
 const matches=q.options.filter(v=>Number(v)*values.length===total);
 assert.equal(new Set(q.options).size,4);assert.equal(matches.length,1);
 assert.equal(q.options[q.correct],matches[0],q.id);
 assert.equal(q.explanation,q.optionExplanations[q.correct]);
 assert.equal(new Set(q.optionExplanations).size,4);
 return matches[0];
}
export function preflightAV(){
 const all=levels.flatMap((_,k)=>Array.from({length:54},(_,i)=>task(k,i)));
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 assert.equal(auditIdentities(all).distinctStimuli,162);
 for(const q of all){assert(!prior.has(stimulusKey(q)));inspectAV(q)}
 return all;
}
