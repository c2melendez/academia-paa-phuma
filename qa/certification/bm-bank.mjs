import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'],scope='Biomoléculas';
const substances=['almidón','glucógeno','triglicéridos','fosfolípidos'];

const roles=['Reserva vegetal de carbohidratos','Reserva animal de carbohidratos','Reserva de lípidos neutros','Organización de la bicapa de lípidos'];
const details=['El almidón es un polisacárido vegetal de reserva.','El glucógeno almacena glucosa en animales.','Los triglicéridos almacenan energía en forma de grasa.','Los fosfolípidos aportan la estructura de la bicapa.'];
const enzymes=['Solo A muestra actividad catalítica','Solo B muestra actividad catalítica','Ambas muestran actividad catalítica','Ninguna muestra actividad catalítica'];
const evidence=['Los tramos difieren y el color coincide','Los tramos coinciden y el color difiere','Difieren tanto los tramos como el color','Coinciden los tramos y el color'];
function task(k,i){
 const exam=i>=50,n=i,t=(n+Math.floor(n/4)+k)%4;
 if(k===0){
  const mass=3+Math.floor(n/4);
  const alt=(t+1+n%3)%4,more=(n+t+mass)%2===0,other=mass+(more?-2:3);
  const pair=[mass+' mg de '+substances[t],other+' mg de '+substances[alt]];
  if((n+mass)%3===0)pair.reverse();
  const prompt=(exam?'Un inventario de dos fracciones indica ':'La ficha de una muestra registra ')+pair.join(' y ')+'. ¿Qué función corresponde al componente de '+(more?'mayor':'menor')+' masa?';
  return [prompt,roles,t,'Al comparar '+mass+' y '+other+' mg se elige '+mass+' mg. '+details[t],details];
 }
 if(k===1){
  const v=3+Math.floor(n/4),a=[0,2].includes(t)?2*v:v,b=[1,2].includes(t)?3*v:v;
  const prompt=(exam?'Dos proteínas también refuerzan una fibra. En un ensayo separado, ':'En una comparación de dos proteínas, ')+'en igual tiempo se obtienen '+v+' unidades sin proteína, '+a+' con A y '+b+' con B. ¿Qué interpretación apoya el aumento de producto respecto del control?';
  const exp='A '+(a>v?'supera':'iguala')+' el control de '+v+' unidades y B lo '+(b>v?'supera':'iguala')+'. Se atribuye actividad catalítica en esta comparación solo cuando aumenta el producto en el mismo tiempo.';
  return [prompt,enzymes,t,exp,['Comprueba si únicamente A supera el control.','Verifica si el aumento aparece solo con B.','Para aceptar ambas deben aumentar las dos mediciones.','Para descartar ambas ninguna debe superar el control.']];
 }
 const len=48+Math.floor(n/4),diff=[0,2].includes(t),color=[1,2].includes(t);
 const prompt=(exam?'Un herbario compara flores de dos ejemplares. ':'Dos plantas tienen hojas maduras. ')+'En un tramo de ADN de '+len+' posiciones se cuentan '+(diff?len-2:len)+' coincidencias. El color anotado es '+(exam?'rojo y '+(color?'blanco':'rojo'):'verde y '+(color?'amarillo':'verde'))+'. ¿Qué resumen se limita a los datos observados?';
 return [prompt,evidence,t,(diff?'Faltan dos coincidencias en el tramo.':'Coinciden todas las posiciones del tramo.')+(color?' Se registran dos colores.':' Se repite el color.')+' La comparación no establece que la secuencia determine el color.', ['Esta opción exige una diferencia local y un mismo color.','Se requeriría coincidencia completa del tramo y dos colores.','Esta opción requiere diferencias en los dos registros.','Ambas observaciones tendrían que coincidir.']];
}
export function inspectBM(q){
 const s=q.prompt;
 let rule;
 if(s.includes('componente')||s.includes('mg de')){
  const a=[...s.matchAll(/(\d+) mg de (\p{L}+)/gu)].sort((x,y)=>Number(x[1])-Number(y[1]));
  assert.equal(a.length,2);assert.notEqual(a[0][1],a[1][1]);
  const focus=a[s.includes('menor masa')?0:1][2];
  rule=[[/glucógeno/,/animal/],[/almidón/,/vegetal/],[/fosfolípidos/,/bicapa/],[/triglicéridos/,/neutros/]].find(([r])=>r.test(focus))[1];
 }else if(s.includes('sin proteína')){
  const [c,a,b]=s.match(/\d+/g).map(Number);
  rule=a>c?(b>c?/^Ambas/:/^Solo A/):(b>c?/^Solo B/:/^Ninguna/);
 }else{
  const [m,n]=s.match(/\d+/g).map(Number);
  const [,a,b]=s.match(/anotado es (\w+) y (\w+)/);
  rule=m===n?(a===b?/^Coinciden/:/^Los tramos coinciden/):(a===b?/^Los tramos difieren/:/^Difieren/);
 }
 const matches=q.options.filter(x=>rule.test(x));assert.equal(matches.length,1,q.id);
 assert.equal(q.options[q.correct],matches[0]);assert.equal(new Set(q.options).size,4);
 assert.equal(new Set(q.optionExplanations).size,4);assert.equal(q.optionExplanations[q.correct],q.explanation);
 return matches[0];
}
export function preflightBM(){
 const all=levels.flatMap((level,k)=>Array.from({length:56},(_,i)=>{
  const [prompt,raw,answer,explanation,why]=task(k,i);
  const rotation=(Math.floor(i/3)+2*k)%4;
  const options=raw.slice(rotation).concat(raw.slice(0,rotation)),correct=options.indexOf(raw[answer]);
  const bankRole=i<50?'estudio':'simulacro',objective='BM-0'+(k+1);
  return {id:'adm-bm-'+bankRole+'-'+level+'-'+(i%50+1),level,area:'naturales',topic:'Biología',subtopic:scope,bankRole,objective,prompt,options,correct,explanation,optionExplanations:options.map(s=>s===raw[answer]?explanation:why[raw.indexOf(s)]+' '+explanation),familyId:objective+'-'+['reservas','proteínas','secuencia'][k],source:'Guía PRE-U UNAH 2026 · Biología · p. impresa 7 · creación propia'};
 }));
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 assert.equal(auditIdentities(all).distinctStimuli,168);
 for(const q of all){assert(!prior.has(stimulusKey(q)),q.id);inspectBM(q)}
 return all;
}
