import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'],scope='Independencia';
const stages=[
 ['Guatemala acuerda la independencia','15 de septiembre de 1821'],
 ['Gracias recibe los pliegos','22 de septiembre de 1821'],
 ['Comayagua recibe los pliegos','28 de septiembre de 1821'],
 ['se declara la independencia absoluta de México','1 de julio de 1823'],
 ['se promulga la Constitución federal','22 de noviembre de 1824'],
 ['Tegucigalpa recibe la comunicación','28 de septiembre de 1821']
];
function chronology(i){
 const [event,date]=stages[i%6],day=16+Math.floor(i/6);
 const when=i%6===4?1824:i%6===3?1823:1821;
 const m=when===1821?'septiembre':when===1823?'julio':'noviembre';
 const action=['se abre una sesión local','se copia una circular','se envía una consulta','se firma una petición','se reúne la comisión','se lee un oficio','se cierra el libro de actas','se registra un envío','se publica un aviso'][day-16];
 const interval=day-parseInt(date);
 const options=['El hecho histórico es anterior.','El registro simulado es anterior.','Ambos corresponden al mismo día.','Falta el mes de uno de los registros.'];
 const correct=interval>0?0:interval<0?1:2;
 return ['Línea de tiempo. El '+date+' '+event+'. En una ficha simulada, el '+day+' de '+m+' de '+when+' '+action+'. ¿Qué relación cronológica se verifica?',options,correct,'Mes y año coinciden. El hecho está fechado el día '+parseInt(date)+' y la ficha el '+day+'. '+options[correct]];
}
const clues=[
 ['elegir representantes provinciales','designar diputados para deliberar','preparar la reunión de delegados','nombrar voceros de las provincias','convocar elecciones de diputados','enviar delegados al congreso'],
 ['dejar de depender de México','deshacer el vínculo con el Imperio mexicano','declarar la separación de México','afirmar la independencia frente a México','rechazar la subordinación a México','romper la unión política con México'],
 ['establecer los poderes de la Federación','promulgar la constitución de la república federal','dar reglas constitucionales al gobierno federal','definir el orden constitucional federal','regular las autoridades de la Federación en la constitución','organizar constitucionalmente el régimen federal'],
 ['confirmar la llegada del pliego al cabildo','anotar que el ayuntamiento recibió el acta','dejar constancia del recibo de la copia','registrar la entrega del documento en la villa','acusar recibo de la comunicación en la alcaldía','asentar la recepción del oficio en el municipio']
];
const docs=['Convocatoria provincial de 1821','Declaración absoluta de 1823','Constitución federal de 1824','Registro local de recepción de 1821'];
function documents(i){
 const a=i%4,b=i===31?0:i===43?2:(a+1+Math.floor(i/4)%3)%4,x=clues[a][Math.floor(i/12)],y=clues[b][(i+3+Math.floor(i/12))%6];
 const order=i%3===0?[y,x]:[x,y];
 const options=docs.map((d,j)=>d+' y '+docs[(j+b-a+4)%4]);
 const reversed=i%3===0;
 if(reversed)options.splice(0,4,...docs.map((d,j)=>d+' y '+docs[(j+a-b+4)%4]));
 return ['Dos descripciones de archivo. I propone '+order[0]+'. II busca '+order[1]+'. ¿Qué documentos corresponden a I y II, en ese orden?',options,reversed?b:a,'Para '+x+' corresponde «'+docs[a]+'». Para '+y+' corresponde «'+docs[b]+'». Respeta el orden de las dos fichas.'];
}
const works=['la ruta de correos','el archivo de la asamblea','el camino real','el paso fluvial','la biblioteca de la capital','la posta de montaña','la comisión de caminos','la imprenta pública','la aduana del puerto'];
const verdicts=['Ambos requisitos se cumplieron.','Solo se cumplió la entrega de materiales.','Solo se cumplió el acuerdo político.','Quedaron pendientes ambos requisitos.'];
function inference(i){
 const d=8+Math.floor(i/3),a=d+(i%3)-1,b=d+Math.floor(i/3)%3-1;
 const correct=(a>d?2:0)+(b>d?1:0);
 const note='Caso ficticio del período federal sobre '+works[i%9]+'. Para iniciar el día '+d+' de mayo se requerían dos condiciones, válidas incluso si se cumplían ese mismo día. ';
 const u='El inventario registra la entrega completa el día '+a+'. ',v='El acta fecha el acuerdo entre los estados el día '+b+'. ';
 return [note+(i%2?u+v:v+u)+'¿Qué balance permiten las dos fuentes al cierre del día previsto?',verdicts,correct,'Compara cada fecha con el día '+d+', incluido en el plazo. Materiales el '+a+' y acuerdo el '+b+'. '+verdicts[correct]+' Esto no acredita el inicio efectivo de la obra.'];
}
function reserve(k,j){
 if(k===0){
  const a=[0,1,2,5][j],b=[1,2,5,0][j],first=stages[a],other=stages[b];
  const days=parseInt(other[1])-parseInt(first[1]);
  const answers=['Primero el suceso I.','Primero el suceso II.','Coinciden en fecha.','Pertenecen a años diferentes.'];
  return ['En un catálogo se anotó I: '+first[0]+' ('+first[1]+'). II: '+other[0]+' ('+other[1]+'). ¿Qué se puede afirmar al ordenar las anotaciones?',answers,days===0?2:days>0?0:1,'Durante septiembre de 1821, I corresponde al día '+parseInt(first[1])+' y II al '+parseInt(other[1])+'. '+answers[days===0?2:days>0?0:1]];
 }
 if(k===1){
  const labels=['solicitar el nombramiento de diputados','romper el vínculo de dependencia respecto de México','aprobar un régimen constitucional para la Federación','certificar que un cabildo recibió el pliego'];
  return ['Una exposición confunde «'+docs[(j+1)%4]+'» con «'+docs[j]+'». ¿Qué función justifica conservar únicamente el segundo rótulo?',labels,j,'El segundo rótulo corresponde a '+docs[j]+'. Su función es '+labels[j]+'. El primero sirve para '+labels[(j+1)%4]+'.'];
 }
 const a=j<2?'llegó todo el material':'quedaron envíos sin entregar',b=j%2?'las partes no firmaron el convenio':'se firmó el convenio';
 return ['Una crónica ficticia atribuye la suspensión de '+works[j]+' únicamente al transporte. Al vencer el plazo, '+a+' y '+b+'. ¿Qué afirmación se sostiene sobre los dos requisitos?',verdicts,j,'El informe indica que '+a+' y '+b+'. '+verdicts[j]+' La coincidencia temporal no prueba una causa única.'];
}
// Reconstruct the answer from the visible evidence, independent of key and order.
export function solveIH(prompt){
 if(prompt.startsWith('En un catálogo')){
  const [x,y]=[...prompt.matchAll(/\((\d+) de septiembre/g)].map(m=>+m[1]);assert(x&&y);
  return x===y?'Coinciden en fecha.':x>y?'Primero el suceso II.':'Primero el suceso I.';
 }
 if(prompt.startsWith('Una exposición')){
  const label=prompt.split('con «')[1].split('»')[0];
  if(label.startsWith('Registro'))return 'certificar que un cabildo recibió el pliego';
  if(label.includes('1823'))return 'romper el vínculo de dependencia respecto de México';
  if(label.includes('1824'))return 'aprobar un régimen constitucional para la Federación';
  assert(label.startsWith('Convocatoria'));return 'solicitar el nombramiento de diputados';
 }
 if(prompt.startsWith('Una crónica')){
  if(prompt.includes('sin entregar'))return prompt.includes('no firmaron')?'Quedaron pendientes ambos requisitos.':'Solo se cumplió el acuerdo político.';
  return prompt.includes('no firmaron')?'Solo se cumplió la entrega de materiales.':'Ambos requisitos se cumplieron.';
 }
 if(prompt.startsWith('Línea')){
  const [a,b]=[...prompt.matchAll(/el (\d+) de /gi)].map(m=>+m[1]);
  assert(a&&b);
  return a===b?'Ambos corresponden al mismo día.':a<b?'El hecho histórico es anterior.':'El registro simulado es anterior.';
 }
 if(prompt.startsWith('Dos')){
  const [,first,second]=prompt.match(/I propone (.*?)\. II busca (.*?)\./);
  return [first,second].map(x=>{
   const matches=[[/representantes|diputados|delegados|voceros/,'Convocatoria provincial de 1821'],[/México|mexicano/,'Declaración absoluta de 1823'],[/federal|Federación/,'Constitución federal de 1824'],[/cabildo|ayuntamiento|recibo|villa|municipio/,'Registro local de recepción de 1821']].filter(([re])=>re.test(x));
   assert.equal(matches.length,1,x);return matches[0][1];
  }).join(' y ');
 }
 const due=+prompt.match(/iniciar el día (\d+)/)[1];
 const material=+prompt.match(/completa el día (\d+)/)[1]<=due;
 const agreement=+prompt.match(/estados el día (\d+)/)[1]<=due;
 if(material)return agreement?'Ambos requisitos se cumplieron.':'Solo se cumplió la entrega de materiales.';
 return agreement?'Solo se cumplió el acuerdo político.':'Quedaron pendientes ambos requisitos.';
}
export function inspectIH(q){
 const answer=solveIH(q.prompt);
 assert.equal(q.options[q.correct],answer,q.id);
 assert.equal(new Set(q.options).size,4);
 assert.equal(new Set(q.optionExplanations).size,4);
 assert.equal(q.optionExplanations[q.correct],q.explanation);
 return answer;
}
export function preflightIH(){
 const all=levels.flatMap((level,k)=>Array.from({length:54},(_,i)=>{
  const [prompt,raw,key,explanation]=i<50?[chronology,documents,inference][k](i):reserve(k,i-50);
  const rotation=(i+Math.floor(i/4)+2*k)%4;
  const options=raw.slice(rotation).concat(raw.slice(0,rotation)),correct=options.indexOf(raw[key]);
  const bankRole=i<50?'estudio':'simulacro',objective='IH-0'+(k+1);
  return {id:'adm-ih-'+bankRole+'-'+level+'-'+(i%50+1),level,area:'sociales',topic:'Historia de Honduras',subtopic:scope,bankRole,objective,prompt,options,correct,explanation,optionExplanations:options.map((s,j)=>j===correct?explanation:'Revisa «'+s+'». '+explanation),familyId:objective+'-'+['fechas','documentos','requisitos'][k],source:'Guía PRE-U UNAH 2026 · Historia de Honduras, p. impresa 10'};
 }));
 const pairs=all.filter(q=>q.prompt.startsWith('Dos descripciones')).map(q=>q.prompt.match(/I propone (.*?)\. II busca (.*?)\./).slice(1).sort().join('|'));
 assert.equal(new Set(pairs).size,50,'Una permutación no crea una tarea documental nueva');
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 assert.equal(auditIdentities(all).distinctStimuli,162);
 for(const q of all){assert(!prior.has(stimulusKey(q)),q.id);inspectIH(q)}
 return all;
}
