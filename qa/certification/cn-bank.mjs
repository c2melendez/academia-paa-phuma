import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'],scope='Conectores';
const scenes=`el planetario|falló el proyector|se suspendió la función|visitas
la panadería|se agotó la harina|se detuvo el amasado|hogazas
el puerto|se levantó una densa niebla|se aplazó la salida del ferry|embarques
la radio|se dañó el transmisor|se interrumpió la señal|entrevistas
el vivero|se rompió la tubería|se detuvo el riego|plantas vendidas
la imprenta|se agotó la tinta|se paró la rotativa|ediciones
la galería|se filtró agua por el techo|se retiraron los cuadros|exposiciones
el estadio|se inundó la cancha|se pospuso el partido|entradas vendidas
el archivo|se instaló un escáner|se pudieron digitalizar los planos|copias
la pista de hielo|se averió el sistema de frío|se derritió el hielo|clases
la emisora escolar|se incorporó otra locutora|se cubrió el turno nocturno|noticias
el albergue|se habilitó otro dormitorio|aumentó la capacidad|reservas
la feria|se cerró el acceso norte|se desvió el tránsito al sur|ventas
el zoológico|nació una cría de jaguar|aumentó la población de jaguares|excursiones
la cooperativa|bajó el precio del combustible|se redujo el gasto en transporte|entregas
el observatorio|se despejó el cielo|se pudo fotografiar el eclipse|imágenes
el comedor|se averió la estufa|se sirvió un menú frío|raciones
la piscina|se vació el vaso para limpiarlo|se canceló la práctica de natación|inscripciones
el museo|se amplió el horario|se pudo recibir público al anochecer|donaciones
la escuela de música|se reparó el piano|se reanudó el curso de teclado|audiciones
la hemeroteca|se extravió un tomo|quedó incompleta la colección|consultas
el molino|disminuyó el caudal del río|se ralentizó la rueda hidráulica|moliendas
la finca|se instaló una cerca|se impidió la entrada del ganado vecino|cosechas
el acuario|se abrió una grieta en el tanque|se trasladaron los peces|especies registradas
el rocódromo|se desgastó la cuerda|se aplazó la escalada|sesiones
la biblioteca|se incorporó un buzón exterior|se pudieron devolver libros de noche|devoluciones
el taller de cerámica|se agrietó el horno|se suspendió la cocción|vasijas
la orquesta|enfermó la solista|se convocó a la suplente|presentaciones
la sastrería|se rompió la aguja|se interrumpió la costura|prendas
la estación|se abrió otra taquilla|se acortó la fila|salidas
la embotelladora|se atascó la cinta|se detuvo el envasado|botellas
el aserradero|se desafiló la sierra|se retrasó el corte|vigas
la sala de cine|se añadió otra pantalla|se pudieron proyectar dos películas a la vez|funciones
el invernadero|se abrieron las ventanas|mejoró la ventilación|flores
la ludoteca|se perdieron varias fichas|quedó incompleto el juego|partidas
la reserva forestal|se bloqueó el sendero|se cambió la ruta de la caminata|caminatas
el laboratorio de idiomas|se instalaron auriculares|se pudo practicar la escucha individual|prácticas
la lavandería|se averió la secadora|se tendió la ropa al sol|cargas
el campamento|se anunció una tormenta|se desmontaron las tiendas|actividades
el coro|se sumaron dos sopranos|se reforzó la sección aguda|grabaciones
la florería|se marchitaron las rosas|se descartaron varios ramos|órdenes
el jardín botánico|se restauró el puente|se recuperó el acceso a la isla|visitas guiadas
la sala de danza|se enceró el piso|se dejó libre la sala hasta el secado|coreografías
el equipo de remo|se partió un remo|se usó el de repuesto|regatas
la librería|se agotó la novela|se solicitó otra remesa|preventas
el auditorio|se instaló una rampa|se facilitó el acceso en silla de ruedas|conferencias
la cafetería|se averió la cafetera|se ofreció té en su lugar|tazas servidas
el mercado|se habilitó un toldo|se protegió la fruta del sol|cajas
el club de ajedrez|se inscribió un número impar de jugadores|quedó un jugador sin pareja|rondas
la tintorería|se decoloró una tela|se repitió el teñido|piezas
el astillero|se reforzó la grúa|se pudieron levantar cascos más pesados|reparaciones
la filmoteca|se restauró la cinta|se pudo exhibir la película|proyecciones
el apiario|se dividió una colonia|se ocupó otra colmena|colmenas activas
el teleférico|se cortó la corriente|se detuvieron las cabinas|subidas
la pista de atletismo|se borraron las líneas|se volvieron a marcar los carriles|carreras
el teatro de títeres|se rasgó el telón|se colocó una cortina provisional|obras`.split('\n').map(x=>x.split('|'));
function task([place,cause,effect,unit],k,i){
 const base='En '+place+', ',a=12+i,b=a+(i%3+2)*(i%2?-1:1);
 if(!k){
  const inverse=i%2;
  const prompt=base+cause+'. El informe atribuye a ese hecho el siguiente resultado: '+effect+'. ¿Qué versión expresa la misma relación causal?';
  return [prompt,[cause+', por eso '+effect,effect+' porque '+cause,effect+', por eso '+cause,cause+' porque '+effect,cause+' y también '+effect].filter((_,j)=>j!==+inverse),
  'El motivo es que '+cause+' y el resultado es que '+effect+'.',['Invierte la consecuencia.','Presenta el efecto como motivo.','Solo suma hechos sin explicar el vínculo.']];
 }
 const more=b>a,dir=more?'aumentó':'disminuyó',op=more?'disminuyó':'aumentó';
 if(k===1){
  const expect=i%4<2?'más':'menos',contrast=(expect==='más')!==more;
  const prompt=base+'el año anterior se registraron '+a+' '+unit+'. Para este año se esperaban '+expect+' que antes. Se registraron '+b+'. ¿Cómo enlazar la previsión con el cambio observado?';
  const lead=contrast?'Sin embargo, ':'Tal como se esperaba, ',other=contrast?'Tal como se esperaba, ':'Sin embargo, ';
  return [prompt,[lead+dir+' la cifra.',other+dir+' la cifra.',lead+op+' la cifra.','Además, la cifra no cambió.'],
   'La cifra pasó de '+a+' a '+b+'. El cambio '+(contrast?'contradice':'confirma')+' la previsión de registrar '+expect+' '+unit+'.',['Confunde confirmación y contraste.','Invierte el cambio observado.','La adición presupone una igualdad inexistente.']];
 }
 const period=['mañana','tarde','noche'][i%3],other=['tarde','noche','mañana'][i%3];
 const prompt=base+'el registro de la '+period+' pasó de '+a+' a '+b+' '+unit+'. Falta el registro de la '+other+'. ¿Qué reformulación contrasta lo verificado con el límite de los datos?';
 const claim='La cifra de la '+period+' '+dir;
 return [prompt,[claim+', pero se desconoce la de la '+other+'.',claim+', por tanto también '+dir+' la de la '+other+'.','La cifra de la '+period+' '+op+', aunque falta la de la '+other+'.',claim+' porque falta el registro de la '+other+'.'],
 'De '+a+' a '+b+' la cifra '+dir+' solo según el registro de la '+period+'. La ausencia del otro registro limita la comparación.',['Extiende la tendencia al turno desconocido.','Contradice los valores del turno medido.','Convierte una falta de información en causa del cambio.']];
}
// Reconstruct the relation from the passage before reading the stored key.
export function solveCN(p){
 if(p.includes('atribuye')){
  const [,a,b]=p.match(/^En [^,]+, (.*?)\. El informe .*?resultado: (.*?)\. ¿/);
  return [a+', por eso '+b,b+' porque '+a];
 }
 const [x,y]=p.match(/\d+/g).map(Number),trend=x<y?'aumentó':'disminuyó';
 if(p.includes('previsión')){
  const met=p.includes('esperaban menos')?y<x:y>x;
  return [(met?'Tal como se esperaba, ':'Sin embargo, ')+trend+' la cifra.'];
 }
 const [,a,b]=p.match(/registro de la (\S+) pasó .*?Falta el registro de la (\S+)\./);
 return ['La cifra de la '+a+' '+trend+', pero se desconoce la de la '+b+'.'];
}
export function inspectCN(q){
 const matches=q.options.filter(s=>solveCN(q.prompt).includes(s));
 assert.deepEqual(matches,[q.options[q.correct]],q.id);
 assert.equal(new Set(q.options).size,4);
 assert.equal(new Set(q.optionExplanations).size,4);
 assert.equal(q.optionExplanations[q.correct],q.explanation);
 return matches[0];
}
export function preflightCN(){
 assert.equal(scenes.length,56);
 const all=levels.flatMap((level,k)=>scenes.map((scene,i)=>{
  const [prompt,raw,explanation,why]=task(scene,k,i);
  const rotation=(i+Math.floor(i/4)+2*k)%4;
  const options=raw.slice(rotation).concat(raw.slice(0,rotation)),correct=options.indexOf(raw[0]);
  const bankRole=i<50?'estudio':'simulacro',objective='CN-0'+(k+1);
  return {id:'adm-cn-'+bankRole+'-'+level+'-'+(i%50+1),level,area:'espanol',topic:'Redacción',subtopic:scope,bankRole,objective,prompt,options,correct,explanation,optionExplanations:options.map(s=>s===raw[0]?explanation:why[raw.indexOf(s)-1]+' '+explanation),familyId:objective+'-'+['causa','expectativa','alcance'][k],source:'PHUMA-UNAH-2026 · cohesión y coherencia · p. impresa 5 · creación propia'};
 }));
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 assert.equal(auditIdentities(all).distinctStimuli,168);
 for(const q of all){assert(!prior.has(stimulusKey(q)),q.id);inspectCN(q)}
 return all;
}
