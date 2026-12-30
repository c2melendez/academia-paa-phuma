import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'];
function task(k,i){
 const exam=i>=50,u=2+i%8,v=u+1+u*(Math.floor(i/8)%2),d=2+Math.floor(i/16),a=u*d,b=v*d;
 const cycle=a*b/d,elapsed=1+(3*i+Math.floor(i/4))%4,deadline=cycle*elapsed+1+i%3;
 const prompt=[
  'Se cortan dos cintas de '+a+' y '+b+' cm en trozos iguales de longitud entera máxima sin desperdicio. ¿Cuántos centímetros mide cada trozo?',
  'Dos repartidores vuelven al almacén cada '+a+' y '+b+' días. Hoy coinciden. ¿Dentro de cuántos días se encontrarán allí por primera vez después de hoy?',
  'Dos fuentes se encienden juntas en el minuto cero y repiten cada '+a+' y '+b+' minutos. Si la plaza abre en el minuto '+deadline+', ¿en qué minuto desde el inicio se observará el primer encendido simultáneo tras abrir?'
 ][k];
 const answer=[d,cycle,(elapsed+1)*cycle][k];
 const reason=a+' = '+d+' × '+u+' y '+b+' = '+d+' × '+v+'. Los factores '+u+' y '+v+' son coprimos, así que el MCD es '+d+'. '+[
  'La longitud debe dividir ambas medidas. La mayor posible es el MCD = '+d+'.',
  'La primera coincidencia positiva es el MCM = '+a+' × '+b+' ÷ '+d+' = '+cycle+'.',
  'El MCM es '+a+' × '+b+' ÷ '+d+' = '+cycle+'. En el minuto '+deadline+' ya han pasado '+elapsed+' ciclos completos. La siguiente coincidencia se da en '+(elapsed+1)+' × '+cycle+' = '+answer+'.'
 ][k];
 const pool=[
  [1,d-1,d-2,2*d,a,b,u+v],
  [d,b,a*b,2*cycle,cycle-d,cycle+d,3*cycle],
  [cycle,elapsed*cycle,deadline,deadline+cycle,(elapsed+2)*cycle,answer+a,answer-b]
 ][k].filter(n=>n>0&&n!==answer);
 const unique=[...new Set(pool)];
 const seed=(i*17+Math.floor(i/3)+k)%unique.length;
 const misses=unique.slice(seed).concat(unique.slice(0,seed)).slice(0,3);
 const raw=[answer,...misses].map(String);
 const pos=(i+Math.floor(i/4)+k)%4,options=raw.slice(pos).concat(raw.slice(0,pos));
 const wrong=['',...misses.map(n=>{
  if(!k)return a%n||b%n?n+' cm deja un resto de '+(a%n||b%n)+' cm en la cinta de '+(a%n?a:b)+' cm.':n+' cm divide ambas medidas, pero hay un divisor mayor.';
  if(k===2&&n<=deadline)return 'En el minuto '+n+' la plaza todavía no ha abierto.';
  if(n%a||n%b)return n+' no es múltiplo de '+(n%a?a:b)+'.';
  return n+' sí es una coincidencia, pero hay otra anterior que satisface la condición.';
 })];
 const level=levels[k],bankRole=exam?'simulacro':'estudio',objective='MC-0'+(k+1);
 return {id:'adm-mc-'+bankRole+'-'+level+'-'+(i%50+1),level,area:'matematicas',topic:'Aritmética',subtopic:'MCD y MCM',bankRole,objective,prompt,options,correct:options.indexOf(raw[0]),explanation:reason,optionExplanations:options.map(x=>(wrong[raw.indexOf(x)]+' '+reason).trim()),familyId:objective+'-'+['cintas','reparto','fuentes'][k],source:'PHUMA-UNAH-2026 · p. física 7 · operaciones con números reales, adaptación'};
}
export function inspectMC(q){
 const [a,b,t]=q.prompt.match(/\d+/g).map(Number);
 const k=q.prompt.startsWith('Se cortan')?0:q.prompt.startsWith('Dos repartidores')?1:2;
 assert.equal(q.level,levels[k]);assert.equal(q.objective,'MC-0'+(k+1));
 let n=k?(t??0)+1:Math.min(a,b);
 if(k){while(n%a||n%b)n++}else{while(a%n||b%n)n--}
 const expected=String(n);
 assert.equal(new Set(q.options).size,4);assert.equal(q.options[q.correct],expected);assert(q.explanation.endsWith('= '+expected+'.'));
 return expected;
}
export function preflightMC(){
 const all=levels.flatMap((_,k)=>Array.from({length:55},(_,i)=>task(k,i)));
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 assert.equal(auditIdentities(all).distinctStimuli,165);
 for(const q of all){assert(!prior.has(stimulusKey(q)));inspectMC(q)}
 return all;
}
