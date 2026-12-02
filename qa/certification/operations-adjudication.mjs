// Individual semantic criterion evaluator for Sim's active R1 cohort.
// Full-stimulus allowlist is editorial review, not generator output or a key lookup.
// An unsupported successor requires a new independent review; no PASS from one criterion.
import {solveOperationR1,optionNumber} from '../../tests/operationsR1-oracle.mjs';
import {digest,fingerprint} from './incremental-index.mjs';
import {readFileSync} from 'node:fs';
const reviewed=new Map([
 {
  "id": "matematicas-v2-basico-0",
  "level": "basico",
  "family": "op-sign",
  "prompt": "En una cámara fría la temperatura era −8 °C y subió 13 °C. ¿Cuál es la temperatura final?",
  "answer": 5,
  "objective": "OP-01",
  "anchor": 6,
  "decision": "signo en cambio aditivo",
  "depth": "Un cambio positivo sobre estado negativo, fundamento directo.",
  "feedbackChecks": [
   "−8 − 13 = −21",
   "13 − 8 = 5",
   "8 + 13 = 21"
  ],
  "reviewF": true
 },
 {
  "id": "matematicas-v2-basico-15",
  "level": "basico",
  "family": "op-order",
  "prompt": "Un rótulo muestra 42 − 18 ÷ 3. ¿Cuál es su valor?",
  "answer": 36,
  "objective": "OP-01",
  "anchor": 60,
  "decision": "precedencia de división sobre resta",
  "depth": "Dos operaciones de rango distinto, sin necesidad de modelar contexto.",
  "feedbackChecks": [
   "(42 − 18) ÷ 3 = 8",
   "42 − 18 = 24",
   "42 ÷ 3 = 14"
  ],
  "reviewF": true
 },
 {
  "id": "matematicas-v2-basico-30",
  "level": "basico",
  "family": "op-group",
  "prompt": "¿Qué valor tiene 7 × (12 − 9)?",
  "answer": 21,
  "objective": "OP-01",
  "anchor": 60,
  "decision": "agrupación y multiplicación",
  "depth": "Paréntesis dado explícitamente; resolución directa.",
  "feedbackChecks": [
   "7 × 12 − 9 = 75",
   "7 × 12 + 9 = 93",
   "12 − 9 = 3"
  ],
  "reviewF": true
 },
 {
  "id": "matematicas-v2-basico-45",
  "level": "basico",
  "family": "op-left",
  "prompt": "En 72 ÷ 8 × 3, ¿cuál es el resultado?",
  "answer": 27,
  "objective": "OP-01",
  "anchor": 60,
  "decision": "igual prioridad y evaluación izquierda-derecha",
  "depth": "Identificación de regla de prioridad con dos operaciones.",
  "feedbackChecks": [
   "72 ÷ (8 × 3) = 3",
   "72 ÷ 3 = 24",
   "72 ÷ 8 = 9"
  ],
  "reviewF": true
 },
 {
  "id": "matematicas-v2-basico-60",
  "level": "basico",
  "family": "op-zero",
  "prompt": "Al repartir 0 fichas entre 6 cajas, todas reciben lo mismo. ¿Cuántas recibe cada caja?",
  "answer": 0,
  "objective": "OP-01",
  "anchor": 6,
  "decision": "cero como dividendo y divisor no nulo",
  "depth": "Fundamento del dominio, no cubre división por cero.",
  "feedbackChecks": [
   "6 × 6 = 36 fichas",
   "6 × 1 = 6 fichas",
   "6 × 6 = 36 calcula"
  ],
  "reviewF": true
 },
 {
  "id": "matematicas-v2-basico-75",
  "level": "basico",
  "family": "op-nested",
  "prompt": "Una máquina resta el saldo negativo −11 de un saldo de 4. ¿Qué valor obtiene?",
  "answer": 15,
  "objective": "OP-01",
  "anchor": 6,
  "decision": "resta de número negativo",
  "depth": "Aplicación directa de la regla del opuesto.",
  "feedbackChecks": [
   "4 + (−11) = −7",
   "−(4 + 11) = −15",
   "11 − 4 = 7"
  ],
  "reviewF": true
 },
 {
  "id": "matematicas-v2-intermedio-0",
  "level": "intermedio",
  "family": "op-budget",
  "prompt": "Una biblioteca recibe L 180. Paga tres envíos de L 28 y recupera L 17 de una devolución. ¿Cuál es su saldo?",
  "answer": 113,
  "objective": "OP-02",
  "anchor": 53,
  "decision": "modelar saldo con pagos repetidos y devolución",
  "depth": "Combina producto, egreso e ingreso en contexto.",
  "feedbackChecks": [
   "180 − 84 − 17 = 79",
   "180 − 84 = 96",
   "180 − 28 + 17 = 169"
  ],
  "reviewF": true
 },
 {
  "id": "matematicas-v2-intermedio-15",
  "level": "intermedio",
  "family": "op-inverse",
  "prompt": "En una campaña se empacaron 7 bolsas iguales y quedaron 5 unidades sueltas. Se usaron 96 unidades. ¿Cuántas había en cada bolsa?",
  "answer": 13,
  "objective": "OP-02",
  "anchor": 55,
  "decision": "retirar residuo antes de dividir total",
  "depth": "Reconstrucción de reparto; alternativa 12 es comprobación de insuficiencia, no diagnóstico inequívoco.",
  "feedbackChecks": [
   "96 ÷ 7 ≈ 13,71",
   "7 × 12 + 5 = 89",
   "96 − 5 = 91"
  ],
  "reviewF": true
 },
 {
  "id": "matematicas-v2-intermedio-30",
  "level": "intermedio",
  "family": "op-change",
  "prompt": "Un registro resta 6 × 4 a 53. Se corrige el registro: debía restar 6 × 7. ¿Cuánto vale el resultado corregido?",
  "answer": 11,
  "objective": "OP-02",
  "anchor": 53,
  "decision": "sustituir operando y comparar efecto",
  "depth": "Cambio del producto restado; discrimina cálculo anterior y corrección.",
  "feedbackChecks": [
   "53 − 6 × 4 = 29",
   "53 − 6 = 47",
   "53 + (42 − 24) = 71"
  ],
  "reviewF": true
 },
 {
  "id": "matematicas-v2-intermedio-45",
  "level": "intermedio",
  "family": "op-capacity",
  "prompt": "Un vehículo debe entregar 53 paquetes y puede transportar como máximo 8 en cada viaje. ¿Cuál es el número mínimo de viajes necesarios?",
  "answer": 7,
  "objective": "OP-02",
  "anchor": 55,
  "decision": "mínimo entero bajo restricción de capacidad",
  "depth": "Traduce cociente y residuo a cantidad mínima de viajes.",
  "feedbackChecks": [
   "6 × 8 = 48",
   "53 − 6 × 8 = 5",
   "siete bastan"
  ],
  "reviewF": true
 },
 {
  "id": "matematicas-v2-intermedio-60",
  "level": "intermedio",
  "family": "op-compare",
  "prompt": "Dos turnos registran cambios netos. A: −12 + 4 × 5. B: 3 × (8 − 5). ¿Cuántas unidades más registra B que A?",
  "answer": 1,
  "objective": "OP-02",
  "anchor": 53,
  "decision": "comparar dos expresiones con diferencia orientada",
  "depth": "Integra dos cálculos y orden de comparación.",
  "feedbackChecks": [
   "8 − 9 = −1",
   "8 + 9 = 17",
   "3 × (8 − 5) = 9"
  ],
  "reviewF": true
 },
 {
  "id": "matematicas-v2-intermedio-75",
  "level": "intermedio",
  "family": "op-balance",
  "prompt": "Una cuenta empieza en −35, recibe dos abonos de 24 y paga 9. ¿Cuál es el saldo final?",
  "answer": 4,
  "objective": "OP-02",
  "anchor": 53,
  "decision": "saldo inicial con abonos y pago",
  "depth": "Combina cantidades con signo; posible proximidad cognitiva a presupuesto.",
  "feedbackChecks": [
   "−35 + 24 − 9 = −20",
   "−35 + 48 + 9 = 22",
   "35 + 48 − 9 = 74"
  ],
  "reviewF": false
 },
 {
  "id": "matematicas-v2-avanzado-0",
  "level": "avanzado",
  "family": "op-compensate",
  "prompt": "Sin efectuar ambos productos completos, determina 37 × 19 − 37 × 16.",
  "answer": 111,
  "objective": "OP-03",
  "anchor": 6,
  "decision": "extraer factor común",
  "depth": "El enunciado sugiere estrategia; respuesta numérica no demuestra uso de distributividad; revisar F.",
  "feedbackChecks": [
   "19 − 16 = 3",
   "37 × (19 + 16) = 1295",
   "falta multiplicar por 19 − 16"
  ],
  "reviewF": false
 },
 {
  "id": "matematicas-v2-avanzado-15",
  "level": "avanzado",
  "family": "op-rational",
  "prompt": "Un depósito contiene 3/4 de litro. Se extrae 1/2 de esa cantidad y luego se agrega 1/8 de litro. ¿Cuánto queda?",
  "answer": 0.5,
  "objective": "OP-04",
  "anchor": 57,
  "decision": "fracción de una cantidad y adición racional",
  "depth": "Composición de fracciones con interpretación de alcance; calibrar dificultad.",
  "feedbackChecks": [
   "3/4 − 3/8 = 3/8",
   "3/4 + 1/8 = 7/8",
   "3/4 − 1/4 + 1/8 = 5/8"
  ],
  "reviewF": false
 },
 {
  "id": "matematicas-v2-avanzado-30",
  "level": "avanzado",
  "family": "op-sign-group",
  "prompt": "¿Cuál es el valor de −3 × [4 − (−2)] + 5?",
  "answer": -13,
  "objective": "OP-01",
  "anchor": 60,
  "decision": "anidamiento con signo y producto",
  "depth": "Expresión directa de prioridad, posible nivel intermedio; revisar F.",
  "feedbackChecks": [
   "−3 × (4 − 2) + 5 = −1",
   "3 × 6 + 5 = 23",
   "−3 × 6 − 5 = −23"
  ],
  "reviewF": false
 },
 {
  "id": "matematicas-v2-avanzado-45",
  "level": "avanzado",
  "family": "op-offer",
  "prompt": "Una imprenta compara dos pedidos: A cobra L 45 fijos más L 7 por copia; B cobra L 21 fijos más L 9 por copia. Para 18 copias, ¿cuánto se ahorra al elegir A?",
  "answer": 12,
  "objective": "OP-02",
  "anchor": 53,
  "decision": "comparar dos costos con término fijo y variable",
  "depth": "Combina dos modelos; posible solapamiento estructural con actividad A10, no resuelto.",
  "feedbackChecks": [
   "171 − 183 = −12",
   "(9 − 7) × 18 = 36",
   "45 − 21 = 24"
  ],
  "reviewF": false
 },
 {
  "id": "matematicas-v2-avanzado-60",
  "level": "avanzado",
  "family": "op-root",
  "prompt": "Una expresión representa el ajuste de un instrumento: (√81 − √25) × (−4) + 6. ¿Cuál es el ajuste?",
  "answer": -10,
  "objective": "OP-04",
  "anchor": 60,
  "decision": "dos raíces principales y producto con signo",
  "depth": "Expresión directa, raíz exacta; contraste con anclas no demuestra nivel avanzado.",
  "feedbackChecks": [
   "(9 − 5) × 4 + 6 = 22",
   "(9 + 5) × (−4) + 6 = −50",
   "(9 − 5) × (−4) − 6 = −22"
  ],
  "reviewF": false
 },
 {
  "id": "matematicas-v2-avanzado-75",
  "level": "avanzado",
  "family": "op-reconstruct",
  "prompt": "Tras retirar 4 paquetes de 9 piezas y añadir 3 paquetes de 7, un almacén tiene 58 piezas. ¿Cuántas tenía inicialmente?",
  "answer": 73,
  "objective": "OP-02",
  "anchor": 55,
  "decision": "reconstruir estado inicial invirtiendo dos cambios",
  "depth": "Razonamiento inverso sin ayuda; comparar con ruta y banco hermano.",
  "feedbackChecks": [
   "58 − 36 + 21 = 43",
   "58 + 36 = 94",
   "58 + 21 = 79"
  ],
  "reviewF": true
 }
].map(x=>[x.id,x]));
const files=['./operations-adjudication.mjs','../../tests/operationsR1-oracle.mjs','./MAT-ARIT-01-objective-map.json'];
export function assessOperation(q,e){
 const row=reviewed.get(q.id);
 if(!row||q.area!=='matematicas'||q.topic!=='Aritmética'||q.subtopic!=='Operaciones'||q.level!==row.level||q.familyId!==row.family||q.prompt!==row.prompt||q.bankVersion!==3||q.passage||q.visual)return null;
 if(e.content_hash!==digest(q)||e.check_hash!==fingerprint(q))throw Error('live identity drift '+q.id);
 const provenance=Object.fromEntries(files.map(p=>[p,digest(readFileSync(new URL(p,import.meta.url)).toString('base64'))]));
 const assessed={};
 const add=(k,reason,extra={})=>assessed[k]={status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[{content_hash:e.content_hash,source:'qa/certification/operations-adjudication.mjs',provenance}],...extra};
 add('A',row.objective+' — '+row.decision+'; «'+row.prompt+'». Guía PRE-U UNAH 2026 p. impresa '+row.anchor+'; ancla cualitativa.');
 add('D','Estímulo textual completo: «'+row.prompt+'». Datos, condición y resultado solicitado explícitos; no depende de representación visual.');
 let value,options;
 try{value=solveOperationR1(q.prompt);options=q.options.map(optionNumber);}catch{return assessed;}
 if(value!==row.answer||!Number.isFinite(value)||options.length!==4||options.some(v=>!Number.isFinite(v))||new Set(options).size!==4||!Number.isInteger(q.correct)||options[q.correct]!==value)return assessed;
 add('B','Oráculo independiente desde estímulo visible: '+value+'; alternativas '+JSON.stringify(options)+'; una única respuesta numérica equivalente.',{score:4,oracle_status:'VERIFIED'});
 const feedback=q.optionExplanations,wrong=q.options.map((v,i)=>({v,i})).filter(x=>x.i!==q.correct);
 if(feedback&&typeof q.explanation==='string'&&q.explanation.trim()&&wrong.every(x=>typeof feedback[x.i]==='string'&&feedback[x.i].endsWith(' '+q.explanation))){
  const matched=row.feedbackChecks.map(fragment=>wrong.filter(x=>feedback[x.i].slice(0,-q.explanation.length-1).includes(fragment)));
  if(matched.every(x=>x.length===1)&&new Set(matched.map(x=>x[0].i)).size===3){
   // Withhold C for the explicitly weak distractors and F for inadequately calibrated advanced items.
   if(!['matematicas-v2-basico-60','matematicas-v2-intermedio-15'].includes(q.id))add('C','Alternativas incorrectas individualmente distintas; '+wrong.map(x=>x.v+': '+feedback[x.i]).join(' | '));
   if(q.id!=='matematicas-v2-intermedio-15')add('E','Solución: '+q.explanation+'; retroalimentación causal por opción: '+wrong.map(x=>x.v+': '+feedback[x.i]).join(' | '));
  }
 }
 if(row.reviewF)add('F',row.depth+' Operación visible: '+row.decision+'; calibración cualitativa por nivel, no psicométrica.');
 return assessed;
}


 // R133: native per-ID candidate assessment, distinct from activation or publication.
 // The parser sees only the visible expression, never generator operands or key.
 export function evaluateR128Visible(source){
  const s=source.replace(/−/g,'-').replace(/\s/g,''),t=s.match(/\d+|[()+×÷-]/g)??[];
  if(!s||t.join('')!==s)throw Error('unsupported visible expression');
  let i=0,binary=0,depth=0,maxDepth=0;
  const atom=()=>{const x=t[i++];if(x==='('){depth++;maxDepth=Math.max(depth,maxDepth);const v=sum();if(t[i++]!==')')throw Error('unclosed group');depth--;return v;}if(x==='-')return -atom();if(!/^\d+$/.test(x??''))throw Error('expected integer');return Number(x);};
  const product=()=>{let v=atom();while(['×','÷'].includes(t[i])){const op=t[i++],b=atom();binary++;if(op==='÷'&&b===0)throw Error('division by zero');v=op==='×'?v*b:v/b;}return v;};
  const sum=()=>{let v=product();while(['+','-'].includes(t[i])){const op=t[i++],b=product();binary++;v=op==='+'?v+b:v-b;}return v;};
  const value=sum();if(i!==t.length||!Number.isSafeInteger(value))throw Error('incomplete or noninteger expression');
  return {value,binary,maxDepth};
 }
 export function assessR128Operation(q,e){
  if(!/^adm-r128-operaciones-(basico|intermedio|avanzado)-[0-4]-[0-9]$/.test(q.id)||q.bankVersion!==4||q.candidateOnly!==true||q.reviewStatus!=='REVIEW'||q.area!=='matematicas'||q.topic!=='Aritmética'||q.subtopic!=='Operaciones'||q.objective!=='OP-01'||q.passage||q.visual)return null;
  if(e.content_hash!==digest(q)||e.check_hash!==fingerprint(q))throw Error('R128 candidate identity drift '+q.id);
  const m=q.prompt.match(/^Determina el valor exacto de (.+)\.$/);
  if(!m)return null;
  let calc;try{calc=evaluateR128Visible(m[1]);}catch{return null;}
  const evidence=[{source:'qa/certification/operations-adjudication.mjs',content_hash:e.content_hash,check_hash:e.check_hash,criteria_revision:'7.10',source_page:6,method:'independent visible-expression parser'}];
  const out={},good=(k,reason,extra={})=>out[k]={status:'ASSESSED_SUFFICIENT',score:3,reason,evidence,...extra};
  good('A','OP-01: operaciones con números reales, Guía PRE-U UNAH 2026 p. impresa 6; expresión visible '+m[1]);
  good('D','Expresión íntegra, signo y agrupación explícitos; solicita valor exacto sin figura ni datos externos.');
  const num=x=>typeof x==='string'&&/^[-−]?\d+$/.test(x)?Number(x.replace('−','-')):NaN;
  const options=q.options?.map(num)??[];
  if(options.length!==4||options.some(v=>!Number.isSafeInteger(v))||new Set(options).size!==4||!Number.isInteger(q.correct)||options[q.correct]!==calc.value)return out;
  good('B','Reconstrucción independiente: '+m[1]+' = '+calc.value+'; cuatro alternativas numéricas distintas y una única clave.',{score:4,oracle_status:'VERIFIED'});
  const level=q.id.split('-')[3];
  if(level===q.level&&(level==='basico'?calc.binary===1:level==='intermedio'?calc.binary===2:calc.binary>=3)){
   good('F','Progresión relativa 7.10: '+calc.binary+' operaciones binarias, profundidad de agrupación '+calc.maxDepth+'; nivel '+q.level+'. Calibración cualitativa, no psicométrica.');
  }
  // The numerical cause is checked independently. Editorial plausibility and
  // causal wording remain separate, so these do not promote C/E.
  const errors=[];const solution=q.explanation;
  if(typeof solution==='string'&&solution.endsWith(m[1]+' = '+String(calc.value).replace('-','−')+'.')){
   for(let i=0;i<4;i++)if(i!==q.correct){
    const fb=q.optionExplanations?.[i];
    if(typeof fb!=='string'||!fb.endsWith(' '+solution))break;
    const cause=fb.slice(0,-solution.length-1).match(/^(.+?) Cálculo del error: (.+) = ([-−]?\d+)\.$/);
    if(!cause)break;
    let wrong;try{wrong=evaluateR128Visible(cause[2]).value;}catch{break;}
    if(wrong!==num(cause[3])||wrong!==options[i]||wrong===calc.value)break;
    errors.push({option:i,computed:wrong,expression:cause[2],cause:cause[1]});
   }
  }
  if(errors.length===3&&new Set(errors.map(x=>x.cause)).size===3){
   for(const k of ['C','E'])out[k]={status:'PARTIAL',score:null,reason:'Tres alternativas reconstruidas desde cálculos de error; revisión editorial causal aún requerida.',evidence:[...evidence,{errors}]};
   if(verifyR128Causes(m[1],q.level,solution,errors,calc.value)){
    for(const k of ['C','E'])out[k]={status:'ASSESSED_SUFFICIENT',score:3,reason:(k==='C'?'Tres distractores plausibles, distintos y derivados de errores de operación específicos. ':'Regla pertinente y retroalimentación causal con cada cálculo erróneo y solución. ')+errors.map(x=>x.cause+' '+x.expression+' = '+x.computed).join(' | '),evidence:[...evidence,{errors,review:'R137 exact visible transformation and editorial rule'}]};
   }
  }
  return out;
 }

