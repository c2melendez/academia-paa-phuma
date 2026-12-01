import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {operationsR3Candidates} from '../data/operationsR3Candidates.js';
import {capacityR55Candidates} from '../data/capacityR55Candidates.js';
import {capacityR56Candidates} from '../data/capacityR56Candidates.js';
import {capacityR57Candidates} from '../data/capacityR57Candidates.js';
import {geneticsIndependentCandidates} from '../data/geneticsIndependentCandidates.js';
import {execFileSync} from 'node:child_process';
// Frozen visible Play stimuli only, no answers, feedback or transferred PASS.
const cohort=[
 {
  "id": "math-m2-aritmetica-operaciones-clasificar-principiante-0",
  "hash": "8eebd0eca550de2176b051188e21d2a36e1eb390c66bcc7667348fbefd0e0b16",
  "operation": "resta-de-entero-negativo",
  "prompt": "Calcula 38 − (−7) − 4. ¿Cuál es el resultado?",
  "transfer": "56−(−4)−2"
 },
 {
  "id": "math-m2-aritmetica-operaciones-clasificar-principiante-1",
  "hash": "cf49f1e8de6e911e951138eb7ba1d4ced496598071180dc8badb2acb74281fcc",
  "operation": "resta-de-entero-negativo",
  "prompt": "Calcula 39 − (−8) − 4. ¿Cuál es el resultado?",
  "transfer": "60−(−4)−3"
 },
 {
  "id": "math-m2-aritmetica-operaciones-clasificar-principiante-2",
  "hash": "4b991963d8f9efb4efc1059d849f2c273e507392f81be509b35e133f2bdc8959",
  "operation": "resta-de-entero-negativo",
  "prompt": "Calcula 40 − (−9) − 4. ¿Cuál es el resultado?",
  "transfer": "64−(−4)−4"
 },
 {
  "id": "math-m2-aritmetica-operaciones-clasificar-principiante-3",
  "hash": "a9f1981eca8683acf63943c2d3d0d3c53666febf4c28bd7a09cc253a04272e79",
  "operation": "cociente-con-agrupacion",
  "prompt": "Calcula 90 ÷ (3 + 7). ¿Cuál es el resultado?",
  "transfer": "972÷(4+5)"
 },
 {
  "id": "math-m2-aritmetica-operaciones-clasificar-principiante-4",
  "hash": "b52390cf34e58b1f38f667764219041a150eafed56bbca1ad6c0d13e17bf10ff",
  "operation": "cociente-con-agrupacion",
  "prompt": "Calcula 132 ÷ (4 + 7). ¿Cuál es el resultado?",
  "transfer": "1500÷(4+6)"
 },
 {
  "id": "math-m2-aritmetica-operaciones-clasificar-principiante-5",
  "hash": "25711e58d3cb96ec1972aeaa51b821f07bca08f7579bee9c1839325361c768f3",
  "operation": "cociente-con-agrupacion",
  "prompt": "Calcula 180 ÷ (5 + 7). ¿Cuál es el resultado?",
  "transfer": "2814÷(7+7)"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-principiante-0",
  "hash": "5743b852c41a3152c028ba778c0c75d3a1d63e442988c055c26f09a3ccba072e",
  "operation": "division-producto-izquierda-derecha",
  "prompt": "Calcula 72÷4×3−4. ¿Cuál es el resultado?",
  "transfer": "360÷4×6−5"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-principiante-1",
  "hash": "5bed0a83d8e235201ff9cb1d3c4ab4f44a77dd3e3da4da2fa93e2c6a78477f20",
  "operation": "division-producto-izquierda-derecha",
  "prompt": "Calcula 105÷5×4−5. ¿Cuál es el resultado?",
  "transfer": "492÷4×7−6"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-principiante-2",
  "hash": "ee033ecf01681b5373e62c764b506de13b2cb66e673909c07f24038c1ae4b3e7",
  "operation": "division-producto-izquierda-derecha",
  "prompt": "Calcula 144÷6×5−6. ¿Cuál es el resultado?",
  "transfer": "648÷4×8−2"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-principiante-3",
  "hash": "dc67d7c6924393ef09cbb74a03201d3d6a438d96ab989b59eb80c30dc9ae4865",
  "operation": "enteros-desplazamiento-signos",
  "prompt": "Un ascensor parte del nivel −24, sube 7 niveles y baja 2. ¿En qué nivel termina?",
  "transfer": "−42+4−2"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-principiante-4",
  "hash": "d66a73a0c8fea9f61580ef6073ea63390bde2eecbb225fbdb440cc5554c155e3",
  "operation": "enteros-desplazamiento-signos",
  "prompt": "Un ascensor parte del nivel −27, sube 8 niveles y baja 3. ¿En qué nivel termina?",
  "transfer": "−45+4−3"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-principiante-5",
  "hash": "c5eb75714172f354a032bb80b174d8c12dac280be38263d7411ee5bac05d5b4e",
  "operation": "enteros-desplazamiento-signos",
  "prompt": "Un ascensor parte del nivel −30, sube 9 niveles y baja 4. ¿En qué nivel termina?",
  "transfer": "−48+4−4"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-principiante-6",
  "hash": "283e1385f39e7628acad7f4d86cb9a9a87e6483e8a6ac56aeb33c0f19c9f3f48",
  "operation": "precedencia-sin-parentesis",
  "prompt": "Calcula 24+7×2. ¿Cuál es el resultado?",
  "transfer": "42+4×2"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-principiante-7",
  "hash": "273ac85accb0f4a54249e0bf007e54ff90cf23d46d6e297262b2a2815a70f0c1",
  "operation": "precedencia-sin-parentesis",
  "prompt": "Calcula 27+8×3. ¿Cuál es el resultado?",
  "transfer": "45+4×3"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-principiante-8",
  "hash": "fd71bb9cbf54f161fdaf88c56dd7d5603133d4c7e8a3465f9ccd457044803d44",
  "operation": "precedencia-sin-parentesis",
  "prompt": "Calcula 30+9×4. ¿Cuál es el resultado?",
  "transfer": "48+4×4"
 },
 {
  "id": "math-m2-aritmetica-operaciones-clasificar-intermedio-0",
  "hash": "2bd28e15a6dca2b25eff4a56b0915297eeec7d14e0edb7ed165e35d44277d35e",
  "operation": "presupuesto-dos-compras",
  "prompt": "Una persona tiene L 230. Compra 8 artículos a L 6 cada uno y otro artículo por L 13. ¿Cuánto dinero le queda, en lempiras?",
  "transfer": "248−4×3−3"
 },
 {
  "id": "math-m2-aritmetica-operaciones-clasificar-intermedio-1",
  "hash": "4bc9440216cc6a5c7d8758137b14ee9ab2ee71308931e5552f0e8a41ad91e7d1",
  "operation": "presupuesto-dos-compras",
  "prompt": "Una persona tiene L 241. Compra 9 artículos a L 6 cada uno y otro artículo por L 16. ¿Cuánto dinero le queda, en lempiras?",
  "transfer": "259−4×4−3"
 },
 {
  "id": "math-m2-aritmetica-operaciones-clasificar-intermedio-2",
  "hash": "5995dc1aa19948a7cc92d04ab9b0b47dec0a92a155fb90abe2c5dc5d1cd1c9bb",
  "operation": "presupuesto-dos-compras",
  "prompt": "Una persona tiene L 252. Compra 10 artículos a L 6 cada uno y otro artículo por L 19. ¿Cuánto dinero le queda, en lempiras?",
  "transfer": "270−4×5−3"
 },
 {
  "id": "math-m2-aritmetica-operaciones-clasificar-intermedio-3",
  "hash": "8ded3aa11ae3eedadb8e60983a73a32461c1b9f88ecbbdff59b4c048fe6d41b2",
  "operation": "reconstruir-inventario-inicial",
  "prompt": "Un depósito termina con 135 unidades tras recibir 6 cajas de 4 unidades y retirar 11 unidades. ¿Cuántas unidades tenía antes de esos movimientos?",
  "transfer": "153−(4×8−6)"
 },
 {
  "id": "math-m2-aritmetica-operaciones-clasificar-intermedio-4",
  "hash": "8c2dca4095591cde1c91133b302132dadaad6a94d15491af420e247395451233",
  "operation": "reconstruir-inventario-inicial",
  "prompt": "Un depósito termina con 142 unidades tras recibir 7 cajas de 4 unidades y retirar 13 unidades. ¿Cuántas unidades tenía antes de esos movimientos?",
  "transfer": "160−(4×2−6)"
 },
 {
  "id": "math-m2-aritmetica-operaciones-clasificar-intermedio-5",
  "hash": "25977688403b9a7b4a614c1937b59b94b29112b414e99cc8dcc4e7f5b3849548",
  "operation": "reconstruir-inventario-inicial",
  "prompt": "Un depósito termina con 149 unidades tras recibir 8 cajas de 4 unidades y retirar 15 unidades. ¿Cuántas unidades tenía antes de esos movimientos?",
  "transfer": "167−(4×3−6)"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-intermedio-0",
  "hash": "085c51a2c3daaca3fca042fbee834d6201a540459efa75edb9f0e8b3e0843fec",
  "operation": "cambio-contextual-inventario",
  "prompt": "Una bodega tiene 18 cajas con 9 piezas cada una. Retira 3 cajas completas y agrega 2 piezas a cada caja restante. ¿Cuántas piezas quedan en total?",
  "transfer": "(36−4)×(4+5)"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-intermedio-1",
  "hash": "d11eae9d2b101727e570734d5543aee84764fe4f04ec3be60274b13dc287d16c",
  "operation": "cambio-contextual-inventario",
  "prompt": "Una bodega tiene 21 cajas con 10 piezas cada una. Retira 4 cajas completas y agrega 2 piezas a cada caja restante. ¿Cuántas piezas quedan en total?",
  "transfer": "(39−4)×(5+6)"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-intermedio-3",
  "hash": "99d6eebfa654fff6b4e5f79c1a9fef6f14b5c29996f61314f5dff4fbcdd9da87",
  "operation": "inventario-flujos-independientes",
  "prompt": "Entran 24 paquetes de 7 unidades y salen 2 paquetes de 4 unidades. ¿Cuál es el aumento neto de unidades?",
  "transfer": "43×5−2×4"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-intermedio-4",
  "hash": "cac6fdd94c2d4a3cfb600ba9001e9eb180055d11bd11f589bdacd6ae47030ea7",
  "operation": "inventario-flujos-independientes",
  "prompt": "Entran 27 paquetes de 8 unidades y salen 3 paquetes de 5 unidades. ¿Cuál es el aumento neto de unidades?",
  "transfer": "45×4−3×5"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-intermedio-5",
  "hash": "84f263810f845a0e3663f2b0b306a366085c862747591ca774e426770c77669b",
  "operation": "inventario-flujos-independientes",
  "prompt": "Entran 30 paquetes de 9 unidades y salen 4 paquetes de 6 unidades. ¿Cuál es el aumento neto de unidades?",
  "transfer": "48×4−4×6"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-intermedio-6",
  "hash": "935ccc7d122f58106b9df15174ba00e5a5add9e49513f459b011555dff59bc1f",
  "operation": "reparto-neto-exacto",
  "prompt": "Hay 24 cajas con 12 piezas cada una. Se retiran 2 grupos de 6 piezas y se reparte el resto entre 6 personas por igual. ¿Cuántas piezas recibe cada persona?",
  "transfer": "(42×4−7×4)÷4"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-intermedio-7",
  "hash": "b09cba0357f84b93b398ceaa636053f0b59114f8310ef992b9802ca89038c6ea",
  "operation": "reparto-neto-exacto",
  "prompt": "Hay 27 cajas con 14 piezas cada una. Se retiran 3 grupos de 7 piezas y se reparte el resto entre 7 personas por igual. ¿Cuántas piezas recibe cada persona?",
  "transfer": "(45×4−2×4)÷4"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-intermedio-8",
  "hash": "3258bb902d1efc9ea794a9ad1d0775efa6e4ae96fcb1582fbcb08a57af9e56d0",
  "operation": "reparto-neto-exacto",
  "prompt": "Hay 30 cajas con 16 piezas cada una. Se retiran 4 grupos de 8 piezas y se reparte el resto entre 8 personas por igual. ¿Cuántas piezas recibe cada persona?",
  "transfer": "(48×4−4×4)÷4"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-intermedio-9",
  "hash": "a752d59d2f6adb2011ba553851b80a4443a8dd00000742a9cd5c7193434087d0",
  "operation": "raiz-producto-suma-resta",
  "prompt": "Calcula √49 + 10 × 3 − 17. ¿Cuál es el resultado?",
  "transfer": "√16+67×5−5"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-intermedio-10",
  "hash": "37b83ea24e3addf78d08204dea2609820b3ea1907d3f6dc9e1886979d72a4c80",
  "operation": "raiz-producto-suma-resta",
  "prompt": "Calcula √64 + 11 × 4 − 20. ¿Cuál es el resultado?",
  "transfer": "√16+82×6−6"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-intermedio-11",
  "hash": "598edd359f4ce1c836479650c91d626a91e27c6df2af51af4ff6ec6aa6f1218d",
  "operation": "raiz-producto-suma-resta",
  "prompt": "Calcula √81 + 12 × 5 − 23. ¿Cuál es el resultado?",
  "transfer": "√16+99×7−2"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-avanzado-10",
  "hash": "29a8fa4ff84ee2f69ce91e1cb82d145efa04a60c46c26f12173bf00552d605fd",
  "operation": "raiz-producto-cociente-agrupado",
  "prompt": "Calcula 11 − √64 × 4 + (19 − 3) ÷ 4. ¿Cuál es el resultado?",
  "transfer": "29−√16×3+(27−9)÷3"
 },
 {
  "id": "math-m3-aritmetica-operaciones-clasificar-avanzado-11",
  "hash": "70f932921476f37d4df0c88aeb635d25fe8243e894eb5e34fe74dfcb6ccdca76",
  "operation": "raiz-producto-cociente-agrupado",
  "prompt": "Calcula 12 − √81 × 5 + (28 − 3) ÷ 5. ¿Cuál es el resultado?",
  "transfer": "30−√16×6+(30−18)÷6"
 }
];
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[−–—]/g,'-').replace(/×/g,'*').replace(/÷/g,'/').replace(/\[/g,'(').replace(/\]/g,')').replace(/\s+/g,'');
const atoms=s=>(norm(s).match(/[\d()+*/\-√]+/g)??[]).filter(x=>/\d/.test(x)&&/[+*/-]/.test(x)&&x.replace(/\D/g,'').length>=2);
const structure=s=>s.replace(/\d+/g,'#');
const words=s=>new Set(String(s).normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)??[]);
const similarity=(a,b)=>{const x=words(a),y=words(b);return [...x].filter(t=>y.has(t)).length/Math.max(1,new Set([...x,...y]).size)};
function compare(q,bank){
 const keys=[...new Set([...atoms(q.prompt),norm(q.transfer)])];
 const exact=[],structural=[],near=[];
 for(const s of bank){
  const fields=[s.prompt,s.passage,...(s.options??[])].filter(x=>typeof x==='string');
  const expr=fields.flatMap(atoms);
  const e=keys.filter(k=>expr.includes(k));
  const shaped=keys.filter(k=>expr.some(x=>structure(x)===structure(k)));
  if(fields.some(t=>norm(t)===norm(q.prompt))||e.length)exact.push({id:s.id,expressions:e,prompt:s.prompt});
  if(shaped.length)structural.push({id:s.id,expressions:shaped,prompt:s.prompt});
  if(s.area==='matematicas'&&s.topic==='Aritmética'&&s.subtopic==='Operaciones')near.push({id:s.id,prompt:s.prompt,score:similarity(q.prompt,s.prompt)});
 }
 return {id:q.id,hash:q.hash,exact,structural,near:near.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,3)};
}
test('R85 full-item bilateral evidence for 34 individually reviewed Play IDs',()=>{
 const candidates=[...operationsR3Candidates,...capacityR55Candidates,...capacityR56Candidates,...capacityR57Candidates,...geneticsIndependentCandidates],bank=[...BANK,...candidates];
 assert.equal(new Set(bank.map(x=>x.id)).size,bank.length);
 assert.equal(cohort.length,34);assert.equal(new Set(cohort.map(x=>x.id)).size,34);
 const rows=cohort.map(q=>compare(q,bank));
 for(const q of rows)console.log('R85_FULL_G_ID '+JSON.stringify(q));
 console.log('R85_FULL_G '+JSON.stringify({play:'61b08ad5eddd64aae528184b4f10927fc18b4317',sim:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),active:BANK.length,candidates:candidates.length,cohort:rows.length,exact:rows.filter(x=>x.exact.length).length,structural:rows.filter(x=>x.structural.length).length,semantic_pass:0}));
});
test('R85 detects equal mathematical stimuli even when question words change',()=>{
 const row={id:'test',hash:'fixture',prompt:'Calcula 42+3×7.',transfer:'5−(−3)'};
 const result=compare(row,[{id:'same',prompt:'¿Cuánto vale 42 + 3 × 7?',area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',options:['5−(−3)']},{id:'family',prompt:'Resuelve 21+4×8.'}]);
 assert.ok(result.exact.some(x=>x.id==='same'));assert.ok(result.structural.some(x=>x.id==='family'));
});
