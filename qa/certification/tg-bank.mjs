import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'];
const subtopic='Tablas y gráficas';
function task(k,index){
 const exam=index>=50,i=index+57*k;
 const a=32+i%13,b=9+Math.floor(i/13),c=20+(i*5)%17,d=10+i%7;
 const table='Biblioteca. Préstamos por día en una tabla de dos columnas (mañana, tarde). Lunes ('+a+', '+b+'). Martes ('+c+', '+d+'). ';
 const monday=a+b,tuesday=c+d;
 const prompt=table+['¿Cuántos préstamos hubo el lunes entre ambos turnos?',
  '¿Cuál es el saldo con signo del total del lunes menos el total del martes?',
  'Se corrige el registro. El lunes por la tarde hay dos préstamos menos y el martes por la mañana tres más. ¿Cuál es el saldo con signo del lunes menos el martes después del ajuste?'][k];
 const answer=[monday,monday-tuesday,monday-tuesday-5][k];
 const reason=['La fila del lunes reúne los dos turnos. '+a+' + '+b+' = '+monday+' préstamos.',
  'El lunes suma '+a+' + '+b+' = '+monday+' y el martes '+c+' + '+d+' = '+tuesday+'. En el orden pedido, '+monday+' − '+tuesday+' = '+answer+'.',
  'El lunes corregido suma '+a+' + '+b+' − 2 = '+(monday-2)+' y el martes '+c+' + '+d+' + 3 = '+(tuesday+3)+'. El saldo es '+(monday-2)+' − '+(tuesday+3)+' = '+answer+'.'][k];
 const choices=[answer,...(k===0?[a,b,a+c]:k===1?[answer+d,answer-b,answer+c]:[answer+5,answer+3,answer+2])];
 const wrong=k===0?['Solo cuenta la mañana.','Solo cuenta la tarde.','Suma las mañanas de dos días.']:k===1?['Falta restar la tarde del martes.','Falta sumar la tarde del lunes.','Falta restar la mañana del martes.']:['Usa ambos totales originales.','Olvida los tres préstamos añadidos al martes.','Falta descontar dos del lunes.'];
 const raw=choices.map(String),pos=(i+Math.floor(i/4))%4;
 const options=raw.slice(pos).concat(raw.slice(0,pos)),correct=options.indexOf(String(answer)),explanation=reason;
 const optionExplanations=options.map(v=>v===raw[0]?reason:wrong[raw.indexOf(v)-1]+' '+reason);
 const bankRole=exam?'simulacro':'estudio',level=levels[k],objective='TG-0'+(k+1);
 return {id:'adm-tg-'+bankRole+'-'+level+'-'+(index%50+1),level,area:'matematicas',topic:'Estadística y probabilidad',subtopic,bankRole,objective,prompt,options,correct,explanation,optionExplanations,familyId:objective+'-'+['total','saldo','ajuste'][k],source:'PHUMA-UNAH-2026 · páginas 7, 55, 56 y 59 · adaptación original'};
}
export function inspectTG(q){
 const match=q.prompt.match(/Lunes \((\d+), (\d+)\)\. Martes \((\d+), (\d+)\)/);
 assert(match);
 const [m,t,u,v]=match.slice(1).map(Number);
 const adjusted=q.prompt.includes('dos préstamos menos')&&q.prompt.includes('tres más');
 const total=q.prompt.includes('ambos turnos');
 assert.equal(q.level,levels[total?0:adjusted?2:1]);
 const answer=total?[m,t].reduce((a,b)=>a+b):((m-u)+(t-v))-(adjusted?2+3:0);
 const key=String(answer);
 assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);
 assert.deepEqual(q.options.filter(x=>Number(x)===answer),[key]);
 assert(q.explanation.includes(key));
 assert.equal(q.options[q.correct],key);
 assert.equal(q.optionExplanations[q.correct],q.explanation);
 assert.equal(new Set(q.optionExplanations).size,4);
 return key;
}
export function preflightTG(){
 const all=levels.flatMap((_,k)=>Array.from({length:57},(_,i)=>task(k,i)));
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 assert.equal(auditIdentities(all).distinctStimuli,171);
 for(const q of all){assert(!prior.has(stimulusKey(q)));inspectTG(q)}
 return all;
}
