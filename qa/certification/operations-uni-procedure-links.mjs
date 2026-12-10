// v1.11: exact reserved Operations cohort; no new PASS or historical receipt edits.
import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';
import {evaluateR128Visible} from './operations-adjudication.mjs';
import {reconstructStudyCoverage} from './operations-study-coverage-oracle.mjs';
const specs=[
  {
    "id": "adm-sim-exam-operaciones-basico-01",
    "objective": "OP-01",
    "family": "exam-op-signos",
    "level": "basico",
    "prompt": "Calcula −27 − (−9).",
    "options": [
      "−36",
      "18",
      "−9",
      "−18"
    ],
    "nodes": [
      "A11",
      "A12"
    ],
    "page": 60,
    "example": 50,
    "procedure": "Restar un negativo como suma del opuesto; signo del resultado.",
    "form": "DIRECT_CALC",
    "comparison": "Cálculo breve de selección única; menor carga que el ejemplo combinado.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-basico-02",
    "objective": "OP-01",
    "family": "exam-op-precedencia",
    "level": "basico",
    "prompt": "Calcula 84 ÷ 7 × 3 + 2.",
    "options": [
      "38",
      "6",
      "14",
      "36"
    ],
    "nodes": [
      "A3",
      "A2"
    ],
    "page": 60,
    "example": 50,
    "procedure": "Productos y cocientes de igual prioridad, después suma.",
    "form": "DIRECT_CALC",
    "comparison": "Cálculo combinado con cuatro resultados; misma demanda de orden.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-basico-03",
    "objective": "OP-02",
    "family": "exam-op-saldo",
    "level": "basico",
    "prompt": "Una cuenta tiene saldo de −36 lempiras. Se depositan 19 lempiras y se retiran 8 lempiras. ¿Cuál es el saldo final en lempiras?",
    "options": [
      "−63",
      "−25",
      "−17",
      "−9"
    ],
    "nodes": [
      "A1",
      "A18"
    ],
    "page": 55,
    "example": 33,
    "procedure": "Saldo con signo; entrada suma, salida resta.",
    "form": "CONTEXT_ANALOGUE",
    "comparison": "Modelo aritmético de cantidad restante en contexto; el ejemplo fuente usa capacidad y peso, no saldo negativo.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-basico-04",
    "objective": "OP-02",
    "family": "exam-op-reconstruccion",
    "level": "basico",
    "prompt": "Se empacan 7 bolsas con 14 fichas cada una y sobran 5 fichas. ¿Cuántas fichas había al inicio?",
    "options": [
      "93",
      "26",
      "103",
      "98"
    ],
    "nodes": [
      "A7",
      "A19"
    ],
    "page": 53,
    "example": 23,
    "procedure": "Cantidad por grupo por número de grupos más sobrante.",
    "form": "CONTEXT_ANALOGUE",
    "comparison": "Problema breve de costo compuesto: producto más cantidad fija; aquí el resultado es cantidad, no precio.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-basico-05",
    "objective": "OP-03",
    "family": "exam-op-distributiva",
    "level": "basico",
    "prompt": "Calcula 17 × (9 + 4) − 17 × 9.",
    "options": [
      "221",
      "153",
      "4",
      "68"
    ],
    "nodes": [
      "A5",
      "A14"
    ],
    "page": 60,
    "example": 50,
    "procedure": "Distribuir y cancelar productos opuestos; se acepta cálculo directo.",
    "form": "DIRECT_CALC",
    "comparison": "Pide valor numérico, no una demostración; el ejemplo fuente no exige factorizar.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-basico-06",
    "objective": "OP-03",
    "family": "exam-op-igualdad",
    "level": "basico",
    "prompt": "¿Qué número completa 6 × □ + 11 = 59?",
    "options": [
      "8",
      "48",
      "7",
      "10"
    ],
    "nodes": [
      "A16",
      "A23-R5"
    ],
    "page": 56,
    "example": 38,
    "procedure": "Aislar incógnita mediante inversas y comprobar.",
    "form": "FORM_DEPTH_REVIEW",
    "comparison": "La fuente plantea incógnitas en contexto; no demuestra la casilla simbólica aislada.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-basico-07",
    "objective": "OP-04",
    "family": "exam-op-raiz-fraccion",
    "level": "basico",
    "prompt": "Calcula √(49/64) − 1/8.",
    "options": [
      "3/8",
      "3/4",
      "7/8",
      "1"
    ],
    "nodes": [
      "A6",
      "A9"
    ],
    "page": 57,
    "example": 39,
    "procedure": "Raíz principal de fracción y resta en unidad común.",
    "form": "DIRECT_CALC",
    "comparison": "Operación combinada de raíz y fracciones, menor carga.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-basico-08",
    "objective": "OP-04",
    "family": "exam-op-raiz-signo",
    "level": "basico",
    "prompt": "Calcula √121 + (−15).",
    "options": [
      "−26",
      "4",
      "−4",
      "26"
    ],
    "nodes": [
      "A20",
      "A12"
    ],
    "page": 60,
    "example": 50,
    "procedure": "Raíz principal y suma de signo negativo.",
    "form": "DIRECT_CALC",
    "comparison": "Evaluación de radical y signo; menos pasos que la combinación fuente.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-intermedio-01",
    "objective": "OP-01",
    "family": "exam-op-grupo-negativo",
    "level": "intermedio",
    "prompt": "Calcula −(18 − 5 × 7) + 4.",
    "options": [
      "−13",
      "−87",
      "17",
      "21"
    ],
    "nodes": [
      "A13",
      "A11"
    ],
    "page": 60,
    "example": 50,
    "procedure": "Resolver grupo interior y cambiar signo exterior.",
    "form": "DIRECT_CALC",
    "comparison": "Cálculo combinado; añade agrupación y signo exterior.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-intermedio-02",
    "objective": "OP-01",
    "family": "exam-op-precedencia-grupos",
    "level": "intermedio",
    "prompt": "Calcula 150 ÷ (11 − 5) × (4 + 3) − 13.",
    "options": [
      "162",
      "12",
      "175",
      "−66/7"
    ],
    "nodes": [
      "A3",
      "A13"
    ],
    "page": 60,
    "example": 50,
    "procedure": "Calcular grupos antes de cociente y producto de izquierda a derecha.",
    "form": "DIRECT_CALC",
    "comparison": "Cálculo combinado; mayor agrupación que el ejemplo fuente.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-intermedio-03",
    "objective": "OP-02",
    "family": "exam-op-flujos",
    "level": "intermedio",
    "prompt": "Un tanque contiene 140 litros. Se extraen 4 recipientes de 13 litros y se agregan 3 recipientes de 9 litros. ¿Cuántos litros quedan?",
    "options": [
      "165",
      "115",
      "61",
      "88"
    ],
    "nodes": [
      "A18",
      "A19"
    ],
    "page": 55,
    "example": 33,
    "procedure": "Modelar retiradas y entradas por cantidad por grupo.",
    "form": "CONTEXT_ANALOGUE",
    "comparison": "Problema con cantidades por grupo y operaciones sobre total; la fuente usa límite de capacidad.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-intermedio-04",
    "objective": "OP-02",
    "family": "exam-op-reparto",
    "level": "intermedio",
    "prompt": "Se compran 6 paquetes de 18 unidades; se descartan 12 unidades y se reparten las restantes entre 8 personas por igual. ¿Cuántas unidades recibe cada persona?",
    "options": [
      "96",
      "15",
      "12",
      "27/2"
    ],
    "nodes": [
      "A19",
      "A7"
    ],
    "page": 55,
    "example": 33,
    "procedure": "Descontar primero y repartir el resto por igual.",
    "form": "CONTEXT_ANALOGUE",
    "comparison": "Restar cantidad no disponible y dividir por cantidad por grupo, como el modelo aritmético de capacidad.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-intermedio-05",
    "objective": "OP-03",
    "family": "exam-op-factor-comun",
    "level": "intermedio",
    "prompt": "Calcula 29 × 18 − 29 × 11 + 7 × 18 − 7 × 11.",
    "options": [
      "154",
      "1044",
      "203",
      "252"
    ],
    "nodes": [
      "A14",
      "A5"
    ],
    "page": 60,
    "example": 50,
    "procedure": "Agrupar factor común o calcular directamente productos y diferencia.",
    "form": "DIRECT_CALC",
    "comparison": "Selección de valor numérico; más productos que ejemplo fuente, no exige método único.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-intermedio-06",
    "objective": "OP-03",
    "family": "exam-op-divisor-faltante",
    "level": "intermedio",
    "prompt": "¿Qué número completa (25 × (14 + 6) − 25 × 14) ÷ □ = 30?",
    "options": [
      "5",
      "150",
      "30",
      "6"
    ],
    "nodes": [
      "A25-R5",
      "A16"
    ],
    "page": 56,
    "example": 38,
    "procedure": "Simplificar numerador y recuperar divisor desconocido; no hay ejemplo explícito de incógnita como divisor.",
    "form": "FORM_DEPTH_REVIEW",
    "comparison": "La fuente evalúa incógnita contextual, no divisor simbólico desconocido.",
    "pcGap": true
  },
  {
    "id": "adm-sim-exam-operaciones-intermedio-07",
    "objective": "OP-04",
    "family": "exam-op-racionales",
    "level": "intermedio",
    "prompt": "Calcula √(81/100) − 3/5 + 1/2.",
    "options": [
      "7/5",
      "4/5",
      "−1/5",
      "3/10"
    ],
    "nodes": [
      "A6",
      "A9"
    ],
    "page": 57,
    "example": 39,
    "procedure": "Raíz racional exacta y denominador común.",
    "form": "DIRECT_CALC",
    "comparison": "Mismo esquema de combinación de raíz y fracciones.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-intermedio-08",
    "objective": "OP-04",
    "family": "exam-op-producto-racional",
    "level": "intermedio",
    "prompt": "Calcula (−3/4 + 5/8) × 16.",
    "options": [
      "4",
      "−1/8",
      "−2",
      "22"
    ],
    "nodes": [
      "A9",
      "A20"
    ],
    "page": 57,
    "example": 39,
    "procedure": "Operar fracciones con signo y multiplicar el grupo.",
    "form": "DIRECT_CALC",
    "comparison": "Cálculo combinado racional; añade producto y signo.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-avanzado-01",
    "objective": "OP-01",
    "family": "exam-op-grupo-anidado",
    "level": "avanzado",
    "prompt": "Calcula 92 − [18 − 7 × (15 − 9)] + 24 ÷ (−6).",
    "options": [
      "64",
      "116",
      "120",
      "112"
    ],
    "nodes": [
      "A13",
      "A3"
    ],
    "page": 60,
    "example": 50,
    "procedure": "Resolver anidación, signos y cociente separado antes de suma/resta.",
    "form": "DIRECT_CALC",
    "comparison": "Cálculo combinado con más agrupaciones; no atribuir equivalencia psicométrica.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-avanzado-02",
    "objective": "OP-01",
    "family": "exam-op-signo-compuesto",
    "level": "avanzado",
    "prompt": "Calcula −(48 ÷ (−6) + 3 × (5 − 11)) − 2 × 9.",
    "options": [
      "8",
      "−44",
      "44",
      "26"
    ],
    "nodes": [
      "A13",
      "A12"
    ],
    "page": 60,
    "example": 50,
    "procedure": "Evaluar signos de productos/cocientes y aplicar signo exterior.",
    "form": "DIRECT_CALC",
    "comparison": "Cálculo combinado con negativos y agrupación; mayor carga.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-avanzado-03",
    "objective": "OP-02",
    "family": "exam-op-inversion-inventario",
    "level": "avanzado",
    "prompt": "Un inventario termina con 73 piezas después de retirar 5 grupos de 9 piezas y agregar 4 grupos de 7 piezas. ¿Cuántas piezas tenía inicialmente?",
    "options": [
      "45",
      "90",
      "56",
      "118"
    ],
    "nodes": [
      "A18",
      "A7"
    ],
    "page": 55,
    "example": 33,
    "procedure": "Reconstruir inventario invirtiendo entradas y salidas de grupos.",
    "form": "CONTEXT_ANALOGUE",
    "comparison": "Modelo aritmético contextual de total y cantidades por grupo; la fuente usa capacidad, no reconstrucción inversa.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-avanzado-04",
    "objective": "OP-02",
    "family": "exam-op-reserva-reparto",
    "level": "avanzado",
    "prompt": "Una cooperativa recibe 11 cajas de 16 cuadernos. Reserva 3 cajas completas, entrega 14 cuadernos y reparte el resto entre 6 equipos por igual. ¿Cuántos cuadernos recibe cada equipo?",
    "options": [
      "64/3",
      "71/3",
      "19",
      "27"
    ],
    "nodes": [
      "A19",
      "A18"
    ],
    "page": 55,
    "example": 33,
    "procedure": "Retirar grupos completos y unidades sueltas antes del reparto.",
    "form": "CONTEXT_ANALOGUE",
    "comparison": "Problema breve de disponibilidad y división; más restricciones que el ejemplo.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-avanzado-05",
    "objective": "OP-03",
    "family": "exam-op-equivalencia-orientada",
    "level": "avanzado",
    "prompt": "¿Qué número completa 14 × (26 − 9) + □ = 14 × (26 + 8)?",
    "options": [
      "−14",
      "476",
      "17",
      "238"
    ],
    "nodes": [
      "A8",
      "A14"
    ],
    "page": 56,
    "example": 38,
    "procedure": "Igualdad: diferencia entre lado derecho y parte conocida.",
    "form": "FORM_DEPTH_REVIEW",
    "comparison": "La fuente pide incógnita de un sistema contextual, no casilla simbólica con productos.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-avanzado-06",
    "objective": "OP-03",
    "family": "exam-op-divisor-desplazado",
    "level": "avanzado",
    "prompt": "¿Qué número completa (32 × (17 + 13) − 32 × 17) ÷ (□ − 3) = 52?",
    "options": [
      "11",
      "8",
      "5",
      "416"
    ],
    "nodes": [
      "A25-R5",
      "A23-R5"
    ],
    "page": 56,
    "example": 38,
    "procedure": "Simplificar numerador y recuperar divisor desplazado; falta ejemplo explícito de incógnita como divisor.",
    "form": "FORM_DEPTH_REVIEW",
    "comparison": "No se documenta esta forma simbólica ni su carga adicional en el ejemplo fuente.",
    "pcGap": true
  },
  {
    "id": "adm-sim-exam-operaciones-avanzado-07",
    "objective": "OP-04",
    "family": "exam-op-raices-producto",
    "level": "avanzado",
    "prompt": "Calcula √(144/169) × (−13/6) + √(25/49) − 2/7.",
    "options": [
      "−3",
      "−11/7",
      "17/7",
      "−9/7"
    ],
    "nodes": [
      "A6",
      "A9"
    ],
    "page": 57,
    "example": 39,
    "procedure": "Raíces racionales, producto con signo y suma/resta de fracciones.",
    "form": "DIRECT_CALC",
    "comparison": "Operación combinada con raíces y fracciones; más pasos que el ejemplo.",
    "pcGap": false
  },
  {
    "id": "adm-sim-exam-operaciones-avanzado-08",
    "objective": "OP-04",
    "family": "exam-op-raiz-racional-anidada",
    "level": "avanzado",
    "prompt": "Calcula (√225 − 7) × (−5/6 + 1/3) − √(4/9).",
    "options": [
      "−4",
      "−10/3",
      "−14/3",
      "31/3"
    ],
    "nodes": [
      "A20",
      "A9"
    ],
    "page": 57,
    "example": 39,
    "procedure": "Raíz exacta, grupo racional, producto y resta final.",
    "form": "DIRECT_CALC",
    "comparison": "Cálculo combinado con raíces y racionales; mayor carga, sin prueba empírica.",
    "pcGap": false
  }
];
const guide={file:'GUIA-PRE-U-UNAH-2026.pdf',sha256:'cd248afe2a90605b1037f3b2fa6d32f070a6a457a6c4830d24b6c6784eaeabf0',curriculum_printed_page:6,format_printed_page:4};
function inverseSupport(support){
 const node=support.find(n=>n.id==='OP-03-UNI-inverse-divisor');
 assert.ok(node&&node.objective_ids.length===1&&node.objective_ids[0]==='OP-03'&&/^[a-f0-9]{64}$/.test(node.hash),'missing native inverse divisor support');
 return node;
}
export function reviewOperationsV111Parity({bank,support,play_checkout}){
 assert.equal(play_checkout,'9edbb4d3add1921b70774e7c05deae72de5a45e2');
 assert.equal(bank.length,24);const by=new Map(bank.map(q=>[q.id,q]));assert.equal(by.size,24);
 assert.equal(new Set(support.map(x=>x.id)).size,support.length);
 const records=specs.map(s=>{
  const q=by.get(s.id);assert.ok(q,'missing reserved identity '+s.id);
  assert.equal(q.bankRole,'simulacro');assert.equal(q.objective,s.objective);assert.equal(q.level,s.level);assert.equal(q.familyId,s.family);
  assert.equal(q.prompt,s.prompt,'stale reserved stimulus '+s.id);assert.deepEqual(q.options,s.options,'stale reserved alternatives '+s.id);
  assert.equal(new Set(q.options).size,4);
  const evidence=s.nodes.map(id=>{const node=support.find(n=>n.id===id);assert.ok(node&&/^[a-f0-9]{64}$/.test(node.hash),'missing native taught node '+id);return {id,hash:node.hash,objective_ids:node.objective_ids};});
  assert.ok(evidence.some(e=>e.objective_ids.includes(s.objective)),'no relevant native node '+s.id);
  if(s.pcGap)evidence.push(inverseSupport(support));
  return {id:s.id,content_hash:digest(q),objective:s.objective,family:s.family,level:s.level,role:'simulacro',pc:{status:'CANDIDATE_SUPPORT_REVIEW',procedure:s.pcGap?s.procedure.replace('; no hay ejemplo explícito de incógnita como divisor.','.').replace('; falta ejemplo explícito de incógnita como divisor.','.')+' Nuevo puente: recuperar divisor no nulo y comprobar.':s.procedure,evidence,play_checkout},pf:{status:s.form==='FORM_DEPTH_REVIEW'?'FORM_DEPTH_REVIEW':'FORM_ANALOGUE_REVIEW',source:guide,printed_page:s.page,physical_page:s.page+1,example:s.example,comparison:s.comparison},new_pass:0};
 });
 return {authority:'OPERATIONS_V111_RESERVED_PC_PF_REVIEW_NO_PASS',records,pc_candidate_support:records.filter(x=>x.pc.status==='CANDIDATE_SUPPORT_REVIEW').length,pc_gap:records.filter(x=>x.pc.status==='PROCEDURE_GAP_REVIEW').length,pf_analogue:records.filter(x=>x.pf.status==='FORM_ANALOGUE_REVIEW').length,pf_depth_review:records.filter(x=>x.pf.status==='FORM_DEPTH_REVIEW').length,c09:'REVIEW',new_pass:0};
}

