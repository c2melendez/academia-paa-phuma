import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'];
function task(k,i){
 const exam=i>=50,u=2+i%8,v=u+1+u*(Math.floor(i/8)%2),d=2+Math.floor(i/16),a=u*d,b=v*d;
 const cycle=a*b/d,deadline=cycle+1+i%3;
 const prompt=[
  'Se cortan dos cintas de '+a+' y '+b+' cm en trozos iguales de longitud entera máxima sin desperdicio. ¿Cuántos centímetros mide cada trozo?',
  'Dos repartidores vuelven al almacén cada '+a+' y '+b+' días. Hoy coinciden. ¿Dentro de cuántos días se encontrarán allí por primera vez después de hoy?',
  'Dos fuentes se encienden juntas en el minuto cero y repiten cada '+a+' y '+b+' minutos. Si la plaza abre en el minuto '+deadline+', ¿en qué minuto desde el inicio se observará el primer encendido simultáneo tras abrir?'
 ][k];
 const answer=[d,cycle,2*cycle][k];
 const reason=a+' = '+d+' × '+u+' y '+b+' = '+d+' × '+v+'. Los factores '+u+' y '+v+' son coprimos, así que el MCD es '+d+'. '+[
  'La longitud debe dividir ambas medidas. La mayor posible es el MCD = '+d+'.',
  'La primera coincidencia positiva es el MCM = '+a+' × '+b+' ÷ '+d+' = '+cycle+'.',
  'El MCM es '+a+' × '+b+' ÷ '+d+' = '+cycle+'. La primera repetición ocurre antes de abrir en el minuto '+deadline+'. La siguiente ocurre en el minuto 2 × '+cycle+' = '+answer+'.'
 ][k];
 const raw=[answer,...[[1,a,b],[d,b,cycle*2],[cycle,deadline,3*cycle]][k]].map(String);
 const pos=(i+Math.floor(i/4)+k)%4,options=raw.slice(pos).concat(raw.slice(0,pos));
 const wrong=['',...[
 ['Un centímetro sirve, pero admite ampliación.','La primera medida no divide la segunda.','La segunda medida supera la primera.'],
 ['Calculaste el divisor común.','Solo consideraste el segundo recorrido.','Esperaste dos coincidencias.'],
 ['La plaza aún está cerrada.','La apertura no coincide con el encendido.','Saltaste un encendido visible.']
 ][k]];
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
