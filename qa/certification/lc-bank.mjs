import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {digest} from './incremental-index.mjs';
import {solveLC} from './lc-oracle.mjs';
export const levels=['basico','intermedio','avanzado'],scope='Lectura crítica';
const projects='Cine de barrio|Tardes de ajedrez|Museo abierto|Teatro itinerante|Dibujo al aire libre|Club de robótica|Poesía en voz alta|Taller de cerámica|Orquesta juvenil|Senderos urbanos|Huertos en casa|Archivo oral|Radio escolar|Coro de familias|Memoria fotográfica|Feria del cacao|Café literario|Mural colectivo|Rutas en bicicleta|Cocina sin desperdicio|Jardines verticales|Barrio lector|Cometas de papel|Cuentos en el parque|Rescate de semillas|Cultura digital|Patinaje seguro|Aves de mi ciudad|Escuela de títeres|Fútbol inclusivo|Aula de montaña|Pintura sobre tela|Ciencia en la plaza|Tradición artesanal|Danza contemporánea|Carpintería básica|Taller de guion|Observación de estrellas|Lectura en braille|Gestión del agua|Reciclaje creativo|Corredores del valle|Laboratorio de sonido|Fotografía nocturna|Viaje al arrecife|Festival del maíz|Mapas comunitarios|Música de cámara|Cuadernos de viaje|Jornada de bordado|Museo del tren|Escultura en madera|Educación vial|Idiomas en pareja|Semillero de debate|Tertulia histórica|Noche de leyendas|Conservación del bosque|Taller de cómic'.split('|');
const shuffle=(a,k)=>a.slice().sort((x,y)=>digest([k,x]).localeCompare(digest([k,y])));
export function criticalBank(){
 const out=[];
 const reserve=readFileSync(new URL('./lc-reserva.txt',import.meta.url),'utf8').trim().split('\n');
 let cursor=0;
 const visuals=BANK.filter(q=>q.subtopic===scope&&q.id.startsWith('visual-espanol-'));
 assert.equal(visuals.length,36);
 for(const [l,level] of levels.entries())for(const [i,project] of projects.entries()){
  const bankRole=[2,7,11,14,19,24,31,38,46].includes(i)?'simulacro':'estudio';
  const id='lc-'+level+'-'+bankRole+'-'+(i+1);
  const n=24+i*2+l,b=n+7+i%5;
  const title='En «'+project+'», ';
  const add=(o,text,answers,why,errors,parent)=>{
   const options=shuffle(answers,id),correct=options.indexOf(answers[0]);
   const explanation=why+' Por eso se sostiene «'+answers[0]+'».';
   const optionExplanations=options.map(s=>s===answers[0]?explanation:errors[answers.indexOf(s)-1]+' '+why);
   out.push({id,area:'espanol',topic:'Comprensión lectora',subtopic:scope,bankRole,level,objective:'LC-0'+o,prompt:title+text,options,correct,explanation,optionExplanations,...(parent?{parentId:parent}:{})});
  };
  if(bankRole==='simulacro'){
   const [prompt,key,x,y,z,why]=reserve[cursor].split('|');
   const objective=[1,1,1,2,3,1,3,2,3,2,3,2,1,2,3,1,2,3,2,3,1,1,3,2,1,2,3][cursor++];
   const options=shuffle([key,x,y,z],id),correct=options.indexOf(key);
   const explanation=why+' Por eso se sostiene «'+key+'».';
   const optionExplanations=options.map(s=>s===key?explanation:'La alternativa «'+s+'» no resuelve la pregunta. '+why);
   out.push({id,area:'espanol',topic:'Comprensión lectora',subtopic:scope,bankRole,level,objective:'LC-0'+objective,prompt,options,correct,explanation,optionExplanations});
   continue;
  }
  if(i<12){
   const {id:parent,visual:v}=visuals.filter(x=>x.level===level)[i];
   const values=v.values.map(x=>x*(v.scale||1)),names=v.labels;
   const table=names.map((a,j)=>a+' = '+values[j]).join(', ');
   const ranked=names.slice().sort((x,y)=>values[names.indexOf(y)]-values[names.indexOf(x)]);
   const j=i%2;
   const text='el registro de '+v.unit+' informa lo siguiente. '+table+'. ';
   if(!l)add(1,text+'¿Qué frase mezcla un dato cierto con una opinión?',[ranked[0]+' encabeza la lista y merece un premio',ranked[1]+' ocupa el segundo lugar del registro',ranked[2]+' supera la cifra del último lugar',ranked[3]+' presenta la cifra más baja de la lista'],'Se pueden ordenar los recuentos, pero el mérito requiere un criterio de valoración.',['La segunda posición es verificable.','La comparación se resuelve con dos cifras.','El mínimo se comprueba en el registro.'],parent);
   else if(l===1)add(2,text+'Se afirma que '+ranked[j]+' supera a '+ranked[j+1]+' en '+v.unit+' por persona. ¿Qué falta para comprobarlo?',['El número de personas de cada grupo','El total de todas las secciones juntas','La diferencia entre los dos recuentos','La posición que ocupa cada grupo'],'La tasa se calcula dividiendo cada recuento por su propia población.',['La suma pierde la separación por grupo.','La resta compara cantidades brutas.','El orden de totales no determina el de las tasas.'],parent);
   else add(3,text+'El informe anterior contaba personas distintas. Un editorial compara ambos periodos y anuncia mayor participación. ¿Qué revisión permitiría probar esa tendencia?',['Reconstruir ambos periodos contando personas únicas','Expresar los totales actuales como porcentajes','Excluir al grupo de mayor actividad actual','Sumar los movimientos de ambos periodos'],'Una persona puede aportar varios movimientos. Se necesita una unidad estable en ambos periodos.',['Cambiar la escala conserva la diferencia de unidades.','La exclusión cambia la población.','La suma borra la comparación temporal.'],parent);
   continue;
  }
  const a='la asistencia pasó de '+n+' a '+b+' personas';
  const cases=[
   [1,a+'. La crónica calificó la jornada de inolvidable. ¿Qué puede comprobarse con las listas de asistencia?',['Hubo '+(b-n)+' asistentes más','La jornada fue la más emotiva','El aumento resultó admirable','La experiencia fue mejor que antes'],'Restar '+n+' de '+b+' mide el cambio sin valorar la experiencia.',['La emoción requiere testimonios.','Admirar el cambio es un juicio.','El aforo no mide la calidad.']],
   [3,'un volante dice «¡Quedan '+n+' plazas! Inscríbete hoy». ¿Qué propósito revela el uso del imperativo?',['Conseguir nuevas inscripciones','Explicar la selección de participantes','Resumir la asistencia pasada','Comparar la calidad de dos cursos'],'La invitación directa pide una acción inmediata.',['No se detallan criterios de selección.','Las plazas libres no son un historial.','No se aportan dos valoraciones.']],
   [2,'se registraron '+b+' entradas y '+n+' visitantes distintos. ¿Qué prueba que hubo reingresos si cada visita produjo una entrada?',['Hay más entradas que visitantes','La lista incluye '+n+' nombres','Se emitieron '+b+' entradas','La jornada duró un solo día'],'Si cada visitante hubiera entrado una vez, los dos recuentos coincidirían.',['Un solo recuento no muestra repetición.','Falta comparar los boletos con las personas.','La duración no indica cuántas veces se entró.']],
   [3,'solo se entrevistó a '+n+' voluntarios del turno matutino. Todos aprobaron el horario. ¿A quiénes describe con certeza la unanimidad?',['A los voluntarios entrevistados','Al personal del turno matutino','A los usuarios de ambos turnos','A quienes dejaron el proyecto'],'Solo consta la respuesta de quienes participaron en la entrevista.',['No se hizo un censo del turno.','El otro turno quedó fuera.','No consta la opinión de quienes se retiraron.']],
   [2,a+' tras ampliar el horario y ofrecer transporte el mismo día. ¿Qué contraste aislaría mejor el efecto del horario en grupos equivalentes asignados al azar?',['Distinto horario con igual transporte','Igual horario con distinto transporte','Ampliación con transporte frente al plan anterior','Dos grupos con ambas medidas nuevas'],'Para identificar el efecto del horario hay que variar ese factor y mantener el transporte.',['Ese diseño estudia el transporte.','Cambian dos factores.','No hay diferencia de horario.']],
   [1,'un acta documenta '+n+' propuestas. La reseña las llama excelentes y dice que el jurado premió '+(i%6+1)+'. ¿Qué parte exige un criterio de valor aunque estén disponibles el acta y la lista de premios?',['La calidad de las propuestas','La cantidad de propuestas','El número de premios otorgados','La existencia de una selección'],'La excelencia exige definir y aplicar criterios. Los documentos permiten verificar cantidades y decisiones.',['El acta permite contarlas.','La lista permite contar premios.','El fallo documenta una selección.']],
   [3,'dos portales atribuyen '+b+' visitas al primer día. Ambos citan el mismo boletín, que suma dos días. ¿Qué fuente permitiría resolver la discrepancia de forma independiente?',['El registro diario de acceso del recinto','Una nueva edición del primer portal','Un resumen de los dos artículos','La traducción íntegra del boletín'],'El control de acceso distingue fechas y tiene origen independiente del boletín agregado.',['Reeditar no aporta un registro propio.','Ambos portales dependen de la misma fuente.','Traducir no desglosa los días.']],
   [2,'el grupo norte pasó de '+n+' a '+b+' inscripciones y el sur de '+2*n+' a '+2*b+'. La dirección proclama que el sur creció más en términos relativos. ¿Qué dictamen corresponde?',['Ambos crecieron en igual proporción','El sur duplicó la tasa del norte','El norte duplicó la tasa del sur','Ambos ganaron la misma cantidad'],'En el sur se duplican tanto el incremento como la base. Su cociente se conserva.',['Duplica la ganancia absoluta, no la tasa.','La base menor también tiene menor incremento.','Las diferencias absolutas son distintas.']],
   [1,'un informe llama exitosa la retención porque '+n+' de '+b+' inscritos terminaron. El criterio anunciado era perder como máximo diez participantes. ¿Qué evaluación se ajusta a esa regla?',[(b-n<=10?'Se cumple':'Se incumple')+' el umbral con '+(b-n)+' bajas',(b-n<=10?'Se incumple':'Se cumple')+' el umbral con '+(b-n)+' bajas','El éxito queda probado por la mayoría que terminó','El umbral exige que terminen diez participantes'],'Las bajas se obtienen por diferencia. Se permiten hasta diez, inclusive.',['Se invierte el sentido del límite.','La mayoría no es el criterio declarado.','El límite se refiere a bajas, no a egresos.']],
  ];
  add(...cases[l*3+i%3]);
 }
 return out;
}
export function preflightLC(all=criticalBank()){
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 assert.equal(all.length,177);assert.equal(new Set(all.map(q=>q.id)).size,177);
 assert.equal(auditIdentities(all).distinctStimuli,177);
 for(const q of all){
  assert(!prior.has(stimulusKey(q)));assert.equal(new Set(q.options).size,4);
  assert.equal(solveLC(q.prompt,[...q.options].reverse()),q.options[q.correct],q.id);
  assert.equal(q.optionExplanations[q.correct],q.explanation);
  assert.equal(new Set(q.optionExplanations).size,4);
 }
 for(const level of levels)for(const [role,count] of [['estudio',50],['simulacro',9]]){
  const rows=all.filter(q=>q.level===level&&q.bankRole===role);
  assert.equal(rows.length,count);assert.equal(new Set(rows.map(q=>q.objective)).size,3);
 }
 return all;
}
