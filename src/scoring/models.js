// Port determinista de simulacro_phuma_tri.py, EAP; no calibración oficial.
export const SCORING_VERSION='phuma-eight-models-v1';
export const MODEL_NOTICE='Estimación didáctica con modelos propios. No equivale al puntaje oficial de la UNAH.';
export const THRESHOLDS=Object.freeze({points:1000,percentage:70});
export const MODEL_NAMES=Object.freeze({lineal_120:'Lineal (120)',lineal_100:'Lineal académico (100)',lineal_200_1600:'Lineal 200–1600',rasch:'Rasch (1PL)', '3pl':'TRI 3PL', '2pl':'TRI 2PL',porcentaje_100:'Porcentaje académico',porcentaje_120:'Porcentaje total'});
const PARAMS=Object.freeze({muy_facil:[.7,-2],facil:[.8,-1],intermedia:[1,0],dificil:[1.2,1],muy_dificil:[1.3,2]});
const LEVEL_MAP=Object.freeze({basico:'facil',intermedio:'intermedia',avanzado:'dificil'});
const BLOCKS=[['espanol',30],['matematicas',30],['naturales',20],['sociales',20],['blandas',20]];
const TRI=['rasch','3pl','2pl'];
const sum=xs=>xs.reduce((s,x)=>s+x,0);
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const own=(o,k)=>Object.hasOwn(o,k);
export const defaultDifficulties=()=>BLOCKS.slice(0,4).flatMap(([,n])=>Object.keys(PARAMS).flatMap((k,i)=>Array((n===30?[3,7,9,8,3]:[2,5,6,5,2])[i]).fill(k)));
export function itemDifficulty(q){
 if(q.scoringDifficulty!==undefined){if(!own(PARAMS,q.scoringDifficulty))throw Error('Dificultad TRI inválida');return q.scoringDifficulty;}
 if(!own(LEVEL_MAP,q.level))throw Error('Nivel pedagógico sin mapeo TRI');
 return LEVEL_MAP[q.level];
}
function validate(respuestas,dificultades){
 if(!Array.isArray(respuestas)||respuestas.length!==120||Array.from(respuestas).some(x=>x!==0&&x!==1))throw new RangeError('Se esperan exactamente 120 respuestas binarias (0/1).');
 if(!Array.isArray(dificultades)||dificultades.length!==100||Array.from(dificultades).some(x=>!own(PARAMS,x)))throw new RangeError('Se esperan exactamente 100 dificultades académicas válidas.');
}
function triScore(model,answers,params){
 const logPost=Array.from({length:81},(_,j)=>{
  const theta=-4+j/10;
  let log=-.5*theta*theta;
  for(let i=0;i<100;i++){
   const [a0,b]=params[i],a=model==='2pl'?a0:1,c=model==='3pl'?.25:0;
   const p=clamp(c+(1-c)/(1+Math.exp(-1.702*a*(theta-b))),1e-9,1-1e-9);
   log+=answers[i]===1?Math.log(p):Math.log1p(-p);
  }
  return log;
 });
 const peak=Math.max(...logPost),weights=logPost.map(x=>Math.exp(x-peak)),z=sum(weights);
 const theta=sum(weights.map((w,j)=>w*(-4+j/10)))/z;
 return clamp(Math.round(900+200*theta),200,1600);
}
function values(respuestas,params){
 const acad=sum(respuestas.slice(0,100)),blandas=sum(respuestas.slice(100)),total=acad+blandas;
 return {lineal_120:Math.round(total/120*1600),lineal_100:Math.round(acad/100*1600),lineal_200_1600:Math.round(200+1400*acad/100),rasch:triScore('rasch',respuestas,params),'3pl':triScore('3pl',respuestas,params),'2pl':triScore('2pl',respuestas,params),porcentaje_100:acad,porcentaje_120:Number((total/120*100).toFixed(2))};
}
// Buscar un número de cambios 0→1 en un orden explícito; no es una predicción.
// Para 3PL primero menor b; para 2PL mayor a; Rasch es función del total.
function additional(model,respuestas,params,umbral){
 const acad=sum(respuestas.slice(0,100)),total=sum(respuestas);
 if(model==='porcentaje_100')return Math.max(0,Math.ceil(umbral)-acad);
 if(model==='porcentaje_120')return Math.max(0,Math.ceil(umbral*120/100)-total);
 if(model==='lineal_120')return Math.max(0,Math.ceil((umbral-.5)*120/1600)-total);
 if(model==='lineal_100')return Math.max(0,Math.ceil((umbral-.5)*100/1600)-acad);
 if(model==='lineal_200_1600')return Math.max(0,Math.ceil((umbral-.5-200)*100/1400)-acad);
 const order=Array.from({length:100},(_,i)=>i).filter(i=>respuestas[i]===0).sort((i,j)=>model==='2pl'?params[j][0]-params[i][0]:params[i][1]-params[j][1]);
 const score=n=>{const u=respuestas.slice();for(const i of order.slice(0,n))u[i]=1;return triScore(model,u,params);};
 if(score(order.length)<umbral)return null;
 let lo=0,hi=order.length;
 while(lo<hi){const mid=Math.floor((lo+hi)/2);if(score(mid)>=umbral)hi=mid;else lo=mid+1;}
 return lo;
}
export function evaluarAprobacion(respuestas,dificultades=defaultDifficulties()){
 validate(respuestas,dificultades);
 const params=dificultades.map(k=>PARAMS[k]),v=values(respuestas,params),detalle={};
 for(const [id,valor] of Object.entries(v)){
  const pct=id.startsWith('porcentaje_'),umbral=pct?THRESHOLDS.percentage:THRESHOLDS.points,cumple=valor>=umbral;
  detalle[id]={base:pct?'porcentaje':'puntos_1600',valor,umbral,cumple,aciertos_adicionales:cumple?0:additional(id,respuestas,params,umbral)};
 }
 const modelos_que_fallan=Object.keys(detalle).filter(id=>!detalle[id].cumple);
 const afinidad_pct=sum(respuestas.slice(100))*5;
 return {version:SCORING_VERSION,estimador:'EAP',aprobado:modelos_que_fallan.length===0,modelos_que_fallan,detalle,habilidades_blandas:{afinidad_pct,nivel:afinidad_pct>=75?'Alto':afinidad_pct>=50?'Medio':'Bajo'},aciertos_academicos:sum(respuestas.slice(0,100)),aciertos_totales:sum(respuestas)};
}
// Asociar respuesta, área y parámetros por ID, no por posición del selector.
export function evaluateExam(questions,answers){
 if(!Array.isArray(questions)||questions.length!==120||new Set(questions.map(q=>q?.id)).size!==120)throw Error('Forma inválida: se requieren 120 IDs únicos.');
 const ordered=BLOCKS.flatMap(([area,n])=>{const qs=questions.filter(q=>q.area===area);if(qs.length!==n)throw Error('Cuota inválida: '+area);return qs;});
 if(ordered.some(q=>typeof q.id!=='string'||!q.id||!Array.isArray(q.options)||q.options.length!==4||!Number.isInteger(q.correct)||q.correct<0||q.correct>3))throw Error('Reactivo sin cuatro opciones y clave válida.');
 // A missing key or explicit null is a blank; malformed persisted answers
 // must not be silently counted as ordinary student errors.
 if(!answers||typeof answers!=='object'||Array.isArray(answers)||
    ![Object.prototype,null].includes(Object.getPrototypeOf(answers)))throw Error('Mapa de respuestas inválido.');
 const ids=new Set(ordered.map(q=>q.id));
 for(const [id,choice] of Object.entries(answers)){
  if(!ids.has(id))throw Error('Respuesta fuera de la forma rendida.');
  if(choice!==null&&(!Number.isInteger(choice)||choice<0||choice>3))throw Error('Respuesta de opción inválida.');
 }
 const responses=ordered.map(q=>own(answers,q.id)&&answers[q.id]===q.correct?1:0);
 return evaluarAprobacion(responses,ordered.slice(0,100).map(itemDifficulty));
}
