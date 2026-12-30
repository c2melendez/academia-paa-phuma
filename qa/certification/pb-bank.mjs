import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'];
const subtopic='Probabilidad';
function task(k,index){
 const exam=index>=50,i=index+[90,150,210][k];
 const a=3+(i*7)%16,b=a+2+Math.floor(i/16),c=2+(i*5)%7;
 const n=a+b+(k===1?c:0);
 const fav=k===0?a:k===1?b+c:a*b,possible=k===2?n*(n-1):n;
 const prompt=k===0?'Hay '+a+' tarjetas con luna y '+b+' con sol. Al sacar una al azar, ¿qué probabilidad hay de obtener luna?':
 k===1?'Una ruleta tiene sectores iguales, '+a+' verdes, '+b+' blancos y '+c+' negros. En un giro aleatorio, ¿cuál es la probabilidad de que no salga verde?':
 'En una caja hay '+a+' bolas lisas y '+b+' rayadas. Se extraen dos al azar sin reemplazo. ¿Qué probabilidad hay de sacar primero una lisa y luego una rayada?';
 const format=(x,y)=>{let u=x,v=y;while(v)[u,v]=[v,u%v];return (x/u)+'/'+(y/u)};
 const answer=format(fav,possible);
 const reason=k===0?'Cuenta las '+a+' lunas entre las '+n+' tarjetas igualmente probables.':
 k===1?'Suma los sectores sin verde. Hay '+b+' + '+c+' = '+fav+' de un total de '+n+'.':
 'Cada una de las '+a+' lisas puede ir seguida de cualquiera de las '+b+' rayadas. Hay '+fav+' pares favorables entre '+n+' × '+(n-1)+' = '+possible+' pares ordenados.';
 const explanation=reason+' La razón es '+fav+'/'+possible+', que en forma irreducible se escribe '+answer+'.';
 const alternatives=k===0?[[b,n,'Elegiste sol en vez de luna.'],[a,b,'Dividiste entre las tarjetas de sol, sin contar todas las tarjetas.'],[1,2,'Las dos figuras no están en igual cantidad.']]:
 k===1?[[a,n,'Contaste el evento verde.'],[b,n,'Faltan los sectores negros.'],[c,n,'Faltan los sectores blancos.']]:
 [[fav,n*n,'La segunda extracción tiene un objeto menos.'],[2*fav,possible,'Incluiste también el orden inverso.'],[a,n,'Falta exigir que la segunda sea rayada.']];
 const distractors=new Map([[answer,explanation]]);
 for(const [u,v,why] of alternatives){
  const option=format(Number(u),Number(v));
  if(!distractors.has(option))distractors.set(option,why+' '+explanation);
 }
 for(let j=1;distractors.size<4;j++){
  const option=format(fav-j,possible);
  if(!distractors.has(option))distractors.set(option,'El recuento omite '+j+' casos favorables. '+explanation);
 }
 const options=[...distractors.keys()];
 const shift=(i+Math.floor(i/4)+k)%4;
 options.push(...options.splice(0,shift));
 const correct=options.indexOf(answer);

 const optionExplanations=options.map(v=>distractors.get(v));
 const bankRole=exam?'simulacro':'estudio',level=levels[k],objective='PB-0'+(k+1);
 return {id:'adm-pb-'+bankRole+'-'+level+'-'+(index%50+1),level,area:'matematicas',topic:'Estadística y probabilidad',subtopic,bankRole,objective,prompt,options,correct,explanation,optionExplanations,familyId:objective+'-'+['simple','complemento','pares'][k],source:'PAA-CB-PRACTICA · páginas 23 y 32 · complemento · adaptación original'};
}
export function inspectPB(q){
 const [a,b,c]=q.prompt.match(/\d+/g).map(Number);
 const pair=q.prompt.includes('sin reemplazo'),opposite=q.prompt.includes('no salga verde');
 assert.equal(q.level==='avanzado',pair);assert.equal(q.level==='intermedio',opposite);
 const space=Array.from({length:a+b+(c??0)},(_,i)=>i);
 let total=0,fav=0;
 for(const x of space){
  if(pair){for(const y of space)if(x!==y){total++;if(x<a&&y>=a)fav++}}
  else {total++;if(opposite?x>=a:x<a)fav++}
 }
 const match=v=>{const [u,d]=v.split('/').map(Number);return d>0&&u*total===fav*d};
 assert.equal(new Set(q.options).size,4);
 const hits=q.options.filter(match);assert.equal(hits.length,1,q.id);
 const key=hits[0];
 assert(q.explanation.includes(fav+'/'+total)&&q.explanation.includes(key));
 assert.equal(q.options[q.correct],key);
 assert.equal(q.optionExplanations[q.correct],q.explanation);
 assert.equal(new Set(q.optionExplanations).size,4);
 return key;
}
export function preflightPB(){
 const all=levels.flatMap((_,k)=>Array.from({length:55},(_,i)=>task(k,i)));
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 assert.equal(auditIdentities(all).distinctStimuli,165);
 for(const q of all){assert(!prior.has(stimulusKey(q)));inspectPB(q)}
 return all;
}