// A family is a reusable pedagogical explanation, not a decision. Match each
// visible expression to its own level-specific grammar and independent oracle.
const legacyFamilies={
 basico:[
 ['signos',/^−\d+ \+ \d+$/,'A1','Sumar enteros de signos opuestos.'],
 ['prioridad',/^\d+ − \d+$/,'A1','Restar cantidades en el orden pedido.'],
 ['agrupacion',/^\d+ × \d+$/,'A12','Producto como grupos iguales, sin exigir un grupo escrito.'],
 ['division',/^\d+ ÷ \d+$/,'A3','División como cociente de cantidades, divisor no nulo.'],
 ['combinadas',/^\d+ \+ \d+$/,'A1','Suma directa de cantidades.']],
 intermedio:[
 ['signos',/^−\d+ − \(−\d+\) \+ \d+$/,'A11','Restar negativo como sumar opuesto y continuar.'],
 ['prioridad',/^\d+ \+ \d+ × \d+$/,'A2','Producto antes de suma.'],
 ['agrupacion',/^\d+ × \(\d+ \+ \d+\)$/,'A2','Evaluar grupo antes de producto.'],
 ['division',/^\d+ ÷ \d+ × \d+$/,'A3','Igual prioridad de izquierda a derecha.'],
 ['combinadas',/^\d+ − \d+ × \d+$/,'A12','Producto antes de resta.']],
 avanzado:[
 ['signos',/^−\d+ × \(\d+ − \d+\) \+ \d+$/,'A12','Grupo, producto negativo y suma.'],
 ['prioridad',/^\d+ − \(\d+ − \d+ × \(\d+ \+ \d+\)\)$/,'A13','Grupos anidados y resta exterior.'],
 ['agrupacion',/^\d+ × \(\d+ \+ \d+\) − \d+ × \d+$/,'A2','Grupo y dos productos antes de diferencia.'],
 ['division',/^\d+ ÷ \d+ × \d+ − \d+ × \d+$/,'A3','Cociente y producto de izquierda a derecha, luego diferencia.'],
 ['combinadas',/^\d+ × \d+ − \d+ × \(\d+ − \d+\) \+ \d+$/,'A13','Grupo, productos y operaciones aditivas.']]
};
const studyFamilies={
 'basico/OP-02':['costo-unidades',53,23,'Multiplicar cantidad por precio unitario.','CONTEXT_ANALOGUE','La fuente combina longitud total, precio unitario y cargo fijo; aquí solo producto.'],
 'intermedio/OP-02':['descuento-envio',53,23,'Aplicar descuento por unidad, multiplicar, sumar cargo fijo una vez.','CONTEXT_ANALOGUE','La fuente combina costo variable y fijo; descuento agrega una resta pertinente.'],
 'avanzado/OP-02':['comparacion-descuento',53,23,'Comparar dos costos completos en orden solicitado.','CONTEXT_ANALOGUE','La fuente documenta costo compuesto; comparar dos tarifas incrementa la carga, no demuestra equivalencia psicométrica.'],
 'basico/OP-03':['termino-distributivo',56,38,'Distribuir y recuperar término faltante por diferencia.','FORM_DEPTH_REVIEW','La fuente solicita incógnita contextual; casilla simbólica no demostrada.'],
 'intermedio/OP-03':['factor-igualdad',56,38,'Extraer factor no nulo y aislar incógnita.','FORM_DEPTH_REVIEW','La fuente solicita incógnita contextual; igualdad simbólica no demostrada.'],
 'avanzado/OP-03':['igualdad-dos-miembros',56,38,'Distribuir, reunir incógnitas y comprobar por sustitución.','FORM_DEPTH_REVIEW','La fuente presenta dos relaciones en contexto; forma simbólica aislada y carga no demostradas.'],
 'basico/OP-04':['raiz-suma-fraccion',57,39,'Raíz principal exacta y sumar fracciones equivalentes.','DIRECT_CALC','Mismo esquema de cálculo de raíz y fracciones con menor carga.'],
 'intermedio/OP-04':['raiz-diferencia-producto',57,39,'Raíz principal, resta racional y producto de grupo.','DIRECT_CALC','Cálculo combinado de radical y fracciones con producto adicional.'],
 'avanzado/OP-04':['raices-cociente',57,39,'Raíces exactas y división por fracción no nula.','DIRECT_CALC','Cálculo combinado con carga adicional; no equivalencia psicométrica.']
};
export function reviewOperationsStudyV111Parity({bank,support,play_checkout}){
 assert.equal(play_checkout,'9edbb4d3add1921b70774e7c05deae72de5a45e2');
 assert.equal(bank.length,150);assert.equal(new Set(bank.map(q=>q.id)).size,150);
 assert.equal(new Set(bank.map(q=>q.prompt)).size,150);
 const counts=new Map();
 const records=bank.map(q=>{
  assert.equal(q.area,'matematicas');assert.equal(q.topic,'Aritmética');assert.equal(q.subtopic,'Operaciones');
  assert.ok(q.bankRole===undefined||q.bankRole==='estudio');assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);
  let nodes,procedure,page,example,form,comparison,key,depth;
  const legacy=legacyFamilies[q.level]?.find(([family,pattern])=>q.familyId==='r128-'+family&&pattern.test(q.prompt.replace(/^Determina el valor exacto de /,'').replace(/\.$/,'')));
  if(q.objective==='OP-01'){
   assert.ok(legacy&&/^Determina el valor exacto de .+\.$/.test(q.prompt),'unmapped Study expression '+q.id);
   const calc=evaluateR128Visible(q.prompt.slice('Determina el valor exacto de '.length,-1));key=String(calc.value).replace('-','−');
   assert.equal(calc.binary>=3?'avanzado':calc.binary===2?'intermedio':'basico',q.level,'relative depth mismatch '+q.id);
   nodes=[legacy[2]];procedure=legacy[3];page=60;example=50;form='DIRECT_CALC';comparison='Valor exacto de expresión, cuatro alternativas numéricas como el ancla de operación combinada; básico usa un paso, niveles superiores añaden carga pertinente.';depth={binary:calc.binary,maxDepth:calc.maxDepth};
  }else{
   const s=studyFamilies[q.level+'/'+q.objective];assert.ok(s,'unmapped Study family '+q.id);
   const result=reconstructStudyCoverage(q.prompt);assert.equal(q.familyId,'study-c09-'+s[0]);assert.equal(result.objective,q.objective);assert.equal(result.level,q.level);
   assert.deepEqual(q.repasoBridge,result.bridges);assert.ok(result.errors.every(v=>q.options.includes(v)),'visible distractor mismatch '+q.id);
   key=result.correct;nodes=result.bridges.filter(id=>id!==q.objective);
   [,page,example,procedure,form,comparison]=s;depth={level:q.level,qualitative:true};
  }
  assert.equal(q.options[q.correct],key,'visible oracle mismatch '+q.id);
  const evidence=nodes.map(id=>{const n=support.find(n=>n.id===id);assert.ok(n&&/^[a-f0-9]{64}$/.test(n.hash),'missing native Study node '+id);return n;});
  assert.ok(evidence.some(n=>n.objective_ids.includes(q.objective)),'missing relevant Study support '+q.id);
  const bucket=q.level+'/'+q.familyId;counts.set(bucket,(counts.get(bucket)??0)+1);
  return {id:q.id,content_hash:digest(q),objective:q.objective,family:q.familyId,level:q.level,role:'estudio',pc:{status:'CANDIDATE_SUPPORT_REVIEW',procedure,evidence,play_checkout},pf:{status:form==='FORM_DEPTH_REVIEW'?form:'FORM_ANALOGUE_REVIEW',source:guide,printed_page:page,physical_page:page+1,example,comparison},relative_depth:depth,variation_class:q.variationClass,new_pass:0};
 });
 assert.equal(counts.size,24);for(const [bucket,n] of counts)assert.equal(n,bucket.includes('/r128-')?7:5,'incomplete Study family '+bucket);
 return {authority:'OPERATIONS_V111_STUDY_PC_PF_REVIEW_NO_PASS',records,families:counts.size,pc_candidate_support:records.length,pf_analogue:records.filter(x=>x.pf.status==='FORM_ANALOGUE_REVIEW').length,pf_depth_review:records.filter(x=>x.pf.status==='FORM_DEPTH_REVIEW').length,c09:'REVIEW',new_pass:0};
}

