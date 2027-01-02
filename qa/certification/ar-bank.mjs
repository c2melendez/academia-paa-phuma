import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'];
// Contextos 26–28 exclusivos de reserva. El sentido se resuelve desde el enunciado.
const events=`el taller de fotografía|la cámara|los retratos
la feria del libro|el catálogo|las novelas
la jornada de reciclaje|la báscula|los envases
el festival de teatro|el libreto|las máscaras
la visita al jardín|la guía impresa|los mapas
la muestra de pintura|el pincel|las acuarelas
la carrera solidaria|la medalla|los dorsales
el curso de cocina|el recetario|las especias
la reunión de la cooperativa|la agenda|los balances
el torneo de ajedrez|el tablero|las piezas
la clase de música|la guitarra|los cancioneros
el taller de cerámica|el molde|las vasijas
la charla de astronomía|la maqueta|los telescopios
el paseo por el río|el remo|las canoas
la práctica de costura|la aguja|los hilos
el encuentro de poesía|el poemario|las antologías
la exposición de ciencias|la balanza|los imanes
el ensayo del coro|el micrófono|las partituras
la excursión al bosque|la brújula|los binoculares
el taller de dibujo|el carboncillo|las láminas
la asamblea estudiantil|la convocatoria|los informes
el laboratorio de sonido|el altavoz|las grabaciones
la jornada de lectura|la revista|los cuentos
el curso de carpintería|el martillo|las tablas
la feria artesanal|la cesta|los tejidos
el taller de grabado|el rodillo|las estampas
la muestra de arquitectura|la regla|los planos
el recital de piano|el programa|las entradas`.split('\n').map(s=>s.split('|'));
const clitic=x=>x.startsWith('el ')?'lo':x.startsWith('la ')?'la':x.startsWith('los ')?'los':'las';
const quote=s=>'«'+s+'»';
function make(level,k,i){
 const j=Math.floor(i/2),odd=i%2,[event,single,many]=events[j];
 const bankRole=i<50?'estudio':'simulacro',objective='AR-0'+(k+1);
 let prompt,choices,why;
 if(!k){
 const thing=odd?many:single;
 const messages=['¿Podría usted traer '+thing+'?','Oye, ¿me traes '+thing+'?','Le agradecería que llevara '+thing+'.','¡Ey, trae '+thing+', porfa!'];
 const casual=(j+odd)%2;
 prompt='Para '+event+', alguien escribe '+quote(messages[2*(j%2)+casual])+'. ¿Qué rasgo permite reconocer el registro?';
 const formal='El trato cortés de usted indica formalidad.',familiar='La llamada de confianza indica cercanía.';
 choices=[casual?familiar:formal,casual?formal:familiar,'El objeto mencionado exige lenguaje técnico.','La petición utiliza una fórmula impersonal.'];
 why=[casual?'La llamada inicial supone confianza con quien recibe el mensaje.':'La forma verbal de cortesía marca distancia respetuosa frente al destinatario.',casual?'No hay tratamiento de usted.':'No aparece una llamada familiar.','Nombrar '+thing+' identifica lo solicitado, sin imponer un registro técnico.','La petición se dirige a una persona concreta.'];
 }else if(k===1){
 const fields=['el lugar de encuentro','la hora de cierre','el costo de inscripción','la fecha de apertura','el plazo para registrarse','el número de plazas','la dirección de la sede','el horario de atención','el medio de pago','la duración de la actividad','el procedimiento de ingreso','la fecha límite de pago','el punto de salida','la edad mínima','el nombre del responsable','la hora de llegada','el calendario de sesiones','la ruta de acceso','el correo de contacto','el requisito de ingreso','el sistema de reservas','la fecha de clausura','el teléfono de la oficina','la cantidad de sesiones','el horario de ingreso','el programa de actividades','la ubicación de la recepción','el tiempo de espera'];
 const detail=fields[(j+odd*9)%28],other=fields[(j+odd*9+5)%28];
 prompt='En un correo institucional sobre '+event+' necesitas averiguar '+detail+'. ¿Qué oración cumple esa finalidad con trato formal?';
 choices=['¿Podría indicarme '+detail+'?','¿Podría indicarme '+other+'?','Ya conozco '+detail+'.','Oye, dime '+detail+', porfa.'];
 why=['La petición cortés solicita precisamente '+detail+'.','Pregunta por '+other+', un dato diferente.','Afirma que ya conoce el dato en vez de solicitarlo.','La expresión «porfa» corresponde a un trato familiar.'];
 }else{
 const person=['Marta','Raúl','Inés','Tomás'][j%4],other=['Diego','Ana','Julio','Rosa'][j%4];
 const who=j%2?'Ella':'Él',target=odd?many:single,wrong=odd?single:many;
 prompt='Durante '+event+', '+person+' entregó '+(j%3?single+' y '+many:many+' y '+single)+' a '+other+'. '+who+' '+clitic(target)+' guardó. ¿Quién guardó qué?';
 choices=[other+' guardó '+target+'.',person+' guardó '+target+'.',other+' guardó '+wrong+'.',person+' guardó '+wrong+'.'];
 why=[quote(who)+' alude a '+other+' y '+quote(clitic(target))+' concuerda con '+target+'.',quote(who)+' descarta a '+person+'.',quote(clitic(target))+' no concuerda en número con '+wrong+'.','Invierte el agente y elige un objeto incompatible con el pronombre.'];
 }
 const start=(i*3+j+k)%4,perm=[0,1,2,3].map(n=>(start+(j%2?3:1)*n)%4);
 const options=perm.map(x=>choices[x]),correct=perm.indexOf(0),explanation=choices[0]+' '+why[0];
 return {id:'adm-ar-'+bankRole+'-'+level+'-'+(i%50+1),level,area:'espanol',topic:'Gramática y semántica',subtopic:'Adecuación y referente',bankRole,objective,prompt,options,correct,explanation,optionExplanations:perm.map(x=>x?why[x]+' '+explanation:explanation),familyId:objective+'-'+(j+1),source:'PHUMA-UNAH-2026 · p. física 6 · adecuación y referencia'};
}
export function inspectAR(q){
 const {prompt,options}=q;
 let check;
 if(prompt.startsWith('Para ')){
  const msg=prompt.split('«')[1].split('»')[0];
  const informal=/Oye|porfa/.test(msg),formal=/usted|agradecería/.test(msg);assert.notEqual(formal,informal);
  check=s=>formal?s.includes('indica formalidad'):s.includes('indica cercanía');
 }else if(prompt.startsWith('En un correo')){
  const detail=prompt.match(/averiguar (.+?)\./)[1];
  check=s=>s.startsWith('¿')&&s.includes(detail)&&s.includes('Podría');
 }else{
  const [,sender,parts,receiver,subject,obj]=prompt.match(/, (\S+) entregó (.+) a (\S+)\. (Ella|Él) (las?|los?) guardó/);
  const people=[sender,receiver].filter(x=>['Ana','Marta','Inés','Rosa'].includes(x)===(subject==='Ella'));
  const things=parts.split(' y ').filter(x=>x.startsWith(({la:'la',lo:'el',los:'los',las:'las'})[obj]+' '));
  assert.equal(people.length,1);assert.equal(things.length,1);
  check=s=>s===people[0]+' guardó '+things[0]+'.';
 }
 const valid=options.filter(check);assert.equal(valid.length,1,q.id);assert.equal(options[q.correct],valid[0]);
 assert.equal(new Set(q.optionExplanations).size,4);assert.equal(new Set(options).size,4);assert.equal(q.optionExplanations[q.correct],q.explanation);assert(q.explanation.startsWith(valid[0]+' '));return valid[0];
}
export function preflightAR(){
 const all=levels.flatMap((l,k)=>Array.from({length:56},(_,i)=>make(l,k,i)));
 assert.equal(auditIdentities(all).distinctStimuli,168);
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 for(const q of all){assert(!prior.has(stimulusKey(q)));inspectAR(q)}
 return all;
}
