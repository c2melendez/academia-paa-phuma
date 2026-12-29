import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
import {digest} from './incremental-index.mjs';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {solveIN} from './in-oracle.mjs';
export const scope='Inferencias',levels=['basico','intermedio','avanzado'];
const lines=name=>readFileSync(new URL(name,import.meta.url),'utf8').trim().split('\n').map(x=>x.split('|'));
const perm=(a,k)=>a.slice().sort((x,y)=>digest([k,x]).localeCompare(digest([k,y])));
function make(id,level,bankRole,n,prompt,raw,answer,reason){
 const options=perm(raw,id),correct=options.indexOf(answer);
 const explanation=reason+' Por eso, la respuesta es «'+answer+'».';
 const optionExplanations=options.map(o=>o===answer?explanation:'«'+o+'» no se deduce de los indicios. '+explanation);
 return {id,area:'espanol',topic:'Comprensión lectora',subtopic:scope,level,bankRole,objective:'IN-0'+n,prompt,options,correct,explanation,optionExplanations};
}
export function inferenceBank(){
 const prior=BANK.filter(q=>q.subtopic===scope);
 const cases=lines('in-cases.txt');
 assert.equal(prior.length,21);
 const all=prior.map((q,i)=>{
  const [n,cue,...raw]=cases[i];
  const prompt=(q.passage??q.prompt).split('¿')[0].trim()+' '+(i===2?'¿Qué intención se infiere de la convocatoria?':i===4?'¿Por qué podría cambiar el resultado en otra temporada?':i===3?'¿Qué límite impide atribuir el cambio al club?':q.prompt.includes('¿')?'¿'+q.prompt.split('¿').at(-1):'¿Qué se puede inferir?');
  assert.ok(prompt.includes(cue));
  return make(q.id,q.level,'estudio',n,prompt,raw,raw[0],solveIN(prompt,raw).reason);
 });
 for(const [i,[theme,...raw]] of lines('in-contexts.txt').entries()){
  const family=Math.floor(i/13),level=levels[Math.floor(i/52)],role=[1,7,11,15,21,27,32,42,49].includes(i%52)?'simulacro':'estudio';
  const id='in-'+role+'-'+level+'-'+(i+1);
  const [a,b,c,d]=[0,4,5].includes(family)?raw:perm(raw,theme);
  const mark=x=>'«'+x+'»', [A,B,C,D]=[a,b,c,d].map(mark);
  const facts=(...v)=>perm(v,id+'-facts').join('. ')+'. ';
  const list=perm(raw,id+'-list').map(mark).join(', ');
  const flip=i%2===0;
  const [n,body,key,reason]=[
   [2,facts('Para '+D+' hace falta '+B,'Antes de '+B+' hay que '+C,'Para '+C+' hace falta '+A)+(flip?'¿Qué paso debe preceder a todos los demás?':'¿Qué paso depende de haber completado los otros tres?'),flip?a:d,'La dependencia va de '+A+' a '+C+', después a '+B+' y finalmente a '+D+'.'],
   [1,'En la mesa había cuatro objetos: '+list+'. '+facts('Se guardó '+B,'Se prestó '+C,'Quedaron dos en la mesa, entre ellos '+A)+'¿Qué otro objeto quedó?',d,'Al retirar '+B+' y '+C+' quedan '+A+' y otro objeto.'],
   [1,facts(A+' apareció antes que '+B,C+' apareció después de '+B,D+' apareció después de '+C)+(flip?'¿Qué nombre apareció en segundo lugar?':'¿Qué nombre apareció en tercer lugar?'),flip?b:c,'Los tres indicios dan el orden '+[A,B,C,D].join(' → ')+'.'],
   [3,'Las secciones son '+list+'. '+facts('La ficha roja está en '+B,'La ficha verde no está en '+A,'La ficha azul está en '+D)+'Hay una ficha por sección. ¿Dónde debe estar la verde?',c,'La roja y la azul ocupan '+B+' y '+D+'. Entre las dos restantes se descarta '+A+'.'],
   [2,facts('Solo se permite '+A+' después de '+B,'Para '+B+' se exige '+C,'Se recomienda '+D+' sin exigirlo')+(flip?'¿Qué es obligatorio incluso antes de cumplir el requisito inmediato de '+A+'?':'¿Qué podría omitirse sin incumplir esas reglas al '+A+'?'),flip?c:d,'La cadena obligatoria empieza por '+C+' y sigue por '+B+'. La recomendación '+D+' queda fuera.'],
   [2,facts('La etapa '+B+' sigue inmediatamente a '+A,'La etapa '+D+' sigue inmediatamente a '+C,'La etapa '+B+' termina antes de '+C)+'Son cuatro etapas consecutivas. '+(flip?'Si acaba de terminar la segunda, ¿cuál comienza?':'Si comienza la tercera, ¿cuál acaba de terminar?'),flip?c:b,'Los dos pares son consecutivos y '+B+' precede a '+C+'. El enlace entre pares determina la transición.'],
   [1,'Se consultó a cuatro grupos: '+list+'. '+facts('Solo dos respondieron por teléfono, entre ellos '+A,'El grupo '+B+' respondió por carta','El grupo '+D+' respondió en persona')+'Cada grupo usó un solo medio. ¿Qué grupo compartió el medio de '+A+'?',c,'La carta y la entrevista excluyen a '+B+' y '+D+'. Se necesitan dos respuestas telefónicas.'],
   [3,'Se estudia la posible influencia de cuatro medidas: '+list+'. '+facts('El primer aumento precedió a la decisión de '+D,'Se descartó '+A+' sin llegar a aplicarlo','La decisión de '+B+' se tomó tras ese primer aumento','Se optó por '+C+' antes del aumento y se puso en práctica de inmediato')+'¿Qué medida pudo contribuir al primer aumento sin que se haya probado su efecto?',c,'Solo '+C+' se aplicó a tiempo. La precedencia permite considerar una causa, pero no la demuestra.'],
   [3,'El universo incluye '+list+'. '+facts('El marco inicial excluyó al grupo '+D,'Se recibió al menos una respuesta de cada grupo incluido salvo '+B,'En la segunda ronda se añadió a '+D+' y se obtuvieron sus respuestas')+'No hubo más consultas. ¿De qué grupo siguen faltando datos directos?',b,'El grupo excluido al principio se incorporó. La segunda ronda no resuelve la falta de respuesta de '+B+'.'],
   [1,'El registro comprende '+list+'. '+facts('Antes se contaban las cuatro categorías','La nueva regla excluye '+C+' y '+A,'El informe final recuperó '+C+' y mantuvo el resto sin cambios')+'Si nada cambia en la realidad, ¿qué categoría explica una posible reducción frente al registro inicial?',a,'Se revierten las exclusiones solo en parte. '+C+' vuelve al recuento y '+A+' queda fuera.'],
   [2,'Se investigan '+list+'. El equipo de referencia no cambió. '+facts('El equipo uno incorporó '+A+' y '+B,'El equipo dos incorporó '+B+' y '+C,'El equipo tres adoptó solo '+D)+'Solo mejoraron los equipos uno y dos. ¿Qué factor compartido merece estudiarse sin atribuirle todavía el efecto?',b,'La intersección de las dos intervenciones favorables es '+B+'. Se necesitaría aislarla para establecer causalidad.'],
   [3,'Se contrastan cuatro aspectos: '+list+'. '+facts('La crónica y el diario coinciden solo en '+A+' y '+C,'El diario y el acta coinciden solo en '+B+' y '+C,'La copia posterior reproduce la crónica')+'¿En qué aspecto coinciden las tres fuentes originales, sin contar dos veces la copia?',c,'El diario conecta ambas comparaciones. Solo '+C+' aparece en las dos coincidencias.']
  ][family];
  all.push(make(id,level,role,n,'Informe sobre '+theme+'. '+body,raw,key,reason));
 }
 return all;
}
export function inspectIN(q){
 const s=solveIN(q.prompt,[...q.options].reverse());
 assert.equal(s.answer,q.options[q.correct],q.id);
 assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);
 assert.equal(new Set(q.optionExplanations).size,4,q.id);
 assert.equal(q.explanation,q.optionExplanations[q.correct]);
 return s;
}
export function preflightIN(all=inferenceBank()){
 const ids=new Set(all.map(q=>q.id));
 assert.equal(ids.size,177);assert.equal(all.length,177);
 const original=[...BANK,...GAME_BANK].filter(x=>!ids.has(x.id));
 const inventory=new Set(original.map(stimulusKey));
 assert.equal(auditIdentities(all).distinctStimuli,177);
 for(const q of all){
  assert.ok(!inventory.has(stimulusKey(q)),q.id);
  inspectIN(q);
 }
 for(const level of levels)for(const [role,count] of [['estudio',50],['simulacro',9]]){
  const rows=all.filter(q=>q.level===level&&q.bankRole===role);
  assert.equal(rows.length,count);
  assert.equal(new Set(rows.map(q=>q.objective)).size,3);
 }
 return all;
}
