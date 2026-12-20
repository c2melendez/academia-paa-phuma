// Independent, identity-bound assisted review for the six new Study successors.
 // Reopen A-F, never inherit predecessor scores. F and H are adjudicated independently.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {digest,fingerprint} from './incremental-index.mjs';
import {projectCellUniCoverageRepairs,projectCellUniSingleDecisionRepair} from './cell-uni-coverage-repairs.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';
import {readNativeAdmissionSegment as readCurrentNativeSegment} from './native-admission-segment-current.mjs';
const source='qa/certification/cell-uni-current-study-dossiers.mjs';
const sourceHash=createHash('sha256').update(readFileSync(new URL('../../'+source,import.meta.url))).digest('hex');
const hPath='qa/certification/evidence/ADM-cell-uni-current-study-h-observed.json';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export function recoverCurrentStudyH({projection=projectCellUniCoverageRepairs(),reader=read,receipt=JSON.parse(reader(hPath))}={}){
 const r=receipt;assert.equal(r.authority,'EXECUTED_CELL_UNI_CURRENT_STUDY_H_NO_PASS');
 assert.deepEqual([r.run,r.job,r.head,r.checkout,r.conclusion,r.artifact,r.artifact_digest],[47722978002,146314663959,'13f3081adb7d4e1f7d7e97890230b61b3ea459ce','2f7bf6f202c7c8b9fbf35b126d38c750fd93c13b','success',16018213471,'sha256:42b282c5fcae707380e83c687006611b73928b25775f5a696dd476a048e87b1e']);
 assert.deepEqual(Object.fromEntries(Object.entries(r.pins).filter(([k])=>k!=='data/questionBank.js')),{"src/main.js":"2647960f1560756bfcecf367aaaeab3ba0609ac1","src/feedback.js":"7d395346b32b6fc0f7a9b064dcc57f9ebcafefbf","scripts/build-current.mjs":"f313d5ba8ffdf9c632686971540f2969861bde1d","scripts/publish-r128.mjs":"efb7293096fb874ac3344c51197b2de48f170e54","scripts/publish-study-c09.mjs":"12e1847967e3a6b8c36c6c2a7e826794cbe3f2da","scripts/audit-cell-study-repaired-browser.mjs":"d968f700686f993d9f972e411e525a61e75b3069"});
 for(const [p,h] of Object.entries(r.pins)){if(p==='data/questionBank.js')continue;assert.equal(blob(reader(p)),h,'stale browser dependency '+p);}
 assert.deepEqual(r.summary,{ids:6,response_paths:24,correct:6,distractor:18,new_pass:0});
 assert.equal(r.fixture_only,true);assert.equal(r.publication_authorized,false);assert.equal(r.new_pass,0);
 const expected=new Map([...projection.changes,...projection.coverage_changes].map(q=>[q.id,q]));
 const by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(expected.size,6);assert.equal(r.records.length,6);assert.equal(new Set(r.records.map(q=>q.id)).size,6);
 return r.records.map(x=>{
  const q=by.get(x.id),change=expected.get(x.id);assert.ok(q&&change);assert.equal(digest(q),change.content_hash);
  assert.equal(x.bank_role,'estudio');assert.equal(x.level,q.level);assert.equal(x.correct_path,true);assert.equal(x.distractor_path,true);
  assert.equal(x.fixture_only,true);assert.equal(x.semantic_status,'REVIEW');assert.equal(x.new_pass,0);
  assert.deepEqual([...x.all_option_paths].sort(),[0,1,2,3]);assert.equal(x.all_option_paths[0],q.correct);
  const current=x.content_hash===digest(q);
  if(!current){assert.equal(x.id,'adm-estudio-celula-intermedio-002');assert.equal(x.content_hash,change.prior_candidate_hash);}
  return {id:x.id,content_hash:digest(q),observed_content_hash:x.content_hash,current,criterion:current?{status:'ASSESSED_SUFFICIENT',score:3,reason:'Ejecución real aislada en UI compilada de las cuatro respuestas, opciones, foco y retroalimentación; no acredita selector público ni publicación.',evidence:[{source_ref:hPath,source_sha256:sha(reader(hPath)),content_hash:digest(q),run:r.run,job:r.job,checkout:r.checkout,artifact:r.artifact,artifact_digest:r.artifact_digest,fixture_only:true}]}:{status:'PARTIAL',score:null,reason:'El recibo corresponde a la versión anterior; no transferir H a la huella corregida.',evidence:[{source_ref:hPath,content_hash:digest(q),observed_content_hash:x.content_hash,run:r.run,artifact:r.artifact}]}};
 });
}
const hContinuationPath='qa/certification/evidence/ADM-cell-uni-current-study-h-continuation.json';
export function recoverCurrentStudyHContinuation({projection=projectCellUniCoverageRepairs(),reader=read,receipt=JSON.parse(reader(hContinuationPath))}={}){
 const previous=recoverCurrentStudyH({projection,reader}),r=receipt;
 assert.equal(r.authority,'EXECUTED_CELL_UNI_CURRENT_STUDY_H_CONTINUATION_NO_PASS');
 assert.deepEqual([r.run,r.job,r.head,r.checkout,r.conclusion,r.artifact,r.artifact_digest],[47727284813,146328355414,'dd671e43bb9a4da5feed5355c19f8e4666524632','83ee586307eedb09eae0c35a0b710cc93a83ed48','success',16019978149,'sha256:020f9be85c7f72650f47da52b075e83568bc080bd6b17f6823439b34a842b5cb']);
 assert.equal(r.prior_receipt,hPath);assert.deepEqual(Object.fromEntries(Object.entries(r.pins).filter(([k])=>k!=='data/questionBank.js')),{"src/main.js":"2647960f1560756bfcecf367aaaeab3ba0609ac1","src/feedback.js":"7d395346b32b6fc0f7a9b064dcc57f9ebcafefbf","scripts/build-current.mjs":"f313d5ba8ffdf9c632686971540f2969861bde1d","scripts/publish-r128.mjs":"efb7293096fb874ac3344c51197b2de48f170e54","scripts/publish-study-c09.mjs":"12e1847967e3a6b8c36c6c2a7e826794cbe3f2da","scripts/audit-cell-study-repaired-browser.mjs":"d968f700686f993d9f972e411e525a61e75b3069","scripts/audit-cell-uni-current-browser.mjs":"dc6c9afddbc7b98c6ab94157820c41b073278cae",".github/workflows/adm-cell-uni-current-h.yml":"2185ac330f3f7f86bfdcc1a9e0d5dc4d91916430"});
 for(const [p,h] of Object.entries(r.pins)){
  if(p==='data/questionBank.js')continue;
  // Historical observer source is preserved byte-for-byte; runtime UI,
  // selector, feedback, workflow and compiler dependencies stay live-pinned.
  const path=p==='scripts/audit-cell-uni-current-browser.mjs'?'qa/certification/evidence/historical-cell-uni-current-browser.mjs.txt':p;
  const bytes=reader(path);
  const historical=p==='.github/workflows/adm-cell-uni-current-h.yml'?historicalSingleWitness(p,bytes):bytes;
  assert.equal(blob(historical),h,'stale continuation browser dependency '+p);
 }
 assert.deepEqual(r.summary,{ids:6,response_paths:24,correct:6,distractor:18,new_pass:0});
 assert.equal(r.fixture_only,true);assert.equal(r.publication_authorized,false);assert.equal(r.new_pass,0);
 const by=new Map(projection.rows.map(q=>[q.id,q])),prior=new Map(previous.map(q=>[q.id,q]));
 assert.equal(r.records.length,6);assert.equal(new Set(r.records.map(q=>q.id)).size,6);
 return r.records.map(x=>{
  const q=by.get(x.id),p=prior.get(x.id);assert.ok(q&&p);
  assert.equal(x.content_hash,digest(q),'stale continued H '+x.id);
  assert.equal(x.bank_role,'estudio');assert.equal(x.level,q.level);assert.equal(x.correct_path,true);assert.equal(x.distractor_path,true);assert.equal(x.fixture_only,true);assert.equal(x.semantic_status,'REVIEW');assert.equal(x.new_pass,0);
  assert.deepEqual([...x.all_option_paths].sort(),[0,1,2,3]);assert.equal(x.all_option_paths[0],q.correct);
  if(p.current)return p;
  assert.equal(x.id,'adm-estudio-celula-intermedio-002');assert.equal(x.content_hash,'5fc14644aa1082f7e45a59ef2da5f00a48e0748d95b882ac564e78dbf763a765');
  return {id:x.id,content_hash:digest(q),observed_content_hash:x.content_hash,current:true,criterion:{status:'ASSESSED_SUFFICIENT',score:3,reason:'Nueva ejecución real aislada de las cuatro opciones de la identidad corregida; conserva los cinco recibos compatibles. No acredita publicación.',evidence:[{source_ref:hContinuationPath,source_sha256:sha(reader(hContinuationPath)),content_hash:digest(q),run:r.run,job:r.job,checkout:r.checkout,artifact:r.artifact,artifact_digest:r.artifact_digest,fixture_only:true}]}};
 });
}
const materialComparisons = new Map([
  ['adm-estudio-celula-basico-023', {
    peer: 'adm-simulacro-celula-basico-004',
    peerHash: '9cf362be54a48a50c6450b2cf5fb928c1ce78a837ed05f606bc50e16952f1c23',
    reasoning: 'La adición de azúcares permite reconocer modificación química. El reservado pide dirigir dos cargas a destinos diferentes. Comparten organelo, pero se resuelven con propiedades diferentes.',
  }],
  ['adm-estudio-celula-intermedio-001', {
    peer: 'adm-estudio-celula-intermedio-005',
    peerHash: '9db43967b8f47b9fe7a5b2ee116f9112b9a4c18e836700a55fa927c83c4446a6',
    reasoning: 'El primero distingue crecimiento individual y proliferación mediante volumen y recuento. El segundo explica un recuento constante compensando divisiones y pérdidas. Contar divisiones por sí solo no resuelve ambos.',
  }],
  ['adm-estudio-celula-intermedio-002', {
    peer: 'adm-estudio-celula-intermedio-001',
    peerHash: '73ba71d957759d981f2140225d00e3c2807f6273d646f8e2f7a410e06d4bf7c8',
    reasoning: 'Conservar el número de células es un control en el ensayo de contracción. En el otro caso, número y volumen son las dos mediciones que permiten distinguir crecimiento y proliferación.',
  }],
  ['adm-estudio-celula-intermedio-034', {
    peer: 'adm-estudio-celula-intermedio-048',
    peerHash: 'fed0d44489a9e811960ae7ec22a42d47a31323814bfd2b43a0bb5af2348d6735',
    reasoning: 'La separación en fracciones ya se ejecutó y limita qué puede inferirse sobre la célula intacta. El otro reactivo entrega solo el ATP total y exige seleccionar las mediciones que aún faltan.',
  }],
  ['adm-estudio-celula-intermedio-048', {
    peer: 'adm-estudio-celula-avanzado-026',
    peerHash: '6316641c87c26d7f5e70d588ef7876f3133cad65e0e388f0755b434dd50a5848',
    reasoning: 'Seleccionar una medición discriminante exige reconocer dos explicaciones compatibles con el mismo total. En el contraste cuantitativo ya se conoce la igualdad de aportes mitocondriales y debe calcularse el resto.',
  }],
  ['adm-estudio-celula-avanzado-026', {
    peer: 'adm-estudio-celula-intermedio-034',
    peerHash: 'd33b8d9e70667c68852e43e5241cd0823150598485d2751316b2b131b04d2018',
    reasoning: 'El balance 72 − 24 = 48 y 60 − 48 = 12 depende de una igualdad medida entre cultivos. El ensayo con fracciones no permite inferir esos aportes cuantitativos en células intactas.',
  }],
]);
const gPath='qa/certification/evidence/ADM-cell-uni-current-study-g-screen.json';
// The observed run is immutable historical evidence, not a fresh scan of all peers.
// A zero-signal screen cannot resolve material originality by itself.
export function recoverCurrentStudyGScreen({projection=projectCellUniCoverageRepairs(),reader=read,receipt=JSON.parse(reader(gPath))}={}){
 const r=receipt;assert.equal(r.authority,'EXECUTED_CELL_UNI_CURRENT_STUDY_G_SCREEN_NO_PASS');
 assert.deepEqual([r.run,r.job,r.head,r.checkout,r.play_checkout,r.conclusion,r.artifact,r.artifact_digest,r.new_pass],[47752007531,146406771277,'90e14a9842a25e38bfdfe64dd4e4c7ec8ae485c8','33ad98a48ab5d69d58aad21b8bf16982403fb689','faea731f2fa24ad86b0afb92a79e708bffac5615','success',16030843346,'sha256:5e8a913b7112db6afcab2119320e7eeb1a6d13691aa6b1d1b1dd7585171472e4',0]);
 assert.deepEqual(r.observed_pins,{"scripts/adm-uni-successors-bilateral.mjs":"d0d480771160d721788964e0ab8abd8f3ac180d2",".github/workflows/adm-uni-successor-bilateral.yml":"69c152dc4d0444ecac3f852938c4945d24470a66"});
 const canonical=projectCellUniCoverageRepairs(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(projection.rows.length,168);assert.equal(by.size,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale current Study G scope '+q.id);
 const expected=new Map([...canonical.changes,...canonical.coverage_changes].map(q=>[q.id,q.content_hash]));
 assert.equal(expected.size,6);assert.equal(r.records.length,6);assert.equal(new Set(r.records.map(q=>q.id)).size,6);
 return r.records.map(x=>{
  const q=by.get(x.id);assert.ok(q&&expected.has(x.id));assert.equal(x.hash,expected.get(x.id));assert.equal(x.hash,digest(q));
  assert.equal(x.role,'STUDY_CANDIDATE');assert.equal(x.level,q.level);assert.equal(x.objective,q.objective);assert.equal(x.compared,697);assert.equal(x.individual_play_peers,450);assert.deepEqual(x.signals,[]);assert.equal(x.decision,'REVIEW_MATERIAL');assert.equal(x.new_pass,0);
  const comparison = materialComparisons.get(x.id);
  const peer = by.get(comparison.peer);
  assert.ok(peer && digest(peer) === comparison.peerHash, 'stale material comparison ' + comparison.peer);
  const localReview = {
    source_ref: source, source_sha256: sourceHash, content_hash: x.hash,
    peer_id: peer.id, peer_content_hash: comparison.peerHash, reasoning: comparison.reasoning,
    authority: 'ASSISTED_PAIR_REVIEW_ONLY',
  };
  return {id:x.id,criterion:{status:'PARTIAL',score:null,reason:'Cribado histórico de 697 pares sin señales, incluidas subdecisiones de 450 Juegos, para esta huella exacta. Se contrastó la decisión pedagógica de un par identificado. Continúan pendientes los demás pares y la admisión.',evidence:[{source_ref:gPath,source_sha256:sha(reader(gPath)),content_hash:x.hash,run:r.run,job:r.job,checkout:r.checkout,play_checkout:r.play_checkout,artifact:r.artifact,artifact_digest:r.artifact_digest,compared:x.compared,signals:0,authority:'SCREEN_ONLY_NO_PASS'},localReview]}};
 });
}
const cases=[
 ['basico-023','CE-03','basico','Modificar químicamente una proteína que ya se ha fabricado',
  'La cadena polipeptídica ya existe; añadir una cadena de azúcares modifica su estructura química, sin demostrar cambio de destino.',
  ['Fabricar por primera vez la cadena de aminoácidos','Copiar la información del ADN nuclear','Producir ATP mediante respiración aerobia'],
  ['El registro comienza después de traducción.','No se describe replicación de ADN.','La incorporación de azúcares no demuestra producción respiratoria.'],
  'Reconocer una función por una observación directa, no reconstruir la vía secretora.',
  'Estructura y funciones celulares; proteínas ya sintetizadas.'],
 ['intermedio-001','CE-01','intermedio','A muestra crecimiento individual sin aumento del número; B muestra proliferación aunque el volumen medio no aumente',
  'En A el recuento y las identidades se conservan y aumenta volumen. En B 40/20=2 y se observan divisiones aunque el volumen medio final no cambie.',
  ['A y B muestran proliferación porque aumenta alguna medida','Solo A prolifera porque sus células aumentan de volumen','B no puede mostrar proliferación mientras el volumen medio permanezca igual'],
  ['El seguimiento descarta unidades nuevas en A.','La medida de volumen no sustituye el recuento y B registra divisiones.','La estabilidad de volumen medio es compatible con más unidades.'],
  'Aplicar dos criterios observables a dos cultivos, distinguiendo cantidad y tamaño.',
  'Teoría celular y división; no pretende identificar fases de mitosis o meiosis.'],
 ['intermedio-002','CE-01','intermedio','La función del tejido depende de la actividad de sus células; conservar su organización no garantiza conservar su función',
  'Número y organización permanecen constantes; fuerza y contracción disminuyen y se recuperan conjuntamente. Se respalda la dependencia de la función tisular respecto de actividad celular; no se infiere el mecanismo de coordinación.',
  ['La fuerza disminuye porque desaparecen las células del fragmento','Una célula aislada puede realizar por sí sola toda la función del músculo','La organización conservada garantiza fuerza constante'],
  ['El enunciado conserva el número celular.','No se observa un fragmento reemplazado por una célula aislada.','La fuerza varía con organización conservada.'],
  'Interpretar intervención reversible y control estructural, sin inferir suficiencia de una célula.',
  'Teoría celular, sistemas biológicos y tejidos animales.'],
 ['intermedio-034','CE-03','intermedio','Las fracciones aportan ATP mediante procesos diferenciables; el ensayo no permite calcular su contribución dentro de la célula intacta',
  'La inhibición selectiva afecta la producción medida en la fracción mitocondrial pero no en citosol. La separación muestra procesos distinguibles, no sus proporciones en la célula intacta.',
  ['Todo ATP de las dos fracciones depende de la cadena respiratoria','La producción citosólica demuestra que allí hay mitocondrias intactas','Cada fracción aporta exactamente la mitad del ATP celular'],
  ['El citosol conserva producción medida.','La glucólisis puede producir ATP sin mitocondrias.','No se proporcionan cantidades ni recuperación de fracciones.'],
  'Aplicar contraste experimental y reconocer el límite de inferencia del modelo.',
  'Estructura, funciones y obtención de energía celular.'],
 ['intermedio-048','CE-03','intermedio','Medir por separado el aporte respiratorio mitocondrial y el aporte glucolítico antes y después del tratamiento, con condiciones comparables',
  'Una disminución agregada no identifica una vía. Medir ambos aportes antes y después con condiciones comparables permite discriminar la alteración observada, sin atribuir causalidad molecular no medida.',
  ['Medir únicamente el ATP total después del tratamiento','Medir solo la cantidad de ADN nuclear','Cambiar simultáneamente los sustratos y la temperatura de los cultivos'],
  ['Un total posterior no separa aportes.','El ADN no mide el aporte de cada vía.','Cambiar otras condiciones impide atribuir diferencias a una sola variable.'],
  'Elegir mediciones discriminantes ante dos hipótesis, no predecir un bloqueo ya identificado.',
  'Funciones celulares y obtención de energía.'],
 ['avanzado-026','CE-03','avanzado','El aporte mitocondrial es 48 en ambos; las otras vías aportan 12 en B, por lo que no son iguales entre cultivos',
  'Con dos aportes medidos, 72−24=48 para A; la igualdad experimental fija 48 para B; 60−48=12. La diferencia de 12 está en las otras vías medidas, no en el aporte mitocondrial.',
  ['El aporte mitocondrial es 36 en B porque el total es menor en 12','Las otras vías aportan 24 en ambos y el aporte mitocondrial también es igual','B carece de producción mitocondrial y sus 60 unidades provienen de otras vías'],
  ['La igualdad medida excluye 36.','Dos sumandos iguales producirían totales iguales.','El aporte de B es 48, no cero.'],
  'Reconstruir dos incógnitas mediante resta e igualdad, y descartar una explicación incompatible.',
  'Funciones celulares y obtención de energía; cálculo sobre datos hipotéticos.']
];
// Current v1.11 criteria consume the observed parity evidence; old UI and
// curriculum receipts are retained, not interpreted as complete current A/H.
const v111Path='qa/certification/evidence/ADM-cell-uni-current-study-v111-pc-pf-observed.json';
export function recoverCurrentStudyV111({projection=projectCellUniCoverageRepairs(),reader=read,receipt}={}){
 const bytes=reader(v111Path);assert.equal(blob(bytes),'524d860e6ab75207c167432d15bb81a3af3de61b','stale v1.11 parity receipt');
 const recorded=JSON.parse(bytes),r=receipt??recorded;assert.deepEqual(r,recorded,'altered v1.11 parity receipt');
 assert.equal(r.authority,'EXECUTED_CELL_V111_PC_PF_OBSERVATION_NO_PASS');
 assert.deepEqual([r.run,r.job,r.head,r.checkout,r.play_checkout,r.conclusion,r.artifact,r.artifact_digest],[47945242887,147068907740,'2c8d081c45ac183c5fb13583740fda0503a4511b','879a2151fba25a1db52f3355cb4090a0d2a75030','9de926d81d3f14fc83daf36b35940060c28dec87','success',16116361140,'sha256:0c135cb58b69f7921cd861f1ab55d1c4d3f4415cb0f64ad87519eef3b64368fd']);
 assert.deepEqual(r.observed_pins,{"scripts/adm-uni-successors-bilateral.mjs":"fc0f50316b17f9160fe388075b5f4a5aff383835","qa/certification/cell-uni-procedure-links.mjs":"4b8a025350498ae759fd525f57518cfefeeabb5e",".github/workflows/adm-uni-successor-bilateral.yml":"896a266b4c39483aca51f9b40a483f96e22a1b9f"});
 assert.deepEqual(r.summary,{ids:6,pc_candidate_support:6,pf_analogue:3,pf_depth_review:3,new_pass:0});assert.equal(r.publication_authorized,false);assert.equal(r.new_pass,0);
 const canonical=projectCellUniCoverageRepairs(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(by.size,168);assert.equal(projection.rows.length,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale v1.11 parity identity '+q.id);
 const expected=new Map([...canonical.changes,...canonical.coverage_changes].map(q=>[q.id,q.content_hash]));
 assert.equal(r.records.length,6);assert.equal(new Set(r.records.map(q=>q.id)).size,6);
 return r.records.map(x=>{
  const q=by.get(x.id);assert.ok(q&&expected.has(x.id));assert.equal(x.content_hash,expected.get(x.id));assert.equal(x.content_hash,digest(q));
  assert.equal(x.role,'estudio');assert.equal(x.objective,q.objective);assert.equal(x.family,q.familyId);assert.equal(x.level,q.level);assert.equal(x.new_pass,0);
  assert.equal(x.pc.status,'CANDIDATE_SUPPORT_REVIEW');assert.equal(x.pc.play_checkout,r.play_checkout);assert.ok(x.pc.procedure&&x.pc.node&&/^[a-f0-9]{64}$/.test(x.pc.bridge_hash));
  assert.ok(['FORM_ANALOGUE_REVIEW','FORM_DEPTH_REVIEW'].includes(x.pf.status));assert.equal(x.pf.source.sha256,'cd248afe2a90605b1037f3b2fa6d32f070a6a457a6c4830d24b6c6784eaeabf0');assert.equal(x.pf.physical_page,x.pf.printed_page+1);
  return {...x,evidence:{source_ref:v111Path,source_sha256:sha(bytes),content_hash:x.content_hash,run:r.run,job:r.job,checkout:r.checkout,play_checkout:r.play_checkout,artifact:r.artifact,artifact_digest:r.artifact_digest,authority:r.authority}};
 });
}
// Assisted adjudication of the actual six payloads, not a new gate or ledger.
// Shared guide anchors and existing receipts are retained; the reasons below
// distinguish the concrete operations and the closest practice/assessment peers.
const adjudications={
  "basico-023": {
    "pc": "El puente CE-03 enseña explícitamente incorporación de azúcares a proteínas existentes y diferencia fabricación, modificación y clasificación. El reactivo entrega que la proteína existe y el cambio químico observado; no necesita bioquímica de la glicosilación. CE-R2-APP-4 y el recorrido ribosoma–RER–Golgi–vesícula permiten transferir la distinción.",
    "g": "La observación de incorporación de azúcar identifica modificación, no el organelo por destino. Los pares de ruta-proteina piden nombrar estructura o etapa de transporte; el reservado básico-004 pide ordenar/seleccionar destinos. El cambio de decisión es material; reconocer una función a partir de una observación breve es consolidación legítima en básico.",
    "pf": "Guía impresa 27 ejemplo 1 y 71 pregunta 81: observación breve seguida de selección de mecanismo/función con cuatro proposiciones, una compatible con el dato y distractores de procesos diferentes. No exige reconstrucción de ruta, visual ni conocimiento molecular. Carga menor pertinente al básico."
  },
  "intermedio-001": {
    "pc": "CE-01 enseña crecimiento como tamaño y proliferación como número, y CE-R2-APP-0 distingue ambas variables; CE-T1 exige linaje observado. El estímulo proporciona seguimiento y los recuentos 20 y 40, por lo que basta contrastar tamaño y número sin identificar fases de división.",
    "g": "La actividad guiada CE-R2-APP-0 conserva número y compara dos dibujos; aquí dos cultivos con seguimiento, dos variables y recuentos diferentes permiten elegir una interpretación conjunta. El intermedio-005 trata procedencia no observada; el criterio no se resuelve solo con identificar linaje. No comparte la respuesta reservada ni reproduce el estímulo guiado.",
    "pf": "Guía impresa 27 ejemplo 1 y 28 ejemplo 2: interpretar observación experimental y elegir conclusión apoyada por variable relevante entre cuatro alternativas. Dos registros breves, una conclusión conjunta; los distractores confunden tamaño y recuento, sin pedir cálculo complejo ni diseño experimental. Carga relativa intermedia."
  },
  "intermedio-002": {
    "pc": "CE-01 enseña dependencia de función tisular respecto de actividad, no solo cantidad o disposición; CE-04 define tejido muscular y contracción; CE-R2-APP-1 trabaja pérdida funcional con estructura conservada. El ensayo aporta recuperación reversible, número y organización constantes; basta relacionar los datos, sin inferir mecanismo de coordinación.",
    "g": "CE-R2-APP-1 pregunta por postulado ante pérdida de transporte y forma conservada. Este reactivo presenta contracción y fuerza, intervención reversible y control del número y organización; la decisión es qué relación respalda recuperación conjunta, no nombrar el postulado. Intermedio-001 compara recuento y volumen, no actividad funcional. Consolidación con transferencia legítima.",
    "pf": "Guía impresa 27 ejemplo 1 y 71 pregunta 81: situación experimental breve y elección de explicación biológica respaldada. Cuatro conclusiones excluyentes; se descartan pérdida de células, suficiencia de célula aislada y garantía estructural. La recuperación añade evidencia pero no exige diseñar ensayo ni explicar fisiología muscular especializada."
  },
  "intermedio-034": {
    "pc": "CE-03 enseña citosol/glucólisis, respiración mitocondrial, fracción e inhibidor y límite de cuantificación en célula intacta; CE-R2-APP-5 muestra dos contribuciones. La inhibición selectiva se proporciona, no exige cadena molecular ni protocolo de separación.",
    "g": "CE-R2-APP-5 reconoce dos fuentes de ATP en fracciones; el sucesor añade inhibición selectiva y límite de extrapolación a célula intacta. Intermedio-048 pregunta qué medición falta, no qué conclusión permite una intervención ya realizada. Se conserva función diagnóstica diferenciada."
  },
  "intermedio-048": {
    "pc": "CE-03 enseña que ATP total no localiza el defecto, comparar cada aporte antes/después en condiciones equivalentes, y CE-T3 distingue contribución mitocondrial de total. El enunciado proporciona las dos hipótesis; elegir medidas separadas es transferencia sin diseñar un método bioquímico.",
    "g": "Avanzado disociar-energia pregunta si un total permite identificar compartimento; este sucesor exige elegir las dos mediciones discriminantes antes/después, con condiciones comparables. No repite la predicción de una vía bloqueada ni el balance de avanzado-026. La respuesta añade una operación diagnóstica."
  },
  "avanzado-026": {
    "pc": "CE-03 enseña modelo aditivo de dos contribuciones y recuperación por resta; CE-T6-R4 reconstruye aportes antes/después. La igualdad de aporte mitocondrial se entrega como medición, y solo requiere dos restas y trasladar igualdad, sin conocimiento de ruta específica.",
    "g": "CE-T6-R4 proporciona un aporte distinto en cada tiempo y pide dos restas. Aquí los dos cultivos comparten una contribución medida igual y el estudiante debe trasladar el valor recuperado, calcular el resto y descartar una hipótesis. No es una permuta de números del modelo anterior. El intermedio-034 es cualitativo y limita extrapolación de fracciones."
  }
};
// Reassessment of depth signals under ADM v1.11: source inspected in the
// original UNAH guide (verified SHA-256), not a replacement for historical CI.
// A qualitative level is not a psychometric calibration; a form analogue is
// not a requirement to find a literal question on the same topic.
const depthAdjudications={
 'intermedio-034':{
  anchors:[{printed_page:27,example:'Biología ejemplo 1',operation:'Elegir explicación biológica de una observación'},{printed_page:28,example:'Biología ejemplo 2',operation:'Identificar variable del estudio'},{printed_page:71,example:'Práctica 84',operation:'Relacionar resultados e hipótesis al concluir'}],
  f:'Intermedio: contrastar dos fracciones ante una intervención y descartar una inferencia cuantitativa sin mediciones. La glucólisis y el límite de extrapolación se enseñan en CE-03; no se requiere técnica de separación ni bioquímica adicional. Se añade una condición pertinente al reconocimiento directo de p. 27 y a la relación resultados-hipótesis de p. 71.',
  h:'Caso experimental breve, una pregunta de conclusión, cuatro proposiciones y una respuesta apoyada por el dato. Las alternativas confunden dependencia respiratoria, localización y cuantificación. La p. 27 documenta inferencia biológica a partir de observación y la p. 71 la relación resultados-hipótesis; la p. 28 aporta contexto de ensayo y variable. No se exige un protocolo experimental ni cálculo no enseñado. La forma es análoga, no una réplica literal del ejemplo.'
 },
 'intermedio-048':{
  anchors:[{printed_page:28,example:'Biología ejemplo 2',operation:'Seleccionar la variable medida en un estudio'},{printed_page:73,example:'Práctica 92',operation:'Identificar elemento faltante de una investigación'},{printed_page:74,example:'Práctica 97',operation:'Seleccionar una medición apropiada según el concepto'}],
  f:'Intermedio: comparar dos hipótesis ya proporcionadas y seleccionar datos discriminantes en condiciones comparables. Aumenta la carga respecto de identificar una variable aislada, pero no exige formular hipótesis, ejecutar un método instrumental ni conocimiento fuera de CE-03.',
  h:'Una situación de investigación, una selección de información necesaria y cuatro alternativas mutuamente evaluables: total, ADN, condiciones confundidas o aportes separados. P. 28 identifica la variable pertinente, p. 73 selecciona un dato faltante y p. 74 selecciona una medición apropiada; el reactivo combina esas operaciones sin pedir diseño completo. La carga textual y la selección única son compatibles con Estudio intermedio; no se afirma equivalencia psicométrica.'
 },
 'avanzado-026':{
  anchors:[{printed_page:72,example:'Práctica 88',operation:'Resolver un caso contextual de cálculo con varios datos y conversión'},{printed_page:74,example:'Práctica 99',operation:'Integrar varios datos para elegir una respuesta conjunta'}],
  f:'Avanzado relativo: recuperar 72−24=48, trasladar la igualdad medida a B y obtener 60−48=12; integrar resultados para descartar una explicación. P. 72 demuestra cálculo contextual de más de una operación y p. 74 integración de condiciones. El modelo aditivo está enseñado en CE-03; no se requiere química de ATP adicional. No se infiere nivel oficial ni calibración empírica.',
  h_hold:'Persiste una brecha específica de forma: p. 72 pregunta por una sola cantidad y p. 74 por una selección conceptual conjunta. El enunciado del sucesor pide explícitamente conclusión cuantitativa y afirmación a descartar. Falta demostrar la fidelidad de esa demanda compuesta o reformularla en una sola decisión, sin borrar la evidencia F suficiente.'
 }
};
export function reviewCurrentCellStudy({projection=projectCellUniCoverageRepairs()}={}){
 const canonical=projectCellUniCoverageRepairs(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(projection.rows.length,168);assert.equal(by.size,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale current study dossier '+q.id);
 const changes=[...canonical.changes,...canonical.coverage_changes],expected=new Map(changes.map(q=>[q.id,q.content_hash]));
 assert.equal(expected.size,6);
 const observedH=new Map(recoverCurrentStudyHContinuation({projection}).map(x=>[x.id,x]));
 const observedG=new Map(recoverCurrentStudyGScreen({projection}).map(x=>[x.id,x.criterion]));
 const observedParity=new Map(recoverCurrentStudyV111({projection}).map(x=>[x.id,x]));
 const records=cases.map(([suffix,objective,level,answer,reason,wrong,why,depth,curriculum])=>{
  const id='adm-estudio-celula-'+suffix,q=by.get(id);assert.ok(q);
  assert.equal(digest(q),expected.get(id));assert.equal(q.objective,objective);assert.equal(q.level,level);assert.equal(q.bankRole,'estudio');
  assert.equal(q.anchorPrintedPage,7);assert.equal(q.options[q.correct],answer);assert.equal(q.options.filter(o=>o===answer).length,1);
  assert.deepEqual(q.options.filter((_,i)=>i!==q.correct).sort(),[...wrong].sort());
  assert.equal(new Set(q.options).size,4);assert.equal(Object.keys(q.optionExplanations).length,4);
  const distractors=wrong.map((option,i)=>{const index=q.options.indexOf(option);assert.ok(index>=0&&index!==q.correct&&q.optionExplanations[index].trim());return {index,reason:why[i]};});
  const ev={source_ref:source,source_sha256:sourceHash,content_hash:digest(q),check_hash:fingerprint(q),authority:'ASSISTED_CURRENT_STUDY_REVIEW_NO_PASS'};
  const assessed=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[ev],...extra});
  const parity=observedParity.get(id),ui=observedH.get(id).criterion;assert.ok(parity&&ui);
  const evidence={...parity.evidence,pc:parity.pc,pf:parity.pf};
  const depthGap=parity.pf.status==='FORM_DEPTH_REVIEW',decision=adjudications[suffix],reassessed=depthAdjudications[suffix];assert.ok(decision&&decision.pc&&decision.g);assert.equal(Boolean(decision.pf),!depthGap);assert.equal(Boolean(reassessed),depthGap);
  const depthEvidence=reassessed?{...ev,authority:'ASSISTED_PHUMA_FORM_DEPTH_CONTRAST_NO_PASS',source_ref:parity.pf.source.name,source_sha256:parity.pf.source.sha256,anchors:reassessed.anchors.map(a=>({...a,physical_page:a.printed_page+1})),qualitative_only:true}:null;
  const fReason=reassessed?.f??(!depthGap?depth+' Calibración cualitativa, no empírica.':null);
  const hReason=reassessed?.h??decision.pf;
  const fEvidence=depthEvidence?[ev,evidence,depthEvidence]:[ev,evidence];
  const hEvidence=depthEvidence?[...ui.evidence,evidence,depthEvidence,ev]:[...ui.evidence,evidence,ev];
  const g=observedG.get(id);assert.ok(g&&g.evidence.some(e=>e.authority==='ASSISTED_PAIR_REVIEW_ONLY'));
  const criteria={A:assessed('Currículo inspeccionado: '+curriculum+' '+decision.pc,{evidence:[ev,evidence]}),
   B:assessed(reason,{oracle_status:'VERIFIED',oracle_kind:'INDEPENDENT_ASSISTED_DISCIPLINARY_REASONING',distractors}),
   C:assessed(why.join(' ')),
   D:assessed('Se contrastaron las cuatro opciones exactas con los datos del estímulo; la opción sustentada es única.'),
   E:assessed('Cada distractor dispone de razón propia y explicación común; la ejecución visible se comprueba en H.'),
   F:fReason?assessed(fReason,{evidence:fEvidence}):{status:'PARTIAL',score:null,reason:depth+' La profundidad evaluativa requiere contraste adicional: '+parity.pf.comparison,evidence:fEvidence},
   G:assessed(decision.g+' Se conserva el cribado de 697 pares y el contraste material exacto; la decisión se funda en la diferencia de operación y finalidad, no en huella distinta ni en cero señales.',{evidence:[...g.evidence,ev]}),
   H:hReason?assessed(ui.reason+' '+hReason,{evidence:hEvidence}):{status:'PARTIAL',score:null,reason:ui.reason+' '+(reassessed?.h_hold??parity.pf.comparison)+' No inferir paridad evaluativa completa de una prueba de interfaz.',evidence:hEvidence}};

  const dossier={id,bank_role:q.bankRole,scope:{area:q.area,topic:q.topic,subtopic:q.subtopic,level},content_hash:digest(q),criteria,teacher_status:'PENDING',empirical_status:'NOT_RUN'};
  return {...dossier,...decideNativeDossier(dossier)};
 });
 assert.deepEqual(records.map(x=>x.id).sort(),[...expected.keys()].sort());
 return {authority:'CELL_UNI_CURRENT_STUDY_ASSISTED_DOSSIERS_NO_PASS',records,summary:{ids:6,complete_A_F:records.filter(q=>!q.pending.some(k=>'ABCDEF'.includes(k))).length,partial_A_F:records.filter(q=>q.pending.some(k=>'ABCDEF'.includes(k))).length,full_G_pending:records.filter(q=>q.pending.includes('G')).length,submission_ready:records.filter(q=>q.decision==='SUBMIT_NATIVE_ADJUDICATION').length,current_H_pending:records.filter(q=>q.pending.includes('H')).length,current_H_compatible:records.filter(q=>!q.pending.includes('H')).length,browser_H_compatible:[...observedH.values()].filter(x=>x.current).length,current_PC_candidate_support:observedParity.size,current_PF_analogue:[...observedParity.values()].filter(x=>x.pf.status==='FORM_ANALOGUE_REVIEW').length,current_PF_depth_review:[...observedParity.values()].filter(x=>x.pf.status==='FORM_DEPTH_REVIEW').length,new_pass:0},publication_authorized:false};
}

 
// v1.11: reuse compatible decisions and adjudicate only the changed identity.
// Observations transcribed from successful GitHub jobs, with artifact metadata;
// they are not public-route receipts and cannot by themselves create PASS.
const singleHash='805538dac5dea1f42d7ad5121fe32c2e0cdd51cbbea86b70678773cc659b06a9';
const singlePredecessor='6316641c87c26d7f5e70d588ef7876f3133cad65e0e388f0755b434dd50a5848';
const singleId='adm-estudio-celula-avanzado-026';
const singleCheckout='42bc99dcd8b2bed6431c0da2f29604f059a56e6f';
const singlePlay='9edbb4d3add1921b70774e7c05deae72de5a45e2';
const singleH={id:singleId,content_hash:singleHash,level:'avanzado',bank_role:'estudio',correct_path:true,distractor_path:true,all_option_paths:[3,0,1,2],fixture_only:true,semantic_status:'REVIEW',new_pass:0,checkout:singleCheckout,run:47994961510,job:147235979267,conclusion:'success',artifact:16138648185,artifact_digest:'sha256:60265eb86b5ac6e2dc0c252ac52de95bde8c99e37bec7d71225dbaebfd322ef7'};
const singleG={id:singleId,hash:singleHash,predecessor_hash:singlePredecessor,compared:698,individual_play_peers:450,signals:[],decision:'REVIEW_MATERIAL',new_pass:0,checkout:singleCheckout,play_checkout:singlePlay,run:47994961514,job:147235979445,conclusion:'success',artifact:16138736745,artifact_digest:'sha256:41b5eb0a92f0d706328c104a92721e5e197c7d0be4d60300fb4ee8639e57714d'};
const singlePins={
 'qa/certification/cell-uni-coverage-repairs.mjs':'1eabf67b60b1e9c64337f56fd97c49e1872e764d',
 'scripts/audit-cell-uni-current-browser.mjs':'96c2f77decab713c9ad257fabd83deac228c2ff5',
 'scripts/adm-uni-successors-bilateral.mjs':'b013ab04b907696721e3dbfcdaa23881abac8804',
 '.github/workflows/adm-cell-uni-current-h.yml':'2185ac330f3f7f86bfdcc1a9e0d5dc4d91916430',
 '.github/workflows/adm-uni-successor-bilateral.yml':'1b7f828520843c2157b668b68b661bcdacf5a79f'
};
// Exact inverse of the C09-current change. Do not re-pin historical receipts.
// The inverse is accepted only if it reconstructs the original Git blob.
const singleWitnessInverse={
  ".github/workflows/adm-cell-uni-current-h.yml": [
  [
    "      - 'scripts/audit-cell-v111-distractor-browser.mjs'\n      - 'qa/certification/cell-study-cohort-recovery.mjs'\n      - 'qa/certification/cell-reserved-composition-evidence.mjs'\n      - 'qa/certification/cell-v111-distractor-repairs.mjs'\n",
    ""
  ],
  [
    "      - name: Exercise all four choices for five current Study candidates\n        run: ADM_PLAYWRIGHT_ROOT=\"$RUNNER_TEMP/adm-playwright\" node scripts/audit-cell-v111-distractor-browser.mjs\n",
    ""
  ],
  [
    "          path: |\n            reports/adm-cell-uni-current-study-browser.json\n            reports/adm-cell-v111-distractor-study-browser.json\n",
    "          path: reports/adm-cell-uni-current-study-browser.json\n"
  ]
],
  "scripts/adm-uni-successors-bilateral.mjs": [
    [
      " for(const q of single.rows){\n",
      " for(const q of cells){\n"
    ],
    [
      " const {cellProcedureLinks,currentCellProcedureLinks,summarizeCellProcedureCoverage,reviewCellV111Parity}=await import('../qa/certification/cell-uni-procedure-links.mjs');\n const historicalProcedureLinks=cellProcedureLinks({projection:coverageRepair,nodes:n.nodes});\n const procedureLinks=currentCellProcedureLinks({historical:coverageRepair,projection:single,nodes:n.nodes,scaleRoot:process.env.ADM_CELL_R4_SCALE_ROOT});\n if(process.env.ADM_CELL_R4_SCALE_ROOT)assert.equal(procedureLinks.reserved_pending.length,0);\n",
      " const {cellProcedureLinks,summarizeCellProcedureCoverage,reviewCellV111Parity}=await import('../qa/certification/cell-uni-procedure-links.mjs');\n const procedureLinks=cellProcedureLinks({projection:coverageRepair,nodes:n.nodes});\n"
    ],
    [
      " const parity=reviewCellV111Parity({projection:coverageRepair,links:historicalProcedureLinks.records,support:n.pc_support,delta:exp.delta,play_checkout:exp.checkout});\n for(const q of parity.records)console.log('ADM_CELL_V111_PARITY '+JSON.stringify(q));\n const crosswalk={parity_v111:parity,parity_v111_scope:'HISTORICAL_COVERAGE_REPAIR_PROJECTION_NOT_CURRENT_SINGLE_DECISION',current_study_projection:'SINGLE_DECISION_REPAIR',forward_procedure_coverage:forwardProcedureCoverage,repaired_study_missing:repairedStudyMissing,authority:'CELL_R4_NATIVE_IDENTITY_CROSSWALK_NO_PASS',source_dependencies:n.source_dependencies,forward,reverse,procedure_links:procedureLinks,counts:{games:450,study:150,exam:18,repaso_nodes:24},missing_procedure_specific_reverse:reverse.filter(x=>x.kind!=='CHAPTER'&&!procedureLinks.records.some(p=>p.node===x.id&&p.status==='PROCEDURE_REVIEW')).map(x=>x.id),c09:'REVIEW',new_pass:0,limits:'Native objective associations and focal procedure links; full per-item material adjudication and cross-mode admission remain open.'};\n",
      " const parity=reviewCellV111Parity({projection:coverageRepair,links:procedureLinks.records,support:n.pc_support,delta:exp.delta,play_checkout:exp.checkout});\n for(const q of parity.records)console.log('ADM_CELL_V111_PARITY '+JSON.stringify(q));\n const crosswalk={parity_v111:parity,forward_procedure_coverage:forwardProcedureCoverage,repaired_study_missing:repairedStudyMissing,authority:'CELL_R4_NATIVE_IDENTITY_CROSSWALK_NO_PASS',source_dependencies:n.source_dependencies,forward,reverse,procedure_links:procedureLinks,counts:{games:450,study:150,exam:18,repaso_nodes:24},missing_procedure_specific_reverse:reverse.filter(x=>x.kind!=='CHAPTER'&&!procedureLinks.records.some(p=>p.node===x.id&&p.status==='PROCEDURE_REVIEW')).map(x=>x.id),c09:'REVIEW',new_pass:0,limits:'Native objective associations and focal procedure links; full per-item material adjudication and cross-mode admission remain open.'};\n"
    ]
  ],
  ".github/workflows/adm-uni-successor-bilateral.yml": [
    [
      "      - uses: actions/checkout@v4\n        with:\n          repository: c2melendez/desafio-gramatical\n          ref: a27f85c714e2415feccb367749a222505408f6af\n          path: play-r4-current\n          persist-credentials: false\n",
      ""
    ],
    [
      "        env:\n          ADM_CELL_R4_SCALE_ROOT: ${{ github.workspace }}/play-r4-current\n",
      ""
    ]
  ]
};
export function historicalSingleWitness(path,bytes){
 const pin=singlePins[path];assert.ok(pin,'unknown single-decision witness '+path);
 if(blob(bytes)===pin)return bytes;
 // Restore the pre-extension workflow only from its exact historical blob.
 if(path==='.github/workflows/adm-cell-uni-current-h.yml'&&blob(bytes)==='ad38377b7411bdebb4eb4f803e956b121c1236f9'){
  bytes=Buffer.from(bytes.toString().replace("      - 'qa/certification/cell-v111-distractor-repairs.mjs'", "      - 'qa/certification/cell-study-cohort-recovery.mjs'\n      - 'qa/certification/cell-reserved-composition-evidence.mjs'\n      - 'qa/certification/cell-v111-distractor-repairs.mjs'").replace('Execute exact distractor repair successors (eight response paths)','Exercise all four choices for five current Study candidates'));
 }
 const changes=singleWitnessInverse[path];assert.ok(changes,'stale single-decision witness '+path);
 let value=bytes.toString('utf8');
 for(const [after,before] of changes){
  assert.equal(value.split(after).length,2,'stale single-decision witness '+path);
  value=value.replace(after,before);
 }
 const restored=Buffer.from(value,'utf8');
 assert.equal(blob(restored),pin,'stale single-decision witness '+path);
 return restored;
}
export function reviewSingleDecisionCellStudy({projection=projectCellUniSingleDecisionRepair(),h=structuredClone(singleH),g=structuredClone(singleG),reader=read}={}){
 const canonical=projectCellUniSingleDecisionRepair(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(by.size,168);assert.equal(projection.rows.length,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale single-decision dossier '+q.id);
 assert.deepEqual(h,singleH,'altered executed H observation');assert.deepEqual(g,singleG,'altered executed G observation');
 for(const [p,pin] of Object.entries(singlePins)){if(p==='qa/certification/cell-uni-coverage-repairs.mjs')continue;assert.equal(blob(historicalSingleWitness(p,reader(p))),pin,'stale single-decision witness '+p);}
 const q=by.get(singleId),c=canonical.single_decision_changes[0];
 assert.equal(c.content_hash,singleHash);assert.equal(c.predecessor_hash,singlePredecessor);assert.equal(digest(q),singleHash);
 const m=/A produce (\d+) unidades en total, (\d+) de otras vías; B produce (\d+) unidades en total\. Una medición independiente confirma igual aporte mitocondrial en ambos\. ¿Cuántas unidades de ATP aportan las otras vías en el cultivo B\?$/.exec(q.prompt);
 assert.ok(m&&q.anchorPrintedPage===7&&q.bankRole==='estudio'&&q.level==='avanzado'&&q.objective==='CE-03');
 const [a,x,b]=m.slice(1).map(Number),mito=a-x,other=b-mito;assert.equal(other,12);
 const values=q.options.map(o=>{const v=/^(\d+) unidades$/.exec(o);assert.ok(v);return Number(v[1])});
 assert.equal(new Set(values).size,4);assert.equal(values.filter(v=>v===other).length,1);assert.equal(values[q.correct],other);assert.equal(h.all_option_paths[0],q.correct);
 assert.deepEqual([...h.all_option_paths].sort(),[0,1,2,3]);assert.deepEqual(values.filter(v=>v!==other).sort((a,b)=>a-b),[x,b-x,mito].sort((a,b)=>a-b));
 const wrongReasons=new Map([[x,'Conservar las otras vías en 24 contradice la igualdad mitocondrial y los totales distintos.'],[b-x,'Restar 24 a B presupone el aporte no mitocondrial de A, no el dato medido común.'],[mito,'48 es el aporte mitocondrial, no el residual solicitado.']]);
 const distractors=values.flatMap((v,index)=>v===other?[]:[{index,reason:wrongReasons.get(v)}]);
 assert.ok(q.explanation.includes('72 − 24 = 48')&&q.explanation.includes('60 − 48 = 12'));
 assert.equal(Object.keys(q.optionExplanations).length,4);assert.ok(distractors.every(d=>d.reason&&q.optionExplanations[d.index]?.trim()));
 const ev={source_ref:source,source_sha256:sourceHash,content_hash:singleHash,check_hash:fingerprint(q),authority:'ASSISTED_CURRENT_STUDY_REVIEW_NO_PASS'};
 const guide={...ev,source_ref:'GUIA-PRE-U-UNAH-2026.pdf',source_sha256:'cd248afe2a90605b1037f3b2fa6d32f070a6a457a6c4830d24b6c6784eaeabf0',anchors:[{printed_page:7,physical_page:8,operation:'Estructuras y funciones celulares'},{printed_page:72,physical_page:73,example:'Práctica 88',operation:'Cálculo contextual de una cantidad con varios datos y cuatro alternativas'}],qualitative_only:true};
 const bridge={...ev,source_ref:'src/components/review/LearningBridge.tsx',source_git_blob:'19fed3cbc622dc4f85101d62651e911b07509b7a',repository:'c2melendez/desafio-gramatical',checkout:singlePlay,node:'CE-03',procedure:'ATP total = suma de dos aportes; recuperar el otro por resta. Ejemplo 31−9=22; igualdad medida permite trasladar valor.'};
 const transfer={...ev,source_ref:'src/components/review/CellReviewR4.tsx',source_git_blob:'fc56057901ccf76d466d8118f476b9a168765c9b',repository:'c2melendez/desafio-gramatical',checkout:singlePlay,node:'CE-T6-R4',procedure:'Reconstruye 54−16=38 y 42−26=16 antes/después. El reactivo nuevo usa cultivos con aporte mitocondrial común medido y solicita un solo residual.'};
 const screen={...g,content_hash:singleHash,source_ref:'scripts/adm-uni-successors-bilateral.mjs',source_git_blob:singlePins['scripts/adm-uni-successors-bilateral.mjs'],authority:'SCREEN_ONLY_NO_PASS'};
 const ui={...h,source_ref:'scripts/audit-cell-uni-current-browser.mjs',source_git_blob:singlePins['scripts/audit-cell-uni-current-browser.mjs'],authority:'EXECUTED_FIXTURE_H_NO_PASS'};
 const p=by.get('adm-estudio-celula-intermedio-034'),p2=by.get('adm-estudio-celula-intermedio-048');
 assert.equal(digest(p),'d33b8d9e70667c68852e43e5241cd0823150598485d2751316b2b131b04d2018');
 assert.equal(digest(p2),'fed0d44489a9e811960ae7ec22a42d47a31323814bfd2b43a0bb5af2348d6735');
 assert.match(p.prompt,/fracción citosólica sigue produciendo ATP/);assert.match(p2.prompt,/¿Qué mediciones permitirían distinguir ambas explicaciones/);
 const peer=(v,reason)=>({...ev,peer_id:v.id,peer_content_hash:digest(v),reason,authority:'ASSISTED_PAIR_REVIEW_ONLY'});
 const assessed=(reason,evidence=[ev],extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence,...extra});
 const criteria={
  A:assessed('CE-03 y CE-T6-R4 enseñan suma de aportes y resta del conocido; el dato común se da en el enunciado. No se requiere mecanismo molecular.',[ev,guide,bridge,transfer]),
  B:assessed('Desde los datos visibles: '+a+'−'+x+'='+mito+'; '+b+'−'+mito+'='+other+'. Cuatro valores distintos y una sola clave.',[ev],{oracle_status:'VERIFIED',oracle_kind:'INDEPENDENT_VISIBLE_INTEGER_RECONSTRUCTION',distractors}),
  C:assessed(distractors.map(x=>x.reason).join(' ')),
  D:assessed('Dos aportes, mismo intervalo, igualdad mitocondrial medida y una sola cantidad solicitada. No se deduce una vía ni causa específica.'),
  E:assessed('Se explican ambas restas y por qué los otros tres valores no representan el residual pedido.',[ev,ui]),
  F:assessed('Avanzado relativo: reconstruir un dato no explícito, trasladarlo por igualdad observada y resolver un segundo balance. P. 72 práctica 88 permite cálculo contextual de varios pasos sin exigir un formato compuesto ni conocimientos externos.',[ev,guide,bridge,transfer]),
  G:assessed('Consolidación cuantitativa útil en Estudio avanzado: transfiere una contribución común entre cultivos, a diferencia del antes/después de Repaso; no selecciona una medición faltante ni extrapola fracciones. Se revisaron 698 pares y la operación de los dos comparadores, no se concede G por cero señales.',[ev,screen,transfer,peer(p,'Fracciones y límites de extrapolación, no reconstrucción numérica.'),peer(p2,'Elegir mediciones todavía faltantes, no usar una igualdad ya medida.')]),
  H:assessed('Una decisión de cantidad, cuatro alternativas, carga contextual y cálculo encadenado como práctica 88 p. 72. Navegador compilado aislado verificó las cuatro respuestas y feedback; no acredita selector público ni equivalencia psicométrica.',[ev,guide,ui])
 };
 const dossier={id:q.id,bank_role:q.bankRole,scope:{area:q.area,topic:q.topic,subtopic:q.subtopic,level:q.level},content_hash:singleHash,criteria,teacher_status:'PENDING',empirical_status:'NOT_RUN'};
 const historical=reviewCurrentCellStudy(),records=historical.records.map(d=>{
  if(d.id===q.id)return {...dossier,...decideNativeDossier(dossier)};
  assert.equal(d.content_hash,digest(by.get(d.id)));assert.equal(d.pending.length,0);
  // The peer of 048 changed, although 048 itself did not. Refresh only G.
  if(d.id!==p2.id)return d;
  const gOld=d.criteria.G,updated={...d,criteria:{...d.criteria,G:{...gOld,reason:gOld.reason+' Contraste actualizado: avanzado-026 pide solo un residual con igualdad ya medida; intermedio-048 solicita seleccionar las mediciones discriminantes. La relación material permanece distinta.',evidence:[...gOld.evidence,{...ev,content_hash:d.content_hash,check_hash:fingerprint(p2),peer_id:q.id,peer_content_hash:singleHash,authority:'ASSISTED_PAIR_REVIEW_ONLY',reason:'Medición faltante frente a cálculo con dato común explícito.',screen_run:g.run,screen_job:g.job}]}}};
  return {...updated,...decideNativeDossier(updated)};
 });
 assert.equal(records.length,6);assert.ok(records.every(d=>d.pending.length===0&&d.decision==='SUBMIT_NATIVE_ADJUDICATION'&&d.semantic_status==='REVIEW'&&d.new_pass===0));
 return {authority:'CELL_UNI_CURRENT_STUDY_ASSISTED_DOSSIERS_NO_PASS',records,summary:{ids:6,submission_ready:6,unchanged_payloads:5,changed_payloads:1,renewed_peer_G:1,new_pass:0},publication_authorized:false};
}

// Native scoped Study adjudications, distinct from a public activation.
// The current R4 route is a candidate; this segment accepts only the reviewed
// individual dossiers, with publication still blocked on current RDG/C09.
export function prepareCellStudyNativeAdjudication({reader=read,admission}={}){
 const a=admission??readCurrentNativeSegment('NATURALES-01','estudio',reader);
 assert.equal(a.schema,1);assert.equal(a.authority,'NATIVE_CELL_STUDY_ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION');
 assert.equal(a.repository,'c2melendez/academia-paa-phuma');assert.equal(a.scope,'NATURALES-01');assert.equal(a.criteria_revision,'7.11');
 assert.deepEqual(a.base_ledger,{path:'qa/certification/verified-checks.json',git_blob:'3e0bb87b8ec0d3b0fd463cd81c8617bb8b6b1bc6'});
 assert.equal(blob(reader(a.base_ledger.path)),a.base_ledger.git_blob);
 assert.deepEqual(a.review,{"head":"76073c127b51248e6735d8c297e073571a1f9b77","checkout":"ce5806ef315da4a7629b365b31ba9a9b30d682ef","run":47998766477,"validate_job":147248475745,"browser_job":147248476327,"conclusion":"success","tests":340,"source_review_blob":"e16811c417fc68c44af31db67e41df07bf5ee519"});
 // Prior executed source is immutable. The original review remains reproducible
 // in this module; the precise historical bytes are available at its checkout.
 assert.equal(a.publication,null);assert.equal(a.full_exam_enabled,false);assert.equal(a.new_pass,0);
 const r=reviewSingleDecisionCellStudy(),p=projectCellUniSingleDecisionRepair(),by=new Map(p.rows.map(q=>[q.id,q])),decisions=new Map(a.records.map(x=>[x.id,x]));
 assert.equal(a.records.length,6);assert.equal(decisions.size,6);
 const records=r.records.map(d=>{
  const x=decisions.get(d.id),q=by.get(d.id);assert.ok(x&&q);
  assert.deepEqual(x,{id:d.id,bank_role:'estudio',reviewed_content_hash:d.content_hash,decision:'ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION',oracle_status:'VERIFIED',teacher_status:'PENDING',empirical_status:'NOT_RUN'});
  assert.equal(digest(q),d.content_hash);assert.equal(q.bankRole,'estudio');assert.equal(q.candidateOnly,true);
  assert.deepEqual(d.pending,[]);assert.equal(decideNativeDossier(d).decision,'SUBMIT_NATIVE_ADJUDICATION');
  assert.equal(d.criteria.B.oracle_status,'VERIFIED');assert.equal(d.semantic_status,'REVIEW');
  return {...x,level:q.level,objective:q.objective,family:q.familyId,criteria:d.criteria,semantic_status:'REVIEW',publication_pending:true};
 });
 // No projection into the public bank before the accepted route and local
 // pair publication requirements are reconciled. Global C09 is not a quota.
 return {authority:a.authority,records,accepted:records.length,held_study:150-records.length,publication:null,publication_authorized:false,full_exam_enabled:false,semantic_pass:0,new_pass:0,blockers:['CURRENT_RDG_ROUTE_ACCEPTANCE','SCOPED_PAIR_PUBLICATION','E1_PUSH_CI_AND_RENDER_SAME_SHA']};
}
