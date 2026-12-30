import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'];
function task(k,i){
 const exam=i>=50,b=2+i%6,t=2+Math.floor(i/6)%3,a=2+Math.floor(i/18),n=2+i;
 const prompt=[
  'Hay '+n+' mosaicos cuadrados iguales, cada uno de '+b+' filas y '+b+' columnas de piezas. ¿Cuántas piezas hay en total?',
  'Cada una de '+n+' fichas abre '+b+' rutas por etapa. Hay '+a+' etapas de ida y '+t+' de vuelta. Si cada ruta vuelve a ramificarse en cada etapa, ¿cuántos recorridos completos hay entre todas las fichas?',
  'Una caja contiene '+n+' paquetes. Cada paquete reúne '+a+' bloques de código consecutivos con '+t+' posiciones por bloque. Cada posición admite '+b+' símbolos y el primer símbolo del código está fijado. ¿Cuántos pares de paquete y código son posibles?'
 ][k];
 const exp=[2,a+t,a*t-1][k],unit=b**exp,answer=n*unit;
 const reason=['Cada mosaico tiene tantas piezas como el cuadrado del lado en piezas.','Las etapas se encadenan y los exponentes se suman, '+a+' + '+t+' = '+exp+'.','Hay '+a+' × '+t+' posiciones y una está fijada. Quedan '+exp+' decisiones independientes.'][k]+' El producto de '+exp+' factores iguales a '+b+' es '+unit+'. En total, '+n+' × '+unit+' = '+answer+'.';
 const raw=[answer,unit,answer/b,answer*b].map(String);
 if(n===b)raw[2]=String(answer+1);
 const pos=(i+Math.floor(i/4)+k)%4,options=raw.slice(pos).concat(raw.slice(0,pos));
 const wrong=['','Solo cuentas una unidad.',n===b?'Añades una posibilidad que no existe.':'Omites un factor de la base.','Multiplicas por la base una vez de más.'];
 const level=levels[k],bankRole=exam?'simulacro':'estudio',objective='PT-0'+(k+1);
 return {id:'adm-pt-'+bankRole+'-'+level+'-'+(i%50+1),level,area:'matematicas',topic:'Aritmética',subtopic:'Potencias',bankRole,objective,prompt,options,correct:options.indexOf(raw[0]),explanation:reason,optionExplanations:options.map(x=>(wrong[raw.indexOf(x)]+' '+reason).trim()),familyId:objective+'-'+['cuadrado','ramificación','códigos'][k],source:'PHUMA-UNAH-2026 · p. física 7 · operaciones con números reales, adaptación'};
}
export function inspectPT(q){
 const nums=q.prompt.match(/\d+/g).map(Number),[n,x,y,z]=nums;
 const k=q.prompt.startsWith('Hay ')?0:q.prompt.includes('fichas')?1:2;
 assert.equal(q.level,levels[k]);assert.equal(q.objective,'PT-0'+(k+1));
 const factors=k===0?[x,y]:k===1?[...Array(y).fill(x),...Array(z).fill(x)]:Array.from({length:x},()=>Array(y).fill(z)).flat().slice(1);
 const expected=String(factors.reduce((r,b)=>r*b,n));
 assert.equal(new Set(q.options).size,4);assert.equal(q.options[q.correct],expected);assert(q.explanation.endsWith('= '+expected+'.'));
 return expected;
}
export function preflightPT(){
 const all=levels.flatMap((_,k)=>Array.from({length:55},(_,i)=>task(k,i)));
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 assert.equal(auditIdentities(all).distinctStimuli,165);
 for(const q of all){assert(!prior.has(stimulusKey(q)));inspectPT(q)}
 return all;
}