// Native game inventory plus focal *decision* associations; never treat a linked
// assertion as full-item PC. PF is deliberately not required in Juegos.
export function reviewOperationsGameV111Parity({games,native,support,play_checkout}){
 assert.equal(play_checkout,'9edbb4d3add1921b70774e7c05deae72de5a45e2');
 assert.equal(games.length,450);assert.equal(native.length,450);
 const by=new Map(native.map(q=>[q.id,q.hash]));assert.equal(by.size,450);
 assert.equal(new Set(games.map(q=>q.id)).size,450);
 const buckets=new Map();const records=games.map(q=>{
  assert.match(q.hash ?? '', /^[a-f0-9]{64}$/, 'native game identity mismatch '+q.id);
  assert.equal(by.get(q.id),q.hash,'native game identity mismatch '+q.id);
  assert.ok(q.family&&['principiante','intermedio','avanzado'].includes(q.level)&&['clasificar','quiz','construir'].includes(q.mode));
  const key=q.level+'/'+q.mode; buckets.set(key,(buckets.get(key)??0)+1);
  assert.ok(Array.isArray(q.decisions)&&q.decisions.length<=3);
  if(q.decisions[0]?.kind==='RATIONAL_ASSERTION'){
   assert.equal(q.mode,'clasificar');assert.ok(['intermedio','avanzado'].includes(q.level));
   assert.equal(q.decisions.length,3);assert.ok(q.decisions.every(d=>d.kind==='RATIONAL_ASSERTION'));
   assert.deepEqual(q.decisions.map(d=>d.index).sort(),[0,1,2]);
   assert.equal(new Set(q.decisions.map(d=>d.hash)).size,3);
  }else if(q.level==='avanzado'){
   if(q.mode==='clasificar')assert.ok(q.decisions.length<=1);
   else if(q.decisions.length){
    assert.ok(['ADVANCED_RESULT','EQUATION_PRIMARY_PROMPT'].includes(q.decisions[0].kind));
    assert.equal(q.decisions.length,q.mode==='construir'?2:1);
    if(q.mode==='construir'){assert.equal(q.decisions[1].kind,'ADVANCED_INTERMEDIATE');assert.notEqual(q.decisions[0].hash,q.decisions[1].hash);}
   }
  }
  if(q.level!=='avanzado'&&q.mode==='clasificar'&&q.decisions.length){
   assert.equal(q.decisions.length,3);
   assert.deepEqual(q.decisions.map(d=>d.index).sort(),[0,1,2]);
   assert.equal(new Set(q.decisions.map(d=>d.hash)).size,3);
  }
  if(q.level!=='avanzado'&&q.mode!=='clasificar'&&q.decisions.length){
   const rational=q.decisions[0].kind==='RATIONAL_RESULT';
   assert.ok(rational||q.decisions[0].kind==='CALCULATION_RESULT');
   if(rational){assert.equal(q.level,'intermedio');assert.equal(q.decisions.length,q.mode==='construir'?2:1);}
   else assert.ok(q.decisions.length===(q.mode==='quiz'?1:q.decisions.length===2?2:1));
   if(q.decisions.length===2){assert.equal(q.mode,'construir');assert.equal(q.decisions[1].kind,rational?'RATIONAL_INTERMEDIATE':'CALCULATION_INTERMEDIATE');assert.notEqual(q.decisions[0].hash,q.decisions[1].hash);}
   assert.ok(q.decisions.length<=2);
  }
  const decisions=q.decisions.map(d=>{
   assert.ok(/^[a-f0-9]{64}$/.test(d.hash));
   if(['ADVANCED_RESULT','ADVANCED_INTERMEDIATE','EQUATION_PRIMARY_PROMPT'].includes(d.kind)){
    assert.equal(q.level,'avanzado');assert.notEqual(q.mode,'clasificar');
    if(d.kind==='ADVANCED_INTERMEDIATE')assert.equal(q.mode,'construir');
    assert.ok(['OP-03','OP-04'].includes(d.objective));
    assert.ok(/^[a-f0-9]{64}$/.test(d.review_source_hash)&&typeof d.procedure==='string'&&d.procedure.length>10);
    assert.ok(Array.isArray(d.nodes)&&d.nodes.length>=1&&new Set(d.nodes).size===d.nodes.length);
    const allowed=d.objective==='OP-03'?['A5','A8','A14','A15','A16','A21-R5','A22-R5','A23-R5','A25-R5']:['A6','A9','A20','A24-R5'];
    assert.ok(d.nodes.every(id=>allowed.includes(id)));
    if(d.kind==='EQUATION_PRIMARY_PROMPT'){assert.equal(d.node,'A23-R5');assert.equal(d.objective,'OP-03');assert.deepEqual(d.nodes,['A23-R5']);}
    const nodes=d.nodes.map(id=>{const n=support.find(x=>x.id===id);assert.ok(n&&/^[a-f0-9]{64}$/.test(n.hash),'missing game procedure support '+q.id+' '+id);return n;});
    assert.ok(nodes.every(n=>n.objective_ids.includes(d.objective)),'game support objective mismatch '+q.id);
    return {...d,support_hashes:Object.fromEntries(nodes.map(n=>[n.id,n.hash])),status:'CANDIDATE_DECISION_SUPPORT_REVIEW'};
   }
   if(['RATIONAL_RESULT','RATIONAL_INTERMEDIATE','RATIONAL_ASSERTION'].includes(d.kind)){
    assert.ok(d.kind==='RATIONAL_ASSERTION'?q.mode==='clasificar'&&['intermedio','avanzado'].includes(q.level):q.mode!=='clasificar'&&q.level==='intermedio');
    assert.equal(d.objective,'OP-04');assert.ok(/^[a-f0-9]{64}$/.test(d.review_source_hash)&&typeof d.procedure==='string'&&d.procedure.length>10);
    assert.ok(Array.isArray(d.nodes)&&d.nodes.length>=2&&new Set(d.nodes).size===d.nodes.length&&d.nodes.every(id=>['A6','A9','A20'].includes(id)));
    const nodes=d.nodes.map(id=>{const n=support.find(x=>x.id===id);assert.ok(n&&/^[a-f0-9]{64}$/.test(n.hash),'missing game procedure support '+q.id+' '+id);return n;});
    assert.ok(nodes.every(n=>n.objective_ids.includes('OP-04')),'game support objective mismatch '+q.id);
    return {...d,support_hashes:Object.fromEntries(nodes.map(n=>[n.id,n.hash])),status:'CANDIDATE_DECISION_SUPPORT_REVIEW'};
   }
   if(['CALCULATION_RESULT','CALCULATION_INTERMEDIATE'].includes(d.kind)){
    assert.ok(q.level!=='avanzado'&&q.mode!=='clasificar');
    assert.ok(['OP-01','OP-02'].includes(d.objective));
    assert.ok(/^[a-f0-9]{64}$/.test(d.review_source_hash)&&typeof d.procedure==='string'&&d.procedure.length>10);
    assert.ok(Array.isArray(d.nodes)&&d.nodes.length===1);
    const node=support.find(n=>n.id===d.nodes[0]);assert.ok(node&&/^[a-f0-9]{64}$/.test(node.hash),'missing game procedure support '+q.id);
    assert.ok(node.objective_ids.includes(d.objective),'game support objective mismatch '+q.id);
    return {...d,support_hashes:{[node.id]:node.hash},status:'CANDIDATE_DECISION_SUPPORT_REVIEW'};
   }
   if(d.kind==='BASIC_INTERMEDIATE_ASSERTION'){
    assert.ok(['principiante','intermedio'].includes(q.level));assert.equal(q.mode,'clasificar');
    assert.equal(d.objective,q.level==='principiante'?'OP-01':'OP-02');
    assert.ok(/^[a-f0-9]{64}$/.test(d.review_source_hash)&&typeof d.procedure==='string'&&d.procedure.length>10);
    assert.ok(Array.isArray(d.nodes)&&d.nodes.length&&new Set(d.nodes).size===d.nodes.length);
    const nodes=d.nodes.map(id=>{const n=support.find(x=>x.id===id);assert.ok(n&&/^[a-f0-9]{64}$/.test(n.hash),'missing game procedure support '+q.id+' '+id);return n;});
    assert.ok(nodes.every(n=>n.objective_ids.includes(d.objective)),'game support objective mismatch '+q.id);
    return {...d,support_hashes:Object.fromEntries(nodes.map(n=>[n.id,n.hash])),status:'CANDIDATE_DECISION_SUPPORT_REVIEW'};
   }
   assert.equal(q.level,'avanzado');
   const identity=d.kind==='UNIVERSAL_EQUIVALENCE_ASSERTION';
   assert.ok(identity||d.kind==='EQUATION_PRIMARY_PROMPT');
   if(identity)assert.equal(q.mode,'clasificar');
   assert.equal(d.node,identity?'OP-03-UNI-identity':'A23-R5');
   const node=support.find(x=>x.id===d.node);
   assert.ok(node&&node.objective_ids.includes('OP-03')&&/^[a-f0-9]{64}$/.test(node.hash),'missing game procedure support '+q.id);
   return {...d,procedure:identity?'Distribuir y comparar coeficiente y constante para todo entero.':'Reunir términos, despejar incógnita y comprobar.',support_hash:node.hash,status:'CANDIDATE_DECISION_SUPPORT_REVIEW'};
  });
  assert.ok(Array.isArray(q.numeric_decisions));
  if(q.numeric_decisions.length){assert.equal(q.mode,'clasificar');assert.ok(q.decisions.length<3);assert.ok(q.numeric_decisions.length+q.decisions.length<=3);}
  assert.equal(new Set(q.numeric_decisions.map(d=>d.index)).size,q.numeric_decisions.length);
  const numeric_decisions=q.numeric_decisions.map(d=>{
   assert.equal(d.kind,'NUMERIC_ASSERTION');assert.ok(Number.isInteger(d.index)&&d.index>=0&&d.index<3);
   assert.match(d.hash,/^[a-f0-9]{64}$/);assert.ok(!decisions.some(x=>x.hash===d.hash),'duplicate decision '+q.id);
   assert.match(d.review_source_hash,/^[a-f0-9]{64}$/);assert.ok(['OP-01','OP-04'].includes(d.objective));
   assert.ok(typeof d.procedure==='string'&&d.procedure.length>10);
   assert.ok(Array.isArray(d.nodes)&&d.nodes.length===3&&new Set(d.nodes).size===3);
   const allowed=d.objective==='OP-01'?['A2','A3','A11','A12','A13']:['A6','A9','A20'];
   assert.ok(d.nodes.every(id=>allowed.includes(id)));
   const nodes=d.nodes.map(id=>{const n=support.find(x=>x.id===id);assert.ok(n&&/^[a-f0-9]{64}$/.test(n.hash),'missing numeric support '+q.id+' '+id);return n;});
   assert.ok(nodes.every(n=>n.objective_ids.includes(d.objective)),'numeric support objective mismatch '+q.id);
   return {...d,support_hashes:Object.fromEntries(nodes.map(n=>[n.id,n.hash])),status:'CANDIDATE_DECISION_SUPPORT_REVIEW'};
  });
  assert.equal(new Set(numeric_decisions.map(d=>d.hash)).size,numeric_decisions.length);
  return {id:q.id,content_hash:q.hash,level:q.level,mode:q.mode,family:q.family,operation:q.operation,decisions,numeric_decisions,pc:'FULL_ITEM_REVIEW_PENDING',pf:'NOT_APPLICABLE_GAMES',new_pass:0};
 });
 assert.equal(buckets.size,9);for(const [k,n] of buckets)assert.equal(n,{principiante:30,intermedio:50,avanzado:70}[k.split('/')[0]]);
 const focal=records.filter(q=>q.decisions.length);
 const identity_claims=focal.filter(q=>q.decisions[0].kind==='UNIVERSAL_EQUIVALENCE_ASSERTION').length,equation_prompts=focal.filter(q=>q.decisions[0].kind==='EQUATION_PRIMARY_PROMPT').length;
 assert.equal(identity_claims,12);assert.equal(equation_prompts,3);
 const classification=focal.filter(q=>q.decisions[0].kind==='BASIC_INTERMEDIATE_ASSERTION');
 const basic_ids=classification.filter(q=>q.level==='principiante').length,intermediate_ids=classification.filter(q=>q.level==='intermedio').length;
 const calculation=focal.filter(q=>q.decisions[0].kind==='CALCULATION_RESULT');
 const calculation_ids=calculation.length,construction_intermediate=calculation.filter(q=>q.decisions.length===2).length;
 const calculation_buckets=Object.fromEntries(['principiante/quiz','principiante/construir','intermedio/quiz','intermedio/construir'].map(k=>[k,calculation.filter(q=>q.level+'/'+q.mode===k).length]));
 assert.equal(basic_ids,4);assert.equal(intermediate_ids,11);
 const basic_intermediate_claims=focal.flatMap(q=>q.decisions).filter(d=>d.kind==='BASIC_INTERMEDIATE_ASSERTION').length;
 assert.equal(basic_intermediate_claims,45);
 const rationalCalculations=focal.filter(q=>q.decisions[0].kind==='RATIONAL_RESULT'),rationalClassification=focal.filter(q=>q.decisions[0].kind==='RATIONAL_ASSERTION');
 const rational_calculation_ids=rationalCalculations.length,rational_construction_intermediate=rationalCalculations.filter(q=>q.decisions.length===2).length;
 const rational_classification_ids=rationalClassification.length,rational_classification_decisions=rationalClassification.flatMap(q=>q.decisions).length;
 assert.equal(rational_calculation_ids,18);assert.equal(rational_construction_intermediate,9);assert.equal(rational_classification_ids,9);assert.equal(rational_classification_decisions,27);
 const all_calculation_buckets=Object.fromEntries(Object.keys(calculation_buckets).map(k=>[k,calculation_buckets[k]+rationalCalculations.filter(q=>q.level+'/'+q.mode===k).length]));
 const advanced=focal.filter(q=>q.level==='avanzado'&&q.mode!=='clasificar');
 const advanced_calculation_ids=advanced.length,advanced_new_ids=advanced.filter(q=>q.decisions[0].kind==='ADVANCED_RESULT').length;
 const advanced_construction_intermediate=advanced.filter(q=>q.mode==='construir'&&q.decisions.length===2).length;
 const advanced_unmatched_ids=records.filter(q=>q.level==='avanzado'&&q.mode!=='clasificar'&&!q.decisions.length).map(q=>q.id);
 assert.equal(advanced_calculation_ids+advanced_unmatched_ids.length,140);assert.equal(advanced_new_ids+equation_prompts,advanced_calculation_ids);
 const numeric=records.filter(q=>q.numeric_decisions.length),numeric_ids=numeric.length,numeric_claims=numeric.flatMap(q=>q.numeric_decisions).length,numeric_new_ids=numeric.filter(q=>!q.decisions.length).length,numeric_all_three=numeric.filter(q=>q.numeric_decisions.length+q.decisions.length===3).length;
 const all_classification_decisions_linked=basic_ids+intermediate_ids+rational_classification_ids+numeric_all_three;
 return {authority:'OPERATIONS_GAME_FOCAL_PC_REVIEW_NO_PASS',inventory:records.length,focal_ids:focal.length+numeric_new_ids,identity_claims,equation_prompts,basic_ids,intermediate_ids,basic_intermediate_claims,all_classification_decisions_linked,calculation_ids,construction_intermediate,calculation_buckets,rational_calculation_ids,rational_construction_intermediate,rational_classification_ids,rational_classification_decisions,all_calculation_buckets,advanced_calculation_ids,advanced_construction_intermediate,advanced_new_ids,advanced_unmatched_ids,numeric_ids,numeric_claims,numeric_new_ids,numeric_all_three,unreviewed_ids:records.length-focal.length-numeric_new_ids,full_item_pc:0,pf:'NOT_APPLICABLE_GAMES',records,c09:'REVIEW',new_pass:0};
}

