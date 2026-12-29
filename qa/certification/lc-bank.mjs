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
 const contexts=`programas emitidos|la programación más amena|el registro de emisiones|los oyentes que llamaron
ensayos realizados|la mejor interpretación coral|el calendario firmado de ensayos|los solistas del último concierto
puestos abiertos|la feria más atractiva|el control de apertura de puestos|los productores premiados
obras leídas|la selección más interesante|el diario de lecturas|los socios de mayor antigüedad
paneles pintados|la composición más armoniosa|el inventario fotográfico|los pintores invitados
recorridos completados|la ruta más agradable|el registro de llegada|los ciclistas del grupo de cabeza
macetas instaladas|el jardín más vistoso|el acta de instalación|los vecinos del primer piso
libros prestados|la colección más valiosa|el registro de circulación|los lectores más frecuentes
cometas en vuelo|la exhibición más alegre|el recuento de los jueces|los concursantes finalistas
cuentos narrados|la tarde más emotiva|el programa de actuaciones realizadas|los narradores de la mañana
talleres impartidos|el curso más útil|el acta de cierre de talleres|los inscritos con equipo propio
cascos entregados|la campaña más ejemplar|el registro de entregas|los miembros del club central
especies identificadas|el avistamiento más memorable|el catálogo de observaciones|los guías del recorrido corto
funciones ofrecidas|la actuación más divertida|el archivo de funciones realizadas|los asistentes de primera fila
partidos disputados|el torneo más emocionante|el acta arbitral|los capitanes de los equipos
excursiones realizadas|la experiencia más enriquecedora|la bitácora de excursiones|los alumnos de último año
experimentos presentados|la demostración más ingeniosa|el registro de demostraciones|los miembros del jurado
piezas exhibidas|la muestra más auténtica|el inventario de la exposición|los expositores veteranos
coreografías interpretadas|el montaje más original|la grabación del festival|los bailarines del primer acto
bancos terminados|el acabado más elegante|el inventario de producción|los instructores de la sede norte
guiones entregados|el argumento más convincente|el archivo de entregas|los autores de cortometrajes
sesiones de observación|la velada más fascinante|el diario del observatorio|los usuarios del telescopio principal
fugas reparadas|la gestión más responsable|el registro de reparaciones|los residentes de la zona alta
envases recuperados|la campaña más inspiradora|el conteo del centro de acopio|los voluntarios del punto central
atletas inscritos|la carrera más exigente|el padrón de corredores|los inscritos en la distancia larga
grabaciones finalizadas|la mezcla más lograda|el catálogo de pistas|los técnicos de la sala pequeña
fotografías expuestas|la imagen más sugerente|el catálogo de la galería|los visitantes del estreno
salidas al mar|la travesía más hermosa|la bitácora del barco|los pasajeros de la primera salida
recetas presentadas|el plato más delicioso|el catálogo del concurso|los cocineros de la ronda final
conciertos ofrecidos|la temporada más brillante|el registro de conciertos realizados|los abonados de primera fila
crónicas publicadas|el relato más evocador|el índice de la revista|los autores locales
prendas bordadas|el diseño más delicado|el inventario de prendas|los artesanos de la mesa central
vagones restaurados|la sala más impresionante|el acta de restauración|los empleados del museo
figuras talladas|la obra más expresiva|el catálogo de piezas|los tallistas con premio
señales instaladas|la iniciativa más acertada|el informe de instalación|los conductores de la ruta principal
conversaciones registradas|el intercambio más divertido|el diario de sesiones|los alumnos del nivel superior
debates celebrados|la intervención más persuasiva|el archivo de grabaciones|los oradores del turno de cierre
cartas transcritas|el hallazgo más emocionante|el registro de transcripciones|los investigadores invitados
leyendas recopiladas|la historia más inquietante|el índice de relatos|los narradores del barrio sur
árboles plantados|la jornada más admirable|el inventario de siembra|los brigadistas del sector este
viñetas publicadas|el dibujo más ingenioso|el archivo de publicaciones|los dibujantes de la portada`.split('\n').map(row=>row.split('|'));
 let cursor=0;

 const visuals=BANK.filter(q=>q.subtopic===scope&&q.id.startsWith('visual-espanol-'));
 assert.equal(visuals.length,36);
 for(const [l,level] of levels.entries()){let context=0;for(const [i,project] of projects.entries()){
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
   const text='la biblioteca que apoya el proyecto presenta su recuento de '+v.unit+' informa lo siguiente. '+table+'. ';
   if(!l)add(1,text+'¿Qué frase mezcla un dato cierto con una opinión?',[ranked[0]+' lidera con '+Math.max(...values)+' y merece un premio',ranked[1]+' ocupa el segundo lugar del registro',ranked[2]+' supera la cifra del último lugar',ranked[3]+' presenta la cifra más baja de la lista'],'Se pueden ordenar los recuentos, pero el mérito requiere un criterio de valoración.',['La segunda posición es verificable.','La comparación se resuelve con dos cifras.','El mínimo se comprueba en el registro.'],parent);
   else if(l===1)add(2,text+'Se afirma que '+ranked[j]+' supera a '+ranked[j+1]+' en '+v.unit+' por persona. ¿Qué falta para comprobarlo?',['El número de personas de cada grupo comparado, '+ranked[j]+' y '+ranked[j+1],'La suma de los cuatro totales, que alcanza '+values.reduce((a,b)=>a+b,0)+' en el registro','La diferencia de '+(values[names.indexOf(ranked[j])]-values[names.indexOf(ranked[j+1])])+' entre ambos totales publicados','La posición que ocupa '+ranked[j]+' en el registro total de '+v.unit],'La tasa se calcula dividiendo cada recuento por su propia población.',['La suma pierde la separación por grupo.','La resta compara cantidades brutas.','El orden de totales no determina el de las tasas.'],parent);
   else add(3,text+'El informe anterior contaba personas distintas. Un editorial compara ambos periodos y anuncia mayor participación. ¿Qué revisión permitiría probar esa tendencia?',['Reconstruir ambos periodos contando personas únicas','Calcular el porcentaje de '+ranked[0]+' sobre los '+values.reduce((a,b)=>a+b,0)+' de este periodo','Excluir a '+ranked[0]+' por sumar '+Math.max(...values)+' y comparar el resto de los movimientos','Sumar los movimientos de ambos periodos para '+ranked[1]+' y '+ranked[2]],'Una persona puede aportar varios movimientos. Se necesita una unidad estable en ambos periodos.',['Cambiar la escala conserva la diferencia de unidades.','La exclusión cambia la población.','La suma borra la comparación temporal.'],parent);
   continue;
  }
  const [unit,opinion,record,sample]=contexts[context++];
  const fact=n+' '+unit, caption='«'+opinion+'»', change=b-n;
  const roles=['coordinación','tesorería','secretaría','dirección'];
  const office=roles[i%4];
  const series='el recuento de '+unit+' pasó de '+n+' a '+b;
  const goal=i%2?n-change:b;
  const val='El comentario '+caption+' requiere valorar cualidades que el recuento no mide.';
  const cases=[
   [1,record+' consigna '+fact+'. Una reseña añade '+caption+'. ¿Qué se comprueba sin emitir un juicio?',
    ['El total de '+unit,'La superioridad del proyecto','La acogida de '+opinion,'El mérito de la organización'],
    'La cifra consignada es '+n+'. '+val,['La comparación exige criterios de calidad.','No se encuestó al público.','El mérito implica una valoración.']],
   [3,'un anuncio destaca '+fact+' y termina con «'+(i%2?'¡Apoya la próxima edición!':'¡Reserva tu lugar!')+'». ¿Qué pretende el cierre?',
    [i%2?'Conseguir apoyo para otra edición':'Conseguir que el lector reserve una plaza','Describir cómo se contaron '+unit,'Comparar dos ediciones del proyecto','Documentar el trabajo de '+office+' durante la campaña'],
    'El imperativo pide actuar. El dato inicial busca dar credibilidad a la invitación.',['No explica un método.','Solo se describe una edición.','No enumera tareas administrativas.']],
   [2,series+'. La reseña afirma que hubo '+change+' más. ¿Qué permite comprobarlo?',
    ['Comparar los dos totales de '+unit,'Tomar solo la cifra final de '+b,'Sumar los registros de ambos años','Consultar qué opina '+office],
    'La diferencia entre '+b+' y '+n+' es '+change+'.',['El último valor no indica el aumento.','Sumar mide el acumulado.','Una opinión no mide el cambio.']],
   [3,'un informe afirma que todo el público apoya la iniciativa. Respondieron únicamente '+sample+', un grupo de '+n+' personas, todas a favor. ¿Qué alcance tiene la unanimidad?',
    ['Las '+n+' personas que respondieron','Quienes no participaron en la consulta','Todo el público de las dos ediciones','El equipo de '+office+' y '+sample],
    'La fuente solo recoge respuestas de un grupo concreto. No demuestra representatividad.',['Faltan sus respuestas.','Amplía la población observada.','No consta que ese equipo respondiera.']],
   [2,series+' al extender el horario y aumentar el presupuesto. Se atribuye el aumento solo al '+(i%2?'presupuesto':'horario')+'. Con grupos equivalentes asignados al azar, ¿qué comparación aislaría ese factor?',
    [i%2?'Comparar '+unit+' con distinto presupuesto e igual horario':'Comparar '+unit+' con distinto horario e igual presupuesto',i%2?'Comparar '+unit+' al variar el horario sin tocar los fondos':'Comparar '+unit+' al variar los fondos sin tocar el horario','Comparar '+unit+' al modificar ambos factores simultáneamente','Comparar el total final con '+n+' sin aislar ninguna de las dos medidas'],
    'Para aislar una causa se modifica esa condición y se mantiene estable la otra.',['Cambia la otra variable.','Confunde dos efectos.','El antes y después no separa los cambios.']],
   [1,record+' enumera '+fact+'. El boletín cita el total y añade '+caption+'. ¿Qué afirmación necesita un criterio de valor?',
    ['La calificación '+caption,'La cifra de '+n+' que aparece en el registro','La coincidencia de ambos recuentos','La existencia de un registro de '+unit],
    val,['Basta localizar la cifra.','Los dos valores se pueden cotejar.','La fuente está identificada.']],
   [3,'dos portales atribuyen '+fact+' al primer día. Ambos reproducen un comunicado de '+office+' que suma dos jornadas. ¿Qué permitiría verificar el dato sin depender de ese comunicado?',
    ['Desglosar por fecha '+record+' de un observador externo','Citar los dos portales como testimonios independientes','Dividir los '+n+' casos por igual entre los dos días','Pedir a '+office+' otra copia de su comunicado'],
    'Se requiere un registro independiente con fechas. Dos reproducciones no aportan observaciones nuevas.',['Comparten origen.','No se justifica un reparto uniforme.','El documento conserva el total agregado.']],
   [2,'en el norte, '+series+', y en el sur, de '+2*n+' a '+(2*b+(Math.floor(i/3)%3-1)*2)+'. Se afirma que el sur creció más en términos relativos. ¿Cómo se evalúa el argumento?',
    [Math.floor(i/3)%3===0?'La tasa del norte fue mayor':Math.floor(i/3)%3===1?'Ambas tasas fueron iguales':'La tasa del sur fue mayor',Math.floor(i/3)%3===0?'La tasa del sur fue mayor':'La tasa del norte fue mayor',Math.floor(i/3)%3===1?'La tasa del sur fue mayor':'Ambas tasas fueron iguales','Basta comparar '+b+' con el total final del sur'],
    'El sur empezó con el doble. Para igualar la tasa debía terminar en '+2*b+'. Terminó en '+(2*b+(Math.floor(i/3)%3-1)*2)+'.',['Hay que comparar con el doble del valor final del norte.','Contrasta el incremento con la base de cada zona.','Los tamaños iniciales son distintos.']],
   [1,'el boletín llama al resultado '+caption+' y registra '+fact+'. La meta exigía al menos '+goal+' en total. ¿Qué conclusión separa el criterio verificable del juicio editorial?',
    [(n<goal?'Faltaron ':'Sobraron ')+change+' respecto de la meta de '+goal,'El elogio demuestra que se cumplió la meta',(n<goal?'Se superó la meta de ':'No se alcanzó la meta de ')+goal+' por '+change,'La cifra determina por sí sola el valor del proyecto'],
    'El recuento de '+n+(n<goal?' queda por debajo de ':' supera ')+goal+' en '+change+'. '+val,['Confunde valoración y criterio.','Invierte el signo de la diferencia.','El indicador no agota el valor del proyecto.']]
  ];
  add(...cases[l*3+((i+Math.floor(i/4))%3)]);
 }assert.equal(context,contexts.length);
 }
 return out;
}
export function preflightLC(all=criticalBank()){
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 assert.equal(all.length,177);
 assert.equal(new Set(all.map(q=>JSON.stringify([...q.options].sort()))).size,177);assert.equal(new Set(all.map(q=>q.id)).size,177);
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
