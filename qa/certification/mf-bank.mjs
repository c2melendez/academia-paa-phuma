import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'];
// Cada fila conserva agente, objeto y destinatario al modificar la construcción.
const frames=`tutora|explic|la consigna|al curso
editora|envi|el borrador|al autor
ingeniera|mostr|los planos|al contratista
secretaria|entreg|las actas|al consejo
alcaldesa|present|el presupuesto|al pleno
investigadora|comunic|los hallazgos|al equipo
directora|anunci|la apertura|al público
maestra|narr|el cuento|al grupo
periodista|relat|los hechos|al editor
artista|dedic|la obra|al maestro
bibliotecaria|prest|los libros|al lector
médica|explic|el tratamiento|al paciente
guía|indic|la ruta|al viajero
coordinadora|asign|las tareas|al personal
arquitecta|enseñ|la maqueta|al cliente`.split('\n').map(x=>x.split('|'));
const roles=['Sujeto','Núcleo verbal','Complemento directo','Complemento indirecto'];
const clues=['concuerda con el verbo y designa a quien realiza la acción','expresa la acción y lleva la flexión de persona y número','designa lo que se comunica, muestra o transfiere','identifica al destinatario y admite la sustitución por «le»'];
const forms=['tercera persona singular','tercera persona plural','primera persona singular','primera persona plural'];
const cap=s=>s[0].toUpperCase()+s.slice(1);
function make(k,h,j){
 const [noun,stem,obj,to]=frames[j],plural=h%2===1,agent=plural?'las '+noun+'s':'la '+noun;
 const verb=stem+(plural?'aron':'ó');
 if(k===0){
  const subject=[agent,agent,'yo','nosotras'][h];
  const options=[stem+'ó',stem+'aron',stem.replace(/c$/,'qu').replace(/g$/,'gu')+'é',stem+'amos'];
  return [cap(subject)+' ___ '+obj+' '+to+' ayer. ¿Qué forma en pretérito perfecto simple concuerda con el sujeto?',options,forms.map(f=>'corresponde a la '+f)];
 }
 const phrase=k===1?[cap(agent),verb,obj,to]:[agent+' que '+(plural?'llegaron':'llegó')+' temprano',verb,obj,cap(to)];
 const sentence=k===1?phrase.join(' '):phrase[3]+' le '+verb+' '+obj+' '+phrase[0];
 return [sentence+'. ¿Qué función cumple «'+phrase[h]+'» en la oración principal?',roles,clues];
}
// Reconstrucción a partir del enunciado visible, sin conocer el índice de la respuesta.
function resolve(prompt){
 const [text,question]=prompt.split('. ¿');
 if(text.includes('___')){
  const start=text.split(' ')[0],tail={La:'ó',Las:'aron',Yo:'é',Nosotras:'amos'}[start];
  assert(tail);return o=>o.endsWith(tail);
 }
 const fragment=question.match(/«(.+?)»/)[1];
 assert(text.includes(fragment));
 const key=/^al /i.test(fragment)?'Complemento indirecto':!fragment.includes(' ')?'Núcleo verbal':fragment.includes(' que ')||text.startsWith(fragment+' ')?'Sujeto':'Complemento directo';
 return o=>o===key;
}
export function inspectMF(q){
 const matches=q.options.filter(resolve(q.prompt));assert.equal(matches.length,1,q.prompt);
 const key=matches[0];assert.equal(new Set(q.options).size,4);
 assert.equal(q.options[q.correct],key);assert(q.explanation.startsWith(key+'. '));
 assert.equal(q.optionExplanations[q.correct],q.explanation);return key;
}
export function preflightMF(){
 const all=levels.flatMap((level,k)=>Array.from({length:59},(_,i)=>{
 const bankRole=i<50?'estudio':'simulacro',objective='MF-0'+(k+1),h=i%4,j=Math.floor(i/4);
 const [prompt,opts,notes]=make(k,h,j),key=opts[h],n=(j+2*h)%4,options=opts.slice(n).concat(opts.slice(0,n));
 const explanation=key+'. '+(k===0?'El sujeto «'+prompt.split(' ___')[0]+'» exige la '+forms[h]+' del verbo.':'El segmento «'+prompt.match(/«(.+?)»/)[1]+'» '+notes[h]+'.');
 return {id:'adm-mf-'+bankRole+'-'+level+'-'+(i%50+1),level,area:'espanol',topic:'Gramática y semántica',subtopic:'Morfosintaxis',bankRole,objective,prompt,options,correct:options.indexOf(key),explanation,optionExplanations:options.map(o=>o===key?explanation:'«'+o+'» '+(k===0?notes[opts.indexOf(o)]+'.':'designa un elemento que '+notes[opts.indexOf(o)]+'.')+' '+explanation),familyId:objective+'-'+h,source:'PHUMA-UNAH-2026 · p. física 6 · composición morfosintáctica'};
 }));
 assert.equal(auditIdentities(all).distinctStimuli,177);
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 for(const q of all){assert(!prior.has(stimulusKey(q)));inspectMF(q)}
 return all;
}