// Re-adjudicate affected criteria on unchanged *published* native payloads.
// This is a current dossier view, not a replacement for the historical receipt.
// Evidence is shared by compatible families but every ID has its own result.
export function revalidateOperationsV111({bank,parity,historical,play_checkout}){
 assert.equal(play_checkout,'9edbb4d3add1921b70774e7c05deae72de5a45e2');
 assert.equal(bank.length,174);assert.equal(parity.length,174);assert.equal(historical.length,174);
 const by=new Map(bank.map(q=>[q.id,q])),old=new Map(historical.map(q=>[q.id,q]));
 assert.equal(by.size,174);assert.equal(old.size,174);assert.equal(new Set(parity.map(q=>q.id)).size,174);
 const records=parity.map(p=>{
  const q=by.get(p.id),h=old.get(p.id);assert.ok(q&&h,'missing current/historical identity '+p.id);
  assert.equal(p.content_hash,digest(q));assert.equal(h.content_hash,p.content_hash,'historical payload drift '+p.id);
  assert.equal(h.semantic_status,'PASS_SEMANTIC');assert.equal(h.oracle_status,'VERIFIED');assert.equal(h.teacher_status,'PENDING');assert.equal(h.empirical_status,'NOT_RUN');
  assert.ok(h.publication&&/^[a-f0-9]{40}$/.test(h.publication.checkout)&&Number.isSafeInteger(h.publication.run??h.publication.ci_run),'missing historical publication '+p.id);
  assert.equal(p.level,q.level);assert.equal(p.objective,q.objective);assert.equal(p.family,q.familyId);assert.equal(p.role,q.bankRole??'estudio');
  assert.equal(p.pc.status,'CANDIDATE_SUPPORT_REVIEW');assert.equal(p.pc.play_checkout,play_checkout);
  assert.ok(p.pc.procedure&&p.pc.evidence.length&&p.pc.evidence.every(n=>/^[a-f0-9]{64}$/.test(n.hash)));
  assert.equal(p.pf.source.sha256,guide.sha256);assert.equal(p.pf.physical_page,p.pf.printed_page+1);
  assert.ok(['FORM_ANALOGUE_REVIEW','FORM_DEPTH_REVIEW'].includes(p.pf.status));assert.ok(p.pf.comparison);
  const prior=h.criteria;assert.ok([...'ABCDEFGH'].every(k=>prior[k]?.status==='ASSESSED_SUFFICIENT'&&[3,4].includes(prior[k].score)&&prior[k].evidence?.length),'incomplete historical criteria '+p.id);
  assert.equal(prior.B.oracle_status,'VERIFIED');
  const ev={source_ref:'qa/certification/operations-uni-procedure-links.mjs',authority:'ASSISTED_V111_IMPACT_ADJUDICATION',content_hash:p.content_hash,play_checkout,pc:p.pc,pf:p.pf};
  const assessed=(k,reason)=>({...prior[k],status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[...prior[k].evidence,ev]});
  // The four chapter rule sets and the optional OP-03 divisor bridge have
  // been inspected as actual taught content. A uses the visible operation,
  // checked against the independent historical oracle (B) on the same hash.
  const criteria={...prior,A:assessed('A','Guía PRE-U impresa 6, operaciones con reales. '+p.pc.procedure+' Las actividades y reglas de '+p.objective+' enseñan ese procedimiento y sus restricciones; la identidad conserva el oráculo independiente histórico y no exige conocimientos adicionales.'),
   F:assessed('F',prior.F.reason+' Revisión relativa v1.11: '+p.level+', '+p.pc.procedure+' '+(p.relative_depth?'Demanda visible: '+JSON.stringify(p.relative_depth)+'. ':'')+' Se conserva dificultad cualitativa dentro del techo curricular; no se exige originalidad de estructura ni equivalencia psicométrica.'),
   H:p.pf.status==='FORM_DEPTH_REVIEW'?{...prior.H,status:'PARTIAL',score:null,reason:prior.H.reason+' PF no demostrada: '+p.pf.comparison+' Conservar recibo histórico; corregir forma o justificar con ancla suficiente.',evidence:[...prior.H.evidence,ev]}:assessed('H','Se conserva la prueba de interfaz/publicación exacta: '+prior.H.reason+' Guía impresa '+p.pf.printed_page+' ejemplo '+p.pf.example+': '+p.pf.comparison+' El estímulo solicita un resultado numérico único en cuatro opciones, con distractores de operaciones y modelación ya contrastados individualmente en C/D. La carga se ajusta al nivel; la analogía no afirma equivalencia psicométrica.')};
  const gate=decideNativeDossier({id:p.id,criteria});
  assert.deepEqual(gate.pending,p.pf.status==='FORM_DEPTH_REVIEW'?['H']:[]);
  return {id:p.id,content_hash:p.content_hash,level:p.level,bank_role:p.role,criteria,...gate,historical_semantic_status:h.semantic_status,historical_publication:h.publication,teacher_status:h.teacher_status,empirical_status:h.empirical_status};
 });
 return {authority:'OPERATIONS_V111_IMPACT_ADJUDICATION_NO_NEW_PASS',records,reviewed:records.length,a_sufficient:records.filter(q=>q.criteria.A.status==='ASSESSED_SUFFICIENT').length,f_sufficient:records.filter(q=>q.criteria.F.status==='ASSESSED_SUFFICIENT').length,h_sufficient:records.filter(q=>q.criteria.H.status==='ASSESSED_SUFFICIENT').length,h_pending:records.filter(q=>q.pending.includes('H')).length,all_criteria_ready:records.filter(q=>q.decision==='SUBMIT_NATIVE_ADJUDICATION').length,historical_pass_preserved:records.length,new_pass:0,c09:'REVIEW'};
}

