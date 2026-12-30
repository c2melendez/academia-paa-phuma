import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'],scope='Corrección';
const contexts=['el centro cultural','la cooperativa','el laboratorio','la redacción','el instituto','la oficina municipal','la asociación','la academia','el club','la fundación'];
const subjects=['la fecha de las reuniones','los datos del proyecto','el título de los artículos','las páginas del catálogo','la ruta de los autobuses','los horarios del curso','el costo de las entradas','las medidas del escenario','la dirección de las sedes','los teléfonos del local'];
const events=['encuentros','cambios','ensayos','concursos','desfiles','talleres','debates','acuerdos','viajes','torneos'];
const people=['Adela','Belén','Celia','Dora','Elsa','Fátima','Gabriela','Hilda','Irene','Jimena','Leticia','Miriam','Noelia','Pamela','Raquel','Sandra','Tatiana'];
const media=['retrato','guion','poema','dibujo','relato','ensayo','cuento','cuadro','informe'];
const capital=s=>s[0].toUpperCase()+s.slice(1);
function task(k,i){
 const exam=i>=50,n=exam?i-50:i,place=contexts[exam?9:Math.floor(n/10)],noun=subjects[n%10],event=events[(n*3)%10];
 if(k===0){
  const [article,head]=noun.split(' '),plural=article.endsWith('s');
  const forms=[['figura','figuran','figuro','figuramos'],['consta','constan','consto','constamos'],['se menciona','se mencionan','me menciono','nos mencionamos'],['se destaca','se destacan','me destaco','nos destacamos'],['se incluye','se incluyen','me incluyo','nos incluimos'],['aparece','aparecen','aparezco','aparecemos']];
  const verb=forms[exam?5:Math.floor(i/10)];
  const target=verb[+plural],opposite=verb[+!plural];
  const label=exam?'El anexo de '+place.replace(/^el /,''):'El boletín '+(place.startsWith('el ')?'del '+place.slice(3):'de '+place);
  const base=exam?'Una nota al pie incluye la oración «'+capital(noun)+' ___ en el resumen».':label+' incluye esta línea: «'+capital(noun)+' ___ en portada».';
  const options=[target,opposite,verb[2],verb[3]];
  const prompt=base+' ¿Qué forma en presente corresponde al sujeto citado?';
  return [prompt,options,'«'+head+'» es el núcleo en '+(plural?'plural':'singular')+'. La forma de tercera persona que concuerda es «'+target+'».',['El número de la forma verbal corresponde al complemento.','La primera persona singular introduce al redactor como sujeto.','La primera persona plural incluye al grupo que habla.']];
 }
 if(k===1){
  const count=3+n%13,aux=(n+Math.floor(n/10))%2===1;
  const a=exam?'hubo':'había',b=exam?'hubieron':'habían';
  const detail='En '+place+', '+(aux?'los delegados ___ previsto '+count+' '+event+' antes de la reunión.':'___ '+count+' '+event+' durante el mes.');
  if(exam&&aux){
   const prompt='El informe sobre '+event+' dice que los delegados ya los habían organizado cuando llegó un aviso. ¿Qué versión mantiene la anterioridad y el sujeto?';
   return [prompt,['Los delegados ya los habían organizado.','Los delegados ya los había organizado.','Los delegados los organizarán mañana.','La delegada ya los había organizado.'],'El auxiliar plural «habían» concuerda con los delegados. El pluscuamperfecto conserva la acción anterior al aviso.',['El auxiliar singular no concuerda con los delegados.','El futuro sitúa la acción después del aviso.','Un sujeto singular cambia el grupo responsable.']];
  }
  const prompt='Crónica de actividades. «'+detail+'» ¿Qué forma de haber completa el relato en '+(exam?'pretérito perfecto simple':'pretérito imperfecto')+' de indicativo?';
  return [prompt,[aux?b:a,aux?a:b,exam?'hay':'habíamos',exam?'habrá':'habías'],aux?'La acción de prever tiene sujeto plural y participio. Corresponde «habían previsto».':'El texto indica existencia de '+event+'. Se usa la tercera persona singular «'+a+'».',[aux?'El auxiliar debe concordar con el sujeto plural.':'El número de eventos no determina el número del impersonal.',exam?'El presente cambia el momento del relato.':'La primera persona plural carece de apoyo en la frase.',exam?'El futuro altera la referencia temporal.':'No hay un interlocutor como sujeto de la oración.']];
 }
 const a=people[i%17],b=people[(i%17+1+Math.floor(i/17))%17],title=media[Math.floor(i/7)],first=(i+Math.floor(i/7))%2===0;
 const owner=first?a:b,other=first?b:a;
 const detail=exam?'El crédito identifica como única autora a la '+(first?'remitente':'destinataria')+'.':(first?b:a)+' participó solo como lectora. La otra persona fue la única autora.';
 const stem=exam?a+' envió a '+b+' su '+title+'.':a+' le mostró a '+b+' su '+title+'.';
 const prompt=stem+' '+detail+' ¿Qué expresión sustituye «su '+title+'» sin ambigüedad ni cambios de autoría?';
 return [prompt,['el '+title+' de '+owner,'el '+title+' de '+other,'el '+title+' de ambas','el '+title+' sin autoría conocida'],owner+' es la autora según '+(exam?'el crédito':'el papel asignado a '+other)+'. Repetir el nombre aclara a quién remite «su».',['Se atribuye la obra a la otra persona.','La coautoría contradice la atribución individual.','La información permite identificar a la autora.']];
}
export function solveCO(prompt){
 if(prompt.includes('en presente')){
  const [,subject,verb]=prompt.match(/«(La|Las|El|Los) .*? ___ en (portada|el resumen)/);
  const root=verb==='el resumen'?'aparece':prompt.includes('centro cultural')?'figura':prompt.includes('cooperativa')?'consta':prompt.includes('laboratorio')?'se menciona':prompt.includes('redacción')?'se destaca':'se incluye';
  return root+(['Los','Las'].includes(subject)?'n':'');
 }
 if(prompt.includes('anterioridad'))return 'Los delegados ya los habían organizado.';
 if(prompt.includes('Crónica de actividades')){
  if(prompt.includes('previsto'))return 'habían';
  return prompt.includes('perfecto simple')?'hubo':'había';
 }
 const [,from,to,work]=prompt.match(/^([^ ]+) (?:le mostró|envió) a ([^ ]+) su ([^.]+)\./);
 let author;
 if(prompt.includes('el crédito')||prompt.includes('El crédito'))author=prompt.includes('remitente')?from:to;
 else{
  const reader=prompt.match(/\. ([^ ]+) participó solo/)[1];assert([from,to].includes(reader));
  author=reader===to?from:to;
 }
 return 'el '+work+' de '+author;
}
export function inspectCO(q){
 const expected=solveCO(q.prompt);
 assert.equal(q.options[q.correct],expected,q.id);
 assert.equal(new Set(q.options).size,4);
 assert.equal(new Set(q.optionExplanations).size,4);
 assert.equal(q.optionExplanations[q.correct],q.explanation);
 return expected;
}
export function preflightCO(){
 const all=levels.flatMap((level,k)=>Array.from({length:59},(_,i)=>{
  const [prompt,raw,explanation,why]=task(k,i);
  const rotation=(i+Math.floor(i/4)+2*k)%4;
  const options=raw.slice(rotation).concat(raw.slice(0,rotation)),correct=options.indexOf(raw[0]);
  const bankRole=i<50?'estudio':'simulacro',objective='CO-0'+(k+1);
  return {id:'adm-co-'+bankRole+'-'+level+'-'+(i%50+1),level,area:'espanol',topic:'Redacción',subtopic:scope,bankRole,objective,prompt,options,correct,explanation,optionExplanations:options.map(s=>s===raw[0]?explanation:why[raw.indexOf(s)-1]+' '+explanation),familyId:objective+'-'+['concordancia','haber','referencia'][k],source:'PHUMA-UNAH-2026 · corrección en textos · p. impresa 5 · creación propia'};
 }));
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 assert.equal(auditIdentities(all).distinctStimuli,177);
 for(const q of all){assert(!prior.has(stimulusKey(q)),q.id);inspectCO(q)}
 return all;
}
