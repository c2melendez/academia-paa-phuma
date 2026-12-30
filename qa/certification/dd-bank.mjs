import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'];
const subtopic='Dispersión de datos';
function task(k,index){
 const exam=index>=50,i=index+[90,150,210][k];
 const center=21+Math.floor(i/16)*3+i%3;
 let prompt,reason,first,second,answer,label,other,final;
 if(k===0){
  const lo=4+i%13,hi=lo+7+Math.floor(i/13),a=lo+2+i%5,b=hi-1-i%3;
  const data=i%2?[a,hi,b,lo]:[hi,b,lo,a];
  prompt='En un invernadero se registraron estas temperaturas en grados: '+data.join(', ')+'. ¿Cuál es el rango en grados?';
  first=hi;second=lo;answer=hi-lo;label='El máximo';other='El mínimo';final='El rango';
  reason='Los extremos son '+lo+' y '+hi+'. El rango mide la distancia entre ellos: '+hi+' − '+lo+' = '+answer+' grados.';
 }else if(k===1){
  const x=2+i%14,y=x+1+Math.floor(i/14);
  const [a,b]=i%3?[x,y]:[y,x];
  prompt='Dos equipos registraron tiempos en minutos. A ('+[center,center+a,center-a].join(', ')+') y B ('+[center-b,center,center+b].join(', ')+'). ¿Cuál es la diferencia absoluta entre sus rangos en minutos?';
  first=2*a;second=2*b;answer=Math.abs(first-second);label='El rango de A';other='El rango de B';final='La diferencia entre rangos';
  reason='En A, '+(center+a)+' − '+(center-a)+' = '+first+'. En B, '+(center+b)+' − '+(center-b)+' = '+second+'. Los promedios coinciden, pero los rangos difieren en '+Math.max(first,second)+' − '+Math.min(first,second)+' = '+answer+' minutos.';
 }else{
  const offsets=[[-3,-1,0,1,3],[-7,-2,3,3,3],[-11,0,1,3,7],[-15,1,2,3,9],[-16,-7,5,7,11],[-1,-1,-1,-1,4],[-6,-3,1,3,5],[-9,-5,3,4,7],[-15,-1,3,6,7],[-16,-3,1,3,15],[-4,1,1,1,1],[-7,-1,1,2,5],[-9,-3,-1,5,8],[-14,-4,6,6,6],[-15,-9,7,8,9],[-8,2,2,2,2]][i%16];
  const data=[2,4,1,0,3].map(j=>center+offsets[j]);
  prompt='Las masas en kg de todos los paquetes de un lote son '+data.join(', ')+'. ¿Cuál es la desviación estándar poblacional en kg?';
  const squares=data.map(x=>(x-center)**2),sum=squares.reduce((u,v)=>u+v);
  first=sum/data.length;second=center;answer=Math.sqrt(first);label='La varianza poblacional en kg²';other='La media en kg';final='La desviación estándar en kg';
  reason='La media es '+(5*center)+' ÷ 5 = '+center+' kg. Las diferencias al cuadrado suman '+squares.join(' + ')+' = '+sum+'. La varianza de la población es '+sum+' ÷ 5 = '+first+' kg². Al extraer la raíz se obtienen '+answer+' kg.';
 }
 const choose=(n,offset)=>{
  const values=[n,n-1,n+1,n+(i%2?2:3)].map(String),pos=offset%4;
  return values.slice(pos).concat(values.slice(0,pos));
 };
 const options=choose(answer,i+Math.floor(i/4)+k),correct=options.indexOf(String(answer));
 const explanation=reason;
 const explain=v=>k===2?'Si la desviación fuera '+v+' kg, la varianza sería '+(Number(v)**2)+' kg². '+reason:
 k===1?'Sumar '+v+' al rango menor da '+(Math.min(first,second)+Number(v))+'. El rango mayor es '+Math.max(first,second)+'. '+reason:
 'Al sumar '+v+' al mínimo se obtiene '+(second+Number(v))+'. El máximo es '+first+'. '+reason;

 const optionExplanations=options.map((v,j)=>j===correct?reason:explain(v));
 const bankRole=exam?'simulacro':'estudio',level=levels[k],objective='DD-0'+(k+1);
 return {id:'adm-dd-'+bankRole+'-'+level+'-'+(index%50+1),level,area:'matematicas',topic:'Estadística y probabilidad',subtopic,bankRole,objective,prompt,options,correct,explanation,optionExplanations,familyId:objective+'-'+['rango','comparación','desviación poblacional'][k],source:'PHUMA-UNAH-2026 · páginas 7, 57 y 59 · adaptación original'};
}
export function inspectDD(q){
 const values=q.prompt.match(/\d+/g).map(Number);
 const span=a=>Math.max(...a.flatMap(x=>a.map(y=>Math.abs(x-y))));
 let first,second,answer;
 if(q.prompt.includes('poblacional')){
  assert.equal(values.length,5);assert.equal(q.level,'avanzado');
  let pairs=0;
  for(let i=0;i<values.length;i++)for(let j=0;j<i;j++)pairs+=(values[i]-values[j])**2;
  first=pairs/(values.length**2);second=values.reduce((a,b)=>a+b)/values.length;answer=Math.sqrt(first);
 }else if(q.prompt.includes('diferencia absoluta')){
  assert.equal(values.length,6);assert.equal(q.level,'intermedio');
  first=span(values.slice(0,3));second=span(values.slice(3));answer=Math.abs(second-first);
 }else{
  assert.equal(values.length,4);assert(['basico','principiante'].includes(q.level));
  first=Math.max(...values);second=Math.min(...values);answer=span(values);
 }
 assert(Number.isInteger(answer)&&answer>0);
 const key=String(answer);
 assert.equal(new Set(q.options).size,4);assert.equal(q.options.filter(v=>Number(v)===answer).length,1);
 for(const v of [first,second,answer])assert(q.explanation.includes(String(v)));
 assert.equal(q.options[q.correct],key);
 assert.equal(q.optionExplanations[q.correct],q.explanation);
 assert.equal(new Set(q.optionExplanations).size,4);
 return key;
}
export function preflightDD(){
 const all=levels.flatMap((_,k)=>Array.from({length:58},(_,i)=>task(k,i)));
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 assert.equal(auditIdentities(all).distinctStimuli,174);
 for(const q of all){assert(!prior.has(stimulusKey(q)));inspectDD(q)}
 return all;
}