// Minimal PF repair: change only the 19 unsupported symbolic stems, preserving
// the historical bank and its receipt. Same arithmetic demand, newly visible
// context and causal feedback. No publication from this projection.
function contextualForm(q){
 const n=q.prompt.match(/\d+/g).map(Number);
 if(q.bankRole==='estudio'){
  if(q.level==='basico'){
   const [a,b,c]=n;
   return 'En un pedido de '+(b+c)+' artículos a L '+a+' cada uno ya se cobró el importe de '+b+' artículos. ¿Cuánto falta cobrar, en lempiras?';
  }
  if(q.level==='intermedio'){
   const [a,b,,,c]=n;
   return 'Hay '+a+' cajas con '+b+' piezas en cada una. Se agregan por igual más piezas a cada caja hasta tener '+a*c+' piezas en total. ¿Cuántas se agregaron a cada caja?';
  }
  const [a,b,c,d,e]=n;
  return 'Dos bodegas llenan la misma cantidad de cajas. La primera llena además '+b+' cajas; todas llevan '+a+' piezas cada una y se retiran '+c+' piezas sueltas. La segunda coloca '+d+' piezas por caja y agrega '+e+' piezas sueltas. Si quedan iguales cantidades de piezas, ¿cuántas cajas llenan en común?';
 }
 const suffix=q.id.slice('adm-sim-exam-operaciones-'.length);
 switch(suffix){
  case 'basico-06':return 'Para una actividad se paga una inscripción de L 11 y L 6 por cada boleto. Si el pago total fue L 59, ¿cuántos boletos se compraron?';
  case 'intermedio-06':return 'Se preparan 25 bolsas con 20 fichas cada una. Se retiran 14 fichas de cada bolsa y se reparten las restantes en grupos de 30 fichas. ¿Cuántos grupos completos se forman?';
  case 'avanzado-05':return 'Se preparan 14 bandejas de 26 piezas. Se retiran 9 piezas de cada bandeja. Para alcanzar un nuevo total equivalente a 14 bandejas de 34 piezas, ¿cuántas piezas deben agregarse al conjunto?';
  case 'avanzado-06':return 'Un centro recibe 32 cajas de 30 cuadernos. Se apartan 17 cuadernos de cada caja. De los equipos inscritos, 3 se retiran; cada equipo restante recibe 52 cuadernos y no sobran. ¿Cuántos equipos estaban inscritos inicialmente?';
  default:throw Error('unsupported PF repair '+q.id);
 }
}
// Independent reconstruction reads only the *new* visible statement, never the
// old expression, generator parameters, key or the candidate's explanations.
export function reconstructOperationsContextualForm(prompt){
 const parsed=re=>re.exec(prompt)?.slice(1).map(Number);
 let n,answer,wrong,solution,page,example;
 const out=()=>({answer:String(answer).replace('-','−'),wrong:wrong.map(([v,reason])=>[String(v).replace('-','−'),reason]),solution,printed_page:page,example});
 if(n=parsed(/^En un pedido de (\d+) artículos a L (\d+) cada uno ya se cobró el importe de (\d+) artículos\. ¿Cuánto falta cobrar, en lempiras\?$/)){
  const [total,price,paid]=n;assert.ok(total>paid&&paid>0&&price>0);
  answer=(total-paid)*price;wrong=[[total-paid,'Confundiste cantidad de artículos con su importe.'],[paid*price,'Calculaste el importe ya cobrado.'],[total*price,'Calculaste todo el pedido sin descontar lo cobrado.']];
  solution='El pedido cuesta '+total+' × '+price+' = '+total*price+' lempiras y se cobraron '+paid*price+'. Falta '+total*price+' − '+paid*price+' = '+answer+' lempiras.';page=53;example=23;return out();
 }
 if(n=parsed(/^Hay (\d+) cajas con (\d+) piezas en cada una\. Se agregan por igual más piezas a cada caja hasta tener (\d+) piezas en total\. ¿Cuántas se agregaron a cada caja\?$/)){
  const [boxes,old,total]=n;assert.ok(boxes>0&&total%boxes===0&&total>boxes*old);const current=total/boxes;
  answer=current-old;wrong=[[current+old,'Sumaste el contenido anterior en vez de restarlo.'],[current,'Calculaste el contenido final, no el aumento por caja.'],[total-boxes*old,'Calculaste el aumento de todas las cajas, no de una.']];
  solution='Cada caja termina con '+total+' ÷ '+boxes+' = '+current+' piezas. Resta las '+old+' que ya tenía: '+answer+'.';page=55;example=33;return out();
 }
 if(n=parsed(/^Dos bodegas llenan la misma cantidad de cajas\. La primera llena además (\d+) cajas; todas llevan (\d+) piezas cada una y se retiran (\d+) piezas sueltas\. La segunda coloca (\d+) piezas por caja y agrega (\d+) piezas sueltas\. Si quedan iguales cantidades de piezas, ¿cuántas cajas llenan en común\?$/)){
  const [extra,rateA,remove,rateB,add]=n;assert.ok(rateA>rateB);
  const match=Array.from({length:1000},(_,x)=>x).filter(x=>(x+extra)*rateA-remove===x*rateB+add);assert.equal(match.length,1);answer=match[0];
  const raw=(v,d)=>{assert.ok(d>0);const g=(a,b)=>b?g(b,a%b):Math.abs(a)||1;const k=g(v,d);return d/k===1?String(v/k):v/k+'/'+d/k;};
  wrong=[[raw(add-extra*rateA-remove,rateA-rateB),'Restaste nuevamente las piezas retiradas al aislar la cantidad.'],[(rateA-rateB)*answer,'Aislaste el producto, pero no dividiste por la diferencia de piezas por caja.'],[add,'Confundiste las piezas sueltas de la segunda bodega con el número de cajas.']];
  solution='Si x es el número común de cajas, la igualdad es '+rateA+'(x + '+extra+') − '+remove+' = '+rateB+'x + '+add+'. Al reunir términos, '+(rateA-rateB)+'x = '+(add-extra*rateA+remove)+', de donde x = '+answer+'. Ambas bodegas quedan con '+(rateB*answer+add)+' piezas.';page=56;example=38;return out();
 }
 if(n=parsed(/^Para una actividad se paga una inscripción de L (\d+) y L (\d+) por cada boleto\. Si el pago total fue L (\d+), ¿cuántos boletos se compraron\?$/)){
  const [fixed,price,total]=n;assert.ok(price>0&&(total-fixed)%price===0);answer=(total-fixed)/price;
  wrong=[[total-fixed,'Descontaste la inscripción, pero faltó dividir por el precio de cada boleto.'],[answer-1,'Con esa cantidad se paga menos que el total indicado.'],[answer+2,'Con esa cantidad se paga más que el total indicado.']];
  solution='Se pagaron '+total+' − '+fixed+' = '+(total-fixed)+' lempiras por los boletos. Divide entre '+price+': '+answer+' boletos.';page=53;example=23;return out();
 }
 if(n=parsed(/^Se preparan (\d+) bolsas con (\d+) fichas cada una\. Se retiran (\d+) fichas de cada bolsa y se reparten las restantes en grupos de (\d+) fichas\. ¿Cuántos grupos completos se forman\?$/)){
  const [bags,size,remove,group]=n;assert.ok(group>0&&size>remove&&(bags*(size-remove))%group===0);const remaining=bags*(size-remove);answer=remaining/group;
  wrong=[[remaining,'Calculaste todas las fichas restantes, no el número de grupos.'],[group,'Confundiste las fichas por grupo con el número de grupos.'],[size-remove,'Calculaste las fichas restantes de una sola bolsa.']];
  solution='Quedan '+size+' − '+remove+' = '+(size-remove)+' fichas por bolsa, '+remaining+' en total. Forma grupos de '+group+': '+remaining+' ÷ '+group+' = '+answer+'.';page=55;example=33;return out();
 }
 if(n=parsed(/^Se preparan (\d+) bandejas de (\d+) piezas\. Se retiran (\d+) piezas de cada bandeja\. Para alcanzar un nuevo total equivalente a (\d+) bandejas de (\d+) piezas, ¿cuántas piezas deben agregarse al conjunto\?$/)){
  const [count,initial,remove,targetCount,target]=n;assert.equal(count,targetCount);assert.ok(initial>remove&&target>initial);
  const current=count*(initial-remove),desired=count*target;answer=desired-current;
  wrong=[[count*(target-initial-remove),'Restaste la pérdida al incremento en lugar de recuperarla.'],[desired,'Calculaste el total deseado, no lo que falta agregar.'],[target-initial+remove,'Calculaste la diferencia por bandeja, no la del conjunto.']];
  solution='El total actual es '+count+' × ('+initial+' − '+remove+') = '+current+'. La meta es '+count+' × '+target+' = '+desired+'. Deben agregarse '+desired+' − '+current+' = '+answer+' piezas.';page=53;example=23;return out();
 }
 if(n=parsed(/^Un centro recibe (\d+) cajas de (\d+) cuadernos\. Se apartan (\d+) cuadernos de cada caja\. De los equipos inscritos, (\d+) se retiran; cada equipo restante recibe (\d+) cuadernos y no sobran\. ¿Cuántos equipos estaban inscritos inicialmente\?$/)){
  const [boxes,size,remove,withdraw,perTeam]=n;assert.ok(perTeam>0&&size>remove&&(boxes*(size-remove))%perTeam===0);
  const remaining=boxes*(size-remove),teams=remaining/perTeam;answer=teams+withdraw;
  wrong=[[teams,'Calculaste los equipos que permanecen, sin recuperar los retirados.'],[teams-withdraw,'Restaste los equipos retirados en vez de sumarlos.'],[remaining,'Confundiste la cantidad de cuadernos con el número de equipos.']];
  solution='Quedan '+boxes+' × ('+size+' − '+remove+') = '+remaining+' cuadernos. Se reparten entre '+remaining+' ÷ '+perTeam+' = '+teams+' equipos. Antes del retiro había '+teams+' + '+withdraw+' = '+answer+' equipos.';page=55;example=33;return out();
 }
 throw Error('unsupported contextual PF stem');
}
export function projectOperationsV111FormRepairs({bank,impact}){
 assert.equal(bank.length,174);assert.equal(impact.records.length,174);
 const affected=new Map(impact.records.filter(q=>q.pending.includes('H')).map(q=>[q.id,q]));
 assert.equal(affected.size,19);
 const changes=[];
 const rows=bank.map(q=>{
  const a=affected.get(q.id);if(!a)return q;
  assert.deepEqual(a.pending,['H']);assert.equal(digest(q),a.content_hash);assert.equal(q.objective,'OP-03');
  const prompt=contextualForm(q),o=reconstructOperationsContextualForm(prompt);
  assert.equal(q.options[q.correct],o.answer,'changed arithmetic key '+q.id);
  assert.deepEqual([...q.options.filter((_,i)=>i!==q.correct)].sort(),o.wrong.map(x=>x[0]).sort(),'changed distractor model '+q.id);
  const reasons=new Map(o.wrong);
  const candidate={...q,prompt,explanation:o.solution,wrongExplanation:o.solution,optionExplanations:Object.fromEntries(q.options.map((v,i)=>[i,v===o.answer?o.solution:reasons.get(v)+' '+o.solution])),bankVersion:q.bankVersion+1,candidateOnly:true,reviewStatus:'REVIEW',semantic_status:'REVIEW',variationClass:'REPAIRED_CANDIDATE'};
  assert.notEqual(digest(q),digest(candidate));assert.notEqual(q.prompt,candidate.prompt);
  changes.push({id:q.id,role:q.bankRole,level:q.level,predecessor_hash:digest(q),content_hash:digest(candidate),source:guide,printed_page:o.printed_page,physical_page:o.printed_page+1,example:o.example,reason:'Reparación de forma: relación aritmética contextual, cuatro opciones y cantidad única solicitada. Misma clave y tres errores de procedimiento reconstruidos desde el nuevo contexto. Sin equivalencia psicométrica.',invalidated:[...'ABCDEFGH'],oracle_subcheck:'VISIBLE_EXACT_RECONSTRUCTION',decision:'REVIEW',new_pass:0});
  return candidate;
 });
 assert.equal(changes.length,19);assert.equal(changes.filter(q=>q.role==='estudio').length,15);assert.equal(changes.filter(q=>q.role==='simulacro').length,4);
 assert.equal(new Set(rows.map(q=>q.prompt)).size,174);
 return {authority:'OPERATIONS_V111_FORM_REPAIR_CANDIDATE_NO_PASS',rows,changes,new_pass:0,publication_authorized:false};
}