// R137: independently reconstruct the specific error transformations from
// the visible expression. No generator import, no coefficients from ID.
// The reviewed wording and exact rule bind the numeric proof to its cause.
function reviewedR128Causes(expression,level){
 const s=expression.replace(/−/g,'-').replace(/\s/g,'');
 const patterns={
 basico:[
 [/^-(\d+)\+(\d+)$/,(a,b)=>['Suma enteros de signos opuestos: resta magnitudes y conserva el signo de la mayor.',[[a+'+'+b,'Se ignoró el signo negativo inicial.'],[a+'-'+b,'Se invirtió el signo de la diferencia.'],['-'+a+'-'+b,'Se restó el aumento en lugar de sumarlo.']]]],
 [/^(\d+)-(\d+)$/,(a,b)=>['La resta quita el segundo número del primero.',[[a+'+'+b,'Se sumó en lugar de restar.'],[b+'-'+a,'Se invirtió el orden de la resta.'],[a,'Se omitió el sustraendo.']]]],
 [/^(\d+)×(\d+)$/,(a,b)=>['Multiplica la cantidad de cada grupo por el número de grupos.',[[a+'+'+b,'Se sumaron los factores en lugar de multiplicarlos.'],[a+'×'+(Number(b)-1),'Se contó un grupo menos.'],[a+'×'+(Number(b)+1),'Se contó un grupo de más.']]]],
 [/^(\d+)÷(\d+)$/,(a,b)=>['Busca el cociente que multiplicado por el divisor recupera el dividendo.',[[a+'-'+b,'Se restó el divisor en lugar de repartir.'],[a+'×'+b,'Se multiplicó por el divisor en vez de dividir.'],[String(Number(a)/Number(b)+1),'Se aumentó el cociente en una unidad; al multiplicarlo por el divisor se excede el dividendo.']]]],
 [/^(\d+)\+(\d+)$/,(a,b)=>['Suma los dos valores positivos.',[[a+'-'+b,'Se restó el segundo sumando.'],[b+'-'+a,'Se invirtió y restó en vez de sumar.'],[a,'Se omitió el segundo sumando.']]]]
 ],
 intermedio:[
 [/^-(\d+)-\(-(\d+)\)\+(\d+)$/,(a,b,c)=>['Restar un negativo equivale a sumar su opuesto; después suma el último término.',[['-'+a+'-'+b+'+'+c,'Se restó la magnitud en vez de restar el número negativo.'],[a+'+'+b+'+'+c,'Se ignoró el signo inicial.'],['-'+a+'+'+b+'-'+c,'Se restó el último sumando.']]]],
 [/^(\d+)\+(\d+)×(\d+)$/,(a,b,c)=>['La multiplicación precede a la suma.',[['('+a+'+'+b+')×'+c,'Se sumó antes de multiplicar.'],[a+'+'+b+'+'+c,'Se sustituyó el producto por suma.'],[b+'×'+c,'Se omitió el primer sumando.']]]],
 [/^(\d+)×\((\d+)\+(\d+)\)$/,(a,b,c)=>['Resuelve el paréntesis completo antes de multiplicar.',[[a+'×'+b+'+'+c,'Se multiplicó solo el primer término del grupo.'],[a+'+'+b+'+'+c,'Se sustituyó el producto por suma.'],[a+'×'+c,'Se omitió el primer sumando del grupo.']]]],
 [/^(\d+)÷(\d+)×(\d+)$/,(a,b,c)=>['Multiplicación y división tienen igual prioridad y se evalúan de izquierda a derecha.',[[a+'÷'+b,'Se omitió la multiplicación final.'],[a+'÷'+b+'+'+c,'Se sumó el último factor.'],[a+'÷'+b+'×'+(Number(c)+1),'Se usó un factor una unidad mayor.']]]],
 [/^(\d+)-(\d+)×(\d+)$/,(a,b,c)=>['Calcula primero el producto; después réstalo del primer valor.',[['('+a+'-'+b+')×'+c,'Se restó antes de multiplicar.'],[a+'+'+b+'×'+c,'Se sumó el producto que debía restarse.'],[a+'-'+b+'-'+c,'Se sustituyó el producto por dos restas.']]]]
 ],
 avanzado:[
 [/^-(\d+)×\((\d+)-(\d+)\)\+(\d+)$/,(a,b,c,d)=>['Evalúa el grupo, multiplica por el factor negativo y suma el término final.',[[a+'×('+b+'-'+c+')+'+d,'Se omitió el signo negativo del factor.'],['-'+a+'×'+b+'-'+c+'+'+d,'No se distribuyó el factor a la resta interna.'],['-'+a+'×('+b+'-'+c+')-'+d,'Se restó el último sumando.']]]],
 [/^(\d+)-\((\d+)-(\d+)×\((\d+)\+(\d+)\)\)$/,(a,b,c,d,e)=>['Resuelve grupo interior y producto; la resta exterior invierte ambos términos del grupo.',[[a+'-'+b+'-'+c+'×('+d+'+'+e+')','Se mantuvo negativo el producto al quitar la resta exterior.'],[a+'+'+b+'-'+c+'×('+d+'+'+e+')','Se sumó el primer término del grupo y restó el producto.'],[a+'-'+b+'+'+c+'×'+d+'+'+e,'Se multiplicó solo el primer sumando interior.']]]],
 [/^(\d+)×\((\d+)\+(\d+)\)-(\d+)×(\d+)$/,(a,b,c,d,e)=>['Resuelve el grupo y ambos productos antes de restarlos.',[[a+'×'+b+'+'+c+'-'+d+'×'+e,'Se dejó el segundo sumando fuera del producto.'],[a+'×('+b+'+'+c+')+'+d+'×'+e,'Se sumó el producto final en vez de restarlo.'],[a+'×('+b+'+'+c+')','Se omitió el segundo producto.']]]],
 [/^(\d+)÷(\d+)×(\d+)-(\d+)×(\d+)$/,(a,b,c,d,e)=>['Evalúa división y multiplicación de izquierda a derecha; resta el otro producto.',[[a+'÷'+b+'×'+c+'+'+d+'×'+e,'Se sumó el segundo producto.'],[a+'÷'+b+'+'+c+'-'+d+'×'+e,'Se sumó el factor de la primera rama.'],[a+'÷'+b+'×'+c,'Se omitió el segundo producto.']]]],
 [/^(\d+)×(\d+)-(\d+)×\((\d+)-(\d+)\)\+(\d+)$/,(a,b,c,d,e,f)=>['Resuelve el grupo, ambos productos y las operaciones aditivas en el orden indicado.',[[a+'×'+b+'+'+c+'×('+d+'-'+e+')+'+f,'Se sumó el producto que debía restarse.'],[a+'×'+b+'-'+c+'×'+d+'+'+f,'Se omitió el segundo término del grupo.'],[a+'×'+b+'-'+c+'×('+d+'-'+e+')','Se omitió el último sumando.']]]]
 ]};
 for(const [pattern,make] of patterns[level]??[]){const m=s.match(pattern);if(m)return make(...m.slice(1));}
 return null;
}
function verifyR128Causes(expression,level,solution,errors,value){
 const design=reviewedR128Causes(expression,level);if(!design)return false;
 const [rule,expected]=design,normalize=s=>s.replace(/−/g,'-').replace(/\s/g,'');
 if(solution!==rule+' '+expression+' = '+String(value).replace('-','−')+'.')return false;
 if(expected.length!==3||errors.length!==3)return false;
 return expected.every(([expr,cause])=>{
  const matches=errors.filter(x=>x.cause===cause&&normalize(x.expression)===expr);
  return matches.length===1&&evaluateR128Visible(expr).value===matches[0].computed;
 });
}
