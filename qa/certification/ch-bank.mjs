import assert from 'node:assert/strict';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
import {BANK} from '../../data/questionBank.js';
import {GAME_BANK} from '../../data/gameBank.js';
export const levels=['basico','intermedio','avanzado'];
const events=[
 ['El río creció','se cerró el paso'],['Se agotaron los boletos','se suspendió la venta'],['El suelo estaba seco','se inició el riego'],['Se rompió la tubería','se cortó el suministro'],['La sala se llenó','se abrieron más puertas'],['La carretera estaba inundada','se desvió el tráfico'],['La tinta se acabó','se detuvo la impresión'],['Se perdió la llave','se cambió la cerradura'],['El puente mostró grietas','se prohibió el tránsito'],['El horno falló','se retrasó la entrega'],['La neblina cubrió la pista','se aplazó el vuelo'],['El viento arreció','se guardaron las velas'],['El techo tenía goteras','se trasladó la clase'],['El camino estaba helado','se redujo la velocidad'],['Se quemó el motor','se llamó al mecánico']
];
const subjects=['Elena','Nelson','Pilar','Hugo','Lidia','Álvaro','Mirna','Marcos','Olga','Rubén','Vera','Isaac','Sara','Tomás','Alicia'];
const objects=[
 'el croquis|el informe|el cuaderno|el mapa|el recibo|el plano|el guion|el dibujo|el cartel|el contrato|el retrato|el certificado|el folleto|el calendario|el boleto',
 'la ficha|la carta|la novela|la revista|la lista|la guía|la lámina|la invitación|la solicitud|la receta|la copia|la foto|la propuesta|la portada|la factura',
 'los apuntes|los archivos|los sobres|los planos|los permisos|los mapas|los dibujos|los folletos|los avisos|los sellos|los informes|los documentos|los boletos|los índices|los recibos',
 'las facturas|las revistas|las notas|las portadas|las cartas|las fotografías|las fichas|las propuestas|las láminas|las recetas|las copias|las listas|las guías|las solicitudes|las invitaciones'
].map(s=>s.split('|'));
const topics='el reciclaje|la lectura|el tránsito|la asistencia|la pesca|el consumo de agua|la actividad física|la producción agrícola|el empleo|la calidad del aire|el turismo|el transporte público|la matrícula|el comercio|la reforestación'.split('|');
const relations=['Causa','Consecuencia','Contraste','Adición'];
const meaning=['introduce el motivo de un hecho','presenta el resultado de un hecho','opone dos ideas o expectativas','suma otra idea en la misma dirección'];
const pronouns=['lo','la','los','las'];
const agreement=['masculino singular','femenino singular','masculino plural','femenino plural'];
const findings=['Limitar la conclusión al lugar observado','Mantener abierta la explicación causal','Distinguir la previsión del resultado','Reconocer que hay datos en conflicto'];
const limits=['El estudio abarcó una sola localidad.','Se detectó una asociación, pero no se investigó su causa.','La cifra es una proyección y todavía no hay mediciones.','Dos registros de la misma fecha ofrecen cifras incompatibles.'];
const reasons=['El alcance geográfico de la muestra impide extender el resultado a todo el país.','La asociación observada no basta para atribuir un efecto a una causa.','El pronóstico expresa una expectativa que aún debe contrastarse.','Las fuentes discrepan y hay que revisar cómo se obtuvieron los datos.'];
function make(k,h,j){
 const [a,b]=events[j],low=a[0].toLowerCase()+a.slice(1),high=b[0].toUpperCase()+b.slice(1);
 if(!k){
  const text=[high+' porque '+low,a+'. Por eso, '+b,a+'. Sin embargo, se decidió esperar antes de actuar',a+'. Además, se recibió otro aviso sobre la situación'][h];
  const word=['porque','Por eso','Sin embargo','Además'][h];
  if(h===2)return ['Se esperaba que todo siguiera igual. Sin embargo, '+low+'. ¿Qué relación expresa «Sin embargo»?',relations,meaning];
  return [text+'. ¿Qué relación expresa «'+word+'»?',relations,meaning];
 }
 if(k===1){
  const noun=objects[h][j];
  return [subjects[j]+' revisó '+noun+' antes de salir. Después ___ guardó en una carpeta. ¿Qué pronombre retoma «'+noun+'» como complemento directo?',pronouns,agreement.map(t=>'corresponde al '+t)];
 }
 return ['Un informe sobre '+topics[j]+' incluye esta advertencia. '+limits[h]+' ¿Qué decisión permite cerrar el informe sin contradecir la advertencia?',findings,reasons];
}
function resolve(prompt){
 const tests=[[/«porque»/,'Causa'],[/«Por eso»/,'Consecuencia'],[/«Sin embargo»/,'Contraste'],[/«Además»/,'Adición'],[/«el /,'lo'],[/«la /,'la'],[/«los /,'los'],[/«las /,'las'],[/una sola localidad/,'Limitar la conclusión al lugar observado'],[/no se investigó su causa/,'Mantener abierta la explicación causal'],[/todavía no hay mediciones/,'Distinguir la previsión del resultado'],[/cifras incompatibles/,'Reconocer que hay datos en conflicto']];
 const hits=tests.filter(([rx])=>rx.test(prompt));assert.equal(hits.length,1,prompt);return hits[0][1];
}
export function inspectCH(q){
 const key=resolve(q.prompt);assert.equal(new Set(q.options).size,4);
 assert.equal(q.options[q.correct],key);assert(q.explanation.startsWith(key+'. '));
 assert.equal(q.optionExplanations[q.correct],q.explanation);return key;
}
export function preflightCH(){
 const all=levels.flatMap((level,k)=>Array.from({length:59},(_,i)=>{
 const bankRole=i<50?'estudio':'simulacro',objective='CH-0'+(k+1),h=i%4,j=Math.floor(i/4);
 const [prompt,opts,notes]=make(k,h,j),key=opts[h],n=(j+2*h)%4,options=opts.slice(n).concat(opts.slice(0,n));
 const explanation=key+'. '+(k===0?'El enlace '+notes[h]+'.':k===1?'El referente «'+objects[h][j]+'» exige concordancia en '+agreement[h]+'.':notes[h]);
 return {id:'adm-ch-'+bankRole+'-'+level+'-'+(i%50+1),level,area:'espanol',topic:'Gramática y semántica',subtopic:'Cohesión y coherencia',bankRole,objective,prompt,options,correct:options.indexOf(key),explanation,optionExplanations:options.map(o=>o===key?explanation:'«'+o+'» '+(k===2?'resolvería un problema distinto.':notes[opts.indexOf(o)]+'.')+' '+explanation),familyId:objective+'-'+h,source:'PHUMA-UNAH-2026 · p. física 6 · cohesión y coherencia'};
 }));
 assert.equal(auditIdentities(all).distinctStimuli,177);
 const prior=new Set([...BANK,...GAME_BANK].map(stimulusKey));
 for(const q of all){assert(!prior.has(stimulusKey(q)));inspectCH(q)}
 return all;
}