// Local adjudication of the observed family signals, not a global G receipt.
// A repeated template is permitted by v1.11 only when the actual numerical
// task changes, the learner must calculate anew and the result is checked.
function studyContextDecision(q){
 const patterns={
  basico:/^En un pedido de (\d+) artículos a L (\d+) cada uno ya se cobró el importe de (\d+) artículos\. ¿Cuánto falta cobrar, en lempiras\?$/,
  intermedio:/^Hay (\d+) cajas con (\d+) piezas en cada una\. Se agregan por igual más piezas a cada caja hasta tener (\d+) piezas en total\. ¿Cuántas se agregaron a cada caja\?$/,
  avanzado:/^Dos bodegas llenan la misma cantidad de cajas\. La primera llena además (\d+) cajas; todas llevan (\d+) piezas cada una y se retiran (\d+) piezas sueltas\. La segunda coloca (\d+) piezas por caja y agrega (\d+) piezas sueltas\. Si quedan iguales cantidades de piezas, ¿cuántas cajas llenan en común\?$/
 };
 const m=patterns[q.level]?.exec(q.prompt);assert.ok(m,'unsupported controlled study decision '+q.id);
 const data=m.slice(1).map(Number),[a,b,c,d,e]=data;
 const operands=q.level==='basico'?[a-c,b]:q.level==='intermedio'?[c,a,b]:[b-d,e-a*b+c];
 const result=q.level==='basico'?operands[0]*operands[1]:q.level==='intermedio'?c/a-b:operands[1]/operands[0];
 assert.ok(Number.isSafeInteger(result)&&result>0);
 const oracle=reconstructOperationsContextualForm(q.prompt);
 assert.equal(String(result),oracle.answer);assert.equal(q.options.filter(v=>v===oracle.answer).length,1);assert.equal(q.options[q.correct],oracle.answer);
 assert.deepEqual(q.options.filter((_,i)=>i!==q.correct).sort(),oracle.wrong.map(x=>x[0]).sort());
 return {data,operands,result,operation:q.level==='basico'?'RESTO_POR_PRECIO':q.level==='intermedio'?'TOTAL_ENTRE_CAJAS_MENOS_ANTERIOR':'IGUALDAD_DE_DOS_TOTALES'};
}
export function reviewOperationsV111LocalVariants({projection,screen}){
 assert.equal(projection.changes.length,19);assert.equal(projection.rows.length,174);
 const changes=new Map(projection.changes.map(x=>[x.id,x])),bank=new Map(projection.rows.map(x=>[x.id,x]));
 const observations=new Map(screen.map(x=>[x.id,x]));
 assert.equal(screen.length,19);assert.equal(observations.size,19);
 const records=[],pairs=new Set();
 for(const r of screen){
  const q=bank.get(r.id),change=changes.get(r.id);assert.ok(q&&change);
  assert.equal(r.hash,digest(q));assert.equal(change.content_hash,r.hash);assert.equal(r.compared,685);
  assert.equal(q.candidateOnly,true);assert.equal(q.objective,'OP-03');assert.equal(q.semantic_status,'REVIEW');
  if(q.bankRole==='simulacro'){
   assert.deepEqual(r.signals,[]);records.push({id:q.id,hash:r.hash,role:q.bankRole,decision:'NO_SCREEN_SIGNAL_NOT_G_PASS',peers:[],new_pass:0});continue;
  }
  assert.equal(q.bankRole,'estudio');const decision=studyContextDecision(q);
  const family=projection.rows.filter(p=>changes.has(p.id)&&p.bankRole==='estudio'&&p.level===q.level);
  assert.equal(family.length,5);
  assert.deepEqual(r.signals.map(s=>s.peer).sort(),family.filter(p=>p.id!==q.id).map(p=>p.id).sort());
  const peers=r.signals.map(s=>{
   const p=bank.get(s.peer),other=observations.get(s.peer);assert.ok(p&&other);
   assert.equal(s.peer_hash,digest(p));assert.equal(s.peer_hash,other.hash);
   assert.equal(s.exact,false);assert.equal(s.compound,false);assert.equal(s.part,null);assert.ok(s.near>0&&s.near<1);
   assert.ok(other.signals.some(x=>x.peer===q.id&&x.peer_hash===r.hash),'missing reciprocal screen');
   const comparison=studyContextDecision(p);
   assert.equal(comparison.operation,decision.operation);
   assert.notDeepEqual(comparison.data,decision.data,'same visible data');
   // A change in a merely decorative input cannot be used to resolve G.
   assert.notDeepEqual(comparison.operands,decision.operands,'same operative quantities');
   pairs.add([q.id,p.id].sort().join('|'));
   return {id:p.id,hash:s.peer_hash,operation:decision.operation,operands:comparison.operands,decision:'CONTROLLED_CONSOLIDATION_DISTINCT_OPERANDS',reason:'Misma relación aritmética y carga cualitativa; cambian los operandos que el alumno debe reconstruir y calcular. No es permutación de opciones.'};
  });
  records.push({id:q.id,hash:r.hash,role:q.bankRole,level:q.level,decision:'LOCAL_SIGNAL_ADJUDICATED_CONTROLLED_VARIANT',operation:decision.operation,operands:decision.operands,peers,full_G_pending:true,new_pass:0});
 }
 assert.equal(pairs.size,30);assert.equal(records.filter(x=>x.peers.length===4).length,15);
 return {authority:'OPERATIONS_V111_LOCAL_VARIANT_REVIEW_NO_PASS',records,distinct_pairs:pairs.size,screen_only_exam:4,full_G_pending:19,new_pass:0};
}


// Repair only the material defect in the previously screened advanced item.
// Preserve the predecessor and its evidence; the successor needs fresh review.
export function repairOperationsV111AdvancedExam({projection}){
 const id='adm-sim-exam-operaciones-avanzado-05';
 assert.equal(projection.authority,'OPERATIONS_V111_FORM_REPAIR_CANDIDATE_NO_PASS');
 assert.equal(projection.rows.length,174);
 const old=projection.rows.find(q=>q.id===id);
 assert.ok(old&&old.candidateOnly&&old.semantic_status==='REVIEW');
 assert.equal(digest(old),'c4a1c15dc9053b3c93bc342605800aba25d58565b022c1fc0b989be09cd07f7f');
 assert.equal(old.options[old.correct],'238');
 assert.equal(old.correct,3);
 // A negative number of added pieces was eliminable without doing the math.
 // Compare independently sized groups; no new curricular prerequisite.
 const prompt='Se preparan 14 bandejas de 26 piezas. Se retiran 9 piezas de cada bandeja. Para alcanzar un nuevo total equivalente a 17 bandejas de 28 piezas, ¿cuántas piezas deben agregarse al conjunto?';
 const parsed=/^Se preparan (\d+) bandejas de (\d+) piezas\. Se retiran (\d+) piezas de cada bandeja\. Para alcanzar un nuevo total equivalente a (\d+) bandejas de (\d+) piezas, ¿cuántas piezas deben agregarse al conjunto\?$/.exec(prompt);
 assert.ok(parsed);
 const [count,initial,remove,targetCount,target]=parsed.slice(1).map(Number);
 const current=count*(initial-remove),desired=targetCount*target,answer=desired-current;
 const options=[desired-count*initial,desired,targetCount*(target-(initial-remove)),answer].map(String);
 assert.equal(new Set(options).size,4);
 assert.ok(options.every(v=>Number.isSafeInteger(Number(v))&&Number(v)>0));
 assert.equal(options[old.correct],old.options[old.correct]);
 const explanation='Quedan '+count+' × ('+initial+' − '+remove+') = '+current+' piezas. La meta es '+targetCount+' × '+target+' = '+desired+'. Faltan '+desired+' − '+current+' = '+answer+' piezas.';
 const optionExplanations={
  0:'Restaste el total inicial, sin descontar las piezas retiradas. '+explanation,
  1:'Calculaste el total deseado, no las piezas que faltan. '+explanation,
  2:'Usaste la cantidad de bandejas de la meta también para el total actual. '+explanation,
  3:explanation
 };
 const candidate={...old,prompt,options,explanation,wrongExplanation:explanation,optionExplanations,bankVersion:old.bankVersion+1};
 const hash=digest(candidate);
 assert.notEqual(hash,digest(old));
 return {rows:projection.rows.map(q=>q.id===id?candidate:q),change:{id,predecessor_hash:digest(old),content_hash:hash,reason:'Distractor negativo eliminable por unidad física; dos totales con distinto número de bandejas requieren modelación y resta, sin añadir conocimientos ajenos a OP-03.',invalidated:[...'ABCDEFGH'],decision:'REVIEW',new_pass:0},publication_authorized:false,new_pass:0};
}
