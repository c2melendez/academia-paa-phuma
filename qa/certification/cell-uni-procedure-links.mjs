// Explicit focal procedure associations, not lexical equivalence or new PASS.
import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';
import {projectCellUniCoverageRepairs,projectCellUniSingleDecisionRepair} from './cell-uni-coverage-repairs.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
const sid=s=>'adm-estudio-celula-'+s,eid=s=>'adm-simulacro-celula-'+s;
// Each anchor describes the actual stimulus, not merely the objective label.
// Keep the rationale and the limit of the shared procedure explicit.
const specs=[
 ['CE-03','CE-03','study','basico-023',/proteína ya fabricada pasa por el aparato de Golgi.*cadena de azúcares/,'Distinguir modificación de una proteína existente de síntesis y clasificación.','El ejemplo resuelto de CE-03 diferencia fabricar, modificar y transportar; Estudio reconoce la modificación observada, sin anticipar el destino de una carga reservada.','PROCEDURE_REVIEW'],
 ['CE-A1','CE-01','study','avanzado-003',/ausencia de citoplasma y ribosomas propios/,'Distinguir organización celular y dependencia de hospedero.','Integra dos observaciones, sin copiar la pregunta guiada sobre una partícula.'],
 ['CE-A2','CE-02','study','intermedio-011',/A contiene cromatina encerrada por doble membrana/,'Clasificar a partir de evidencia nuclear, no solo rasgos compartidos.','El caso compara evidencia cromosómica y ribosomas; exige identificar cuál modelo queda respaldado.'],
 ['CE-A3','CE-03','study','intermedio-046',/inactiva un componente que une aminoácidos/,'Relacionar maquinaria de traducción con su efecto directo.','El estímulo describe la función sin nombrar el organelo; se conserva el principio y se revisa la materialidad.'],
 ['CE-A4','CE-04','study','intermedio-036',/A tiene pared de celulosa y cloroplastos/,'Comparar rasgos diagnósticos de hoja y tejido animal.','El ejercicio clasifica dos modelos por varios rasgos, no selecciona únicamente la estructura diferencial.'],
 ['CE-R2-APP-0','CE-01','study','intermedio-001',/recuento pasa de 20 a 40/,'Distinguir crecimiento individual y proliferación mediante dos variables y seguimiento.','Compara dos cultivos con seguimiento; no repite los dos dibujos del guiado.'],
 ['CE-T6-R4','CE-03','study','avanzado-026',/Una medición independiente confirma igual aporte mitocondrial/,'Reconstruir contribuciones faltantes mediante resta y una igualdad medida.','Compara cultivos y localiza una diferencia no mitocondrial; no repite la intervención antes/después.'],
 ['CE-R2-LINAGE','CE-01','study','avanzado-001',/seguimiento del primero identifica todas las unidades hijas/,'Distinguir seguimiento de descendencia frente a recuento aislado.','El caso avanzado exige interpretar dos cultivos; el guiado compara dos observaciones.'],
 ['CE-R2-APP-1','CE-01','study','intermedio-002',/tratamiento reversible reduce la capacidad de contracción/,'Relacionar actividad celular con función tisular bajo estructura conservada.','El caso exige interpretar recuperación de fuerza, no solo pérdida de transporte.'],
 ['CE-R2-APP-2','CE-01','study','intermedio-007',/partículas aumentan solo cuando hay células susceptibles/,'Distinguir dependencia de maquinaria hospedera y organización celular.','El ejercicio interpreta producción viral bajo intervención, no identifica un rótulo aislado.'],
 ['CE-R2-EVIDENCE','CE-02','study','intermedio-016',/confunde ausencia de núcleo con ausencia de ADN/,'Seleccionar observación de localización del ADN y envoltura para discriminar organización.','La pregunta parte de una confusión conceptual, no del esquema incompleto del guiado.'],
 ['CE-R2-APP-3','CE-03','study','intermedio-049',/canal de membrana deja de conducir un soluto/,'Inferir el efecto directo de alterar transporte específico sin atribuir fallas a otros organelos.','El estímulo conserva otros organelos; cotejar materialidad de la decisión antes de admisión.'],
 ['CE-R2-APP-4','CE-03','study','avanzado-023',/recibe una modificación química.*llega al destino correcto/,'Separar fabricación, modificación y distribución de carga.','El caso avanzado distingue modificación química de entrega normal; el guiado distingue fabricación de clasificación.'],
 ['CE-R2-APP-5','CE-03','study','intermedio-034',/fracción citosólica sigue produciendo ATP/,'Distinguir aportes energéticos por fracciones y límites de medición.','Incluye inhibición selectiva y límite de inferencia a célula intacta, no solo reconocer dos aportes.'],
 ['CE-R2-APP-6','CE-04','exam','avanzado-005',/menor volumen del compartimento acuoso y pérdida de firmeza/,'Relacionar estado hídrico, turgencia y pared intacta.','El reservado requiere predecir dos recuperaciones independientes, no repetir el caso guiado.'],
 ['CE-R2-APP-7','CE-04','study','intermedio-039',/A y B tienen núcleo y mitocondrias/,'Distinguir rasgos compartidos de rasgos diagnósticos.','Estudio evalúa datos incompletos, no atribuye origen confirmado a las muestras.'],
 ['CE-T1','CE-01','study','avanzado-001',/seguimiento del primero identifica todas las unidades hijas/,'Inferir procedencia celular a partir de seguimiento temporal.','Comparte principio y procedimiento, no el estímulo de levadura del transfer.'],
 ['CE-T2','CE-02','study','avanzado-011',/tinción de envoltura nuclear validada en controles/,'Inferir organización a partir de evidencia nuclear suficiente.','El caso avanzado añade validez de marcador; no reproduce el caso de dos microorganismos.'],
 ['CE-T3','CE-03','study','intermedio-048',/Qué mediciones permitirían distinguir ambas explicaciones/,'Distinguir aportes energéticos y localizar una alteración con evidencia diferenciada.','Estudio selecciona mediciones ante causa desconocida; transferencia predice efecto de una alteración ya localizada.'],
 ['CE-T4','CE-04','study','basico-045',/célula de raíz confirmada no tiene cloroplastos/,'Reconocer excepciones fotosintéticas en tejidos vegetales.','Estudio pregunta por funciones conservadas; transferencia interpreta la organización de raíz.'],
 ['CE-T5-R4','CE-01','study','avanzado-007',/cultivo infectado frío con otro no infectado caliente/,'Detectar variables confundidas para aislar una causa.','La práctica detecta un confusor, la transferencia selecciona un control de salinidad.']
 // v1.11: held reserved cases. A concrete taught procedure, not structural
 // novelty, is the basis of the link; G and final A/H are not inherited.
 ,['CE-02','CE-02','exam','basico-003',/leyenda para dos esquemas.*complejo que fabrica polipéptidos.*límite que regula intercambio/,'Relacionar dos funciones con las estructuras compartidas en modelos celulares.','CE-02 enseña membrana y ribosomas; CE-03 y el explorador explican sus funciones. El reservado rotula dos señales en orden; no es el diagnóstico de envoltura del ejemplo.']
 ,['CE-R2-APP-4','CE-03','exam','basico-004',/destinos diferentes después del procesamiento inicial/,'Distinguir síntesis, modificación y clasificación según destino.','El ejemplo de la vía secretora y la actividad APP-4 enseñan la clasificación posterior; el reservado selecciona una función en un nuevo caso de dos cargas.']
 ,['CE-R2-LINAGE','CE-01','exam','intermedio-001',/cortes de tres organismos tomados al mismo tiempo/,'Distinguir composición observada de procedencia que requiere seguimiento temporal.','CE-01 enseña unidad estructural y procedencia; el guiado contrasta seguimiento con resultado aislado. El examen aplica la distinción a dos conclusiones ante cortes simultáneos.']
 ,['CE-R2-APP-7','CE-04','exam','intermedio-005',/ficha P describe célula de hoja.*estructura compartida y una función exclusiva/,'Cruzar una estructura común con una función diferencial de los modelos.','CE-04 enseña membrana compartida y fotosíntesis del modelo de hoja; APP-7 enseña que un rasgo compartido no discrimina. No universaliza la función a todas las células vegetales.']
 ,['CE-R2-APP-4','CE-03','exam','avanzado-003',/75 moléculas de B fueron enviadas a otro destino/,'Localizar un defecto selectivo de destino con fabricación, entrada y entrega de otra carga conservadas.','El ejemplo de la vía secretora separa etapas; el puente CE-03 enseña identificar qué cambia y qué permanece. Los recuentos y destino alternativo son datos del caso, no bioquímica extra; revisar carga y forma avanzada.']
];
// Exact held hashes from the native reserved admission segment. These are
// comparisons of form and conceptual support, not an additional gate.
const heldReservedV111=new Map([
 ['basico-003',['47a46cdd2764dfca46ed3f9699abc16a98a8000f05f666dbdaea53970f3db6f7',73,'Práctica 96','Selección única de una combinación ordenada. El ancla ordena etapas; aquí dos funciones se asocian a rótulos. La carga es breve, pero la equivalencia de forma debe adjudicarse.','FORM_ANALOGUE_REVIEW']],
 ['basico-004',['9cf362be54a48a50c6450b2cf5fb928c1ce78a837ed05f606bc50e16952f1c23',27,'Biología ejemplo 1','Situación breve seguida de elección de mecanismo biológico entre cuatro alternativas. El caso demanda reconocimiento de función, no reconstruir toda la vía.','FORM_ANALOGUE_REVIEW']],
 ['intermedio-001',['833ec36ae097f638076459e6c4121801e0d19455e6ade6c5f10aef0689e3a65f',71,'Práctica 84','Seleccionar una conclusión vinculada a evidencia. El reservado contrasta dos postulados ante un registro; una única alternativa interpreta ambos. La carga inferencial excede el reconocimiento directo.','FORM_DEPTH_REVIEW']],
 ['intermedio-005',['4d44d946c63a5140ca48020ab6929c66ea2dd15a0f5760beb6e08d9b69d0bb17',74,'Práctica 99','Seleccionar una combinación conceptual entre cuatro alternativas. El caso relaciona dos rasgos biológicos, no disciplinas químicas; analogía cualitativa, no calibración psicométrica.','FORM_ANALOGUE_REVIEW']],
 ['avanzado-003',['aed3995dc1e8a4324d061ecc963b52a8253226eca243f29d628bd51f479e6df4',28,'Biología ejemplo 2','Interpretar datos de un ensayo para seleccionar una variable o explicación. El reservado compara dos cargas, controles y destino alternativo; el ancla no demuestra por sí sola esa carga.','FORM_DEPTH_REVIEW']]
]);
const scalePending={id:eid('basico-002'),content_hash:'c0231e663fdfc70c7c0cc4c415988c71edeaa4340b87207fde3e118113a9a8f1',reason:'La jerarquía célula–tejido–órgano requiere el organizador CE-01 del sucesor R4 y evidencia de su revisión exacta; no atribuir a la exportación histórica.',pc:'REVIEW',pf:'REVIEW',new_pass:0};
export function cellProcedureLinks({projection=projectCellUniCoverageRepairs(),nodes}={}){
 const canonical=projectCellUniCoverageRepairs(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(by.size,168);for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale procedure identity '+q.id);
 const records=[],unmatched=[];
 for(const [node,objective,role,suffix,anchor,procedure,limit,status='PROCEDURE_REVIEW'] of specs){
  const item=by.get(role==='study'?sid(suffix):eid(suffix));
  // No fabricated fallback or semantic decision: an obsolete anchor stays open.
  if(!item||item.objective!==objective||!anchor.test(item.prompt)){
   unmatched.push({node,expected_id:role==='study'?sid(suffix):eid(suffix),reason:'CURRENT_STIMULUS_ANCHOR_NOT_VERIFIED'});continue;
  }
  if(nodes){
   const n=nodes.find(n=>n.id===node&&n.objective_ids.includes(objective));assert.ok(n,'missing native Repaso node '+node);
   if(node==='CE-03')assert.ok(n.worked_example_hash&&/^[a-f0-9]{64}$/.test(n.worked_example_hash),'missing native CE-03 worked support');
  }
  const reserved=role==='exam'?heldReservedV111.get(suffix):null;
  let pf;
  if(reserved){
   const [hash,page,example,comparison,formStatus]=reserved;
   assert.equal(digest(item),hash,'stale held reserved identity '+item.id);
   assert.equal(item.options.length,4);assert.equal(new Set(item.options).size,4);
   pf={status:formStatus,source:{name:'GUIA-PRE-U-UNAH-2026.pdf',sha256:'cd248afe2a90605b1037f3b2fa6d32f070a6a457a6c4830d24b6c6784eaeabf0'},printed_page:page,physical_page:page+1,example,comparison};
  }
  records.push({node,id:item.id,content_hash:digest(item),objective,family:item.familyId,level:item.level,role:item.bankRole,procedure,limit,status,...(pf?{pf}:{}),new_pass:0});
 }
 const gaps=unmatched.filter(q=>['CE-03','CE-R2-APP-0','CE-T6-R4'].includes(q.node));
 assert.equal(new Set(records.map(q=>q.node+'|'+q.id)).size,records.length,'duplicate procedure association');
 const scale=by.get(scalePending.id);assert.ok(scale&&scale.bankRole==='simulacro'&&scale.objective==='CE-01');
 assert.equal(digest(scale),scalePending.content_hash,'stale scale reserved identity');
 return {authority:'CELL_NATIVE_PROCEDURE_ASSOCIATIONS_NO_PASS',records,unmatched,gaps,reserved_pending:[scalePending],new_pass:0,c09:'REVIEW'};
}

// Current candidate crosswalk: historical observers above retain their exact
// inputs. The following consumes the already executed R4 browser witness
// and the actual current Study payload instead of transferring old decisions.
export function readCellR4ScaleSupport(root){
 const revision=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
 const historical='a27f85c714e2415feccb367749a222505408f6af';
 const published='858c4b5478a2ad4413479cdb3008987f0f93e85a';
 const accepted='9605b5c5d109994491ac19a4ee497f9c7d129845';
 assert.ok([historical,published,accepted].includes(revision),'wrong current R4 checkout');
 const live=revision!==historical;
 const pins={
  'src/components/review/CellReviewR4.tsx':live?'a2e9bd0650702884afc6380a5f317de991b95154cd52978249f78a7c17566970':'35aac7d1c9c1d09b21aed422a62efad240a791b2c89a920484cac7866aba2d34',
  'scripts/audit-uni-successors-browser.mjs':live?'a0360172e3618ba2e2819dbed39d55b2f0af9a946a5f45949269026fff1b61bf':'456c78bc4ab5937cf33402e5ebb8d337046230f11bc50072925d53495fb68aff',
  'src/components/review/LearningBridge.tsx':'a6ac132fd0fac95ed61bcecdb6630170c5cd9987696fd2733bceb5d57f2c3476',
  'src/routes/index.tsx':live?'f5abb7d712ff306f44c967986f01cac7d0a778e3006a86190f8c87805cff669b':'278d29c45f3d76d977148491e2e63729664d31915db3b0b59eb680952adb17f7'
 };
 const files={};
 for(const [p,h] of Object.entries(pins)){
  const bytes=readFileSync(resolve(root,p));assert.equal(createHash('sha256').update(bytes).digest('hex'),h,'stale executed R4 dependency '+p);files[p]=bytes.toString('utf8');
 }
 const ui=files['src/components/review/CellReviewR4.tsx'],audit=files['scripts/audit-uni-successors-browser.mjs'];
 assert.ok(ui.includes('chapter.id==="CE-01"&&<CellOrganizationScale/>'));
 for(const text of ['Una célula muscular del estómago','Distintos tejidos, entre ellos muscular y epitelial','Una levadura unicelular'])assert.ok(ui.includes(text));
 assert.ok(audit.includes("name:'Niveles de organización biológica'")&&audit.includes("page.keyboard.press('Enter')")&&audit.includes("getByRole('status').innerText()"));
 const profiles=['chromium:desktop','chromium:mobile','firefox:desktop','firefox:mobile'];
 if(live){
  const path='qa/certification/rdg/evidence/ADM-Celula-R4-Pages-publicacion.json';
  const bytes=execFileSync('git',['show',accepted+':'+path],{cwd:root});
  const receiptHash=createHash('sha256').update(bytes).digest('hex');
  assert.equal(receiptHash,'56d6be198e0d7f494758ebe86eff86d5c8c486cf8a1e1e8f22a426e6a203a859','stale R4 Pages receipt');
  const receipt=JSON.parse(bytes);
  assert.equal(receipt.sha,published);
  assert.equal(receipt.public.revision,published);
  assert.equal(receipt.public.transfer_without_help,true);
  assert.equal(receipt.ci.status,'SUCCESS');
  assert.equal(receipt.pages.status,'SUCCESS');
  return {authority:'PUBLISHED_R4_SCALE_SUPPORT_NO_PASS',checkout:published,receipt_commit:accepted,run:receipt.ci.run,pages_run:receipt.pages.run,browser_artifact:receipt.browser_artifact,profiles,dependencies:{...pins,[path]:receiptHash}};
 }
 // Historical browser witness for the isolated candidate.
 return {authority:'EXECUTED_R4_SCALE_CANDIDATE_SUPPORT_NO_PASS',head:revision,checkout:'ede98e405a8102825826870e97596cefc2f4eecb',run:48025984842,job:147338817677,conclusion:'success',profiles,dependencies:pins};
}
export function currentCellProcedureLinks({historical=projectCellUniCoverageRepairs(),projection=projectCellUniSingleDecisionRepair({projection:historical}),nodes,scaleRoot}={}){
 const previous=cellProcedureLinks({projection:historical,nodes});
 const expected=projectCellUniSingleDecisionRepair(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(projection.rows.length,168);assert.equal(by.size,168);
 for(const q of expected.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale current procedure identity '+q.id);
 const id=sid('avanzado-026'),q=by.get(id),h=digest(q);
 assert.equal(h,'805538dac5dea1f42d7ad5121fe32c2e0cdd51cbbea86b70678773cc659b06a9');
 const m=/A produce (\d+) unidades en total, (\d+) de otras vías; B produce (\d+) unidades en total\. Una medición independiente confirma igual aporte mitocondrial en ambos\. ¿Cuántas unidades de ATP aportan las otras vías en el cultivo B\?$/.exec(q.prompt);
 assert.ok(m,'current single decision not verified');const [a,other,b]=m.slice(1).map(Number),result=b-(a-other);
 assert.equal(result,12);assert.equal(q.options.filter(x=>x===result+' unidades').length,1);assert.equal(q.options[q.correct],result+' unidades');
 const records=previous.records.map(x=>{
  if(x.id===id){assert.equal(x.content_hash,'6316641c87c26d7f5e70d588ef7876f3133cad65e0e388f0755b434dd50a5848');
   return {...x,content_hash:h,previous_content_hash:x.content_hash,procedure:'Recuperar una contribución faltante mediante dos restas y una igualdad medida.',limit:'Una respuesta numérica; la reconstrucción se comprueba desde el enunciado. Reutiliza CE-T6-R4 sin heredar la forma compuesta anterior.'};
  }
  assert.equal(x.content_hash,digest(by.get(x.id)));
  // Use direct comparisons of form; the old observations stay immutable.
  if(x.id===eid('basico-003'))return {...x,pf:{...x.pf,printed_page:74,physical_page:75,example:'Práctica 99',comparison:'Cuatro alternativas compuestas por dos elementos; el ancla identifica dos ramas de química, el reactivo relaciona dos funciones con sus estructuras. No implica equivalencia de dificultad ni valida orden por sí sola.'}};
  if(x.id===eid('intermedio-001'))return {...x,pf:{...x.pf,example:'Práctica 81',comparison:'Observaciones contextuales seguidas de una inferencia de selección única. El reservado contrasta dos postulados; el ancla pide una explicación causal y no prueba la misma carga inferencial.'}};
  return x;
 });
 assert.equal(records.filter(x=>x.id===id).length,1);
 let reserved_pending=previous.reserved_pending;
 if(scaleRoot){
  const evidence=readCellR4ScaleSupport(scaleRoot),scale=by.get(scalePending.id);
  assert.equal(digest(scale),scalePending.content_hash);
  assert.match(scale.prompt,/ficha de teoría celular.*confunde un nivel de organización/);
  assert.equal(scale.level,'basico');assert.equal(scale.options.length,4);assert.equal(new Set(scale.options).size,4);
  const answer='Un órgano completo es una única célula porque realiza una función';
  assert.equal(scale.options.filter(x=>x===answer).length,1);assert.equal(scale.options[scale.correct],answer);
  if(nodes)assert.ok(nodes.some(x=>x.id==='CE-01'&&x.objective_ids.includes('CE-01')));
  records.push({id:scale.id,content_hash:digest(scale),node:'CE-01',objective:'CE-01',family:scale.familyId,level:scale.level,role:scale.bankRole,status:'PROCEDURE_REVIEW',procedure:'Distinguir célula, tejido y órgano según organización y función, no tamaño.',limit:'El nuevo organizador enseña el caso estómago y contraste unicelular; la pregunta reservada detecta una generalización incorrecta, no reproduce el ejemplo.',support:evidence,pf:{status:'FORM_ANALOGUE_REVIEW',source:{name:'GUIA-PRE-U-UNAH-2026.pdf',sha256:'cd248afe2a90605b1037f3b2fa6d32f070a6a457a6c4830d24b6c6784eaeabf0'},printed_page:72,physical_page:73,example:'Práctica 89',comparison:'Seleccionar una excepción entre cuatro enunciados conceptuales. El ancla identifica una aplicación que no pertenece a biología; el reservado detecta un error de nivel. Analogía de forma, no equivalencia psicométrica.'},new_pass:0});
  reserved_pending=[];
 }
 return {...previous,authority:'CELL_CURRENT_PROCEDURE_ASSOCIATIONS_NO_PASS',records,reserved_pending,study_current_reconciled:1,new_pass:0,c09:'REVIEW'};
}

// Diagnose both directions: a node may be covered while individual native families
// remain unlinked. Preserve exact IDs, do not infer a procedural link from depth or topic.
export function summarizeCellProcedureCoverage(forward,links){
 const by=new Map(forward.map(q=>[q.id,q]));assert.equal(by.size,forward.length,'duplicate forward identity');
 const linked=new Set();
 for(const p of links){
  const q=by.get(p.id);assert.ok(q&&q.hash===p.content_hash,'stale procedure association '+p.id);
  assert.equal(q.role,p.role);assert.equal(q.family,p.family);assert.equal(q.level,p.level);
  assert.ok(q.objective_ids.includes(p.objective));
  if(p.status==='PROCEDURE_REVIEW')linked.add(q.id);
 }
 const buckets=new Map();
 for(const q of forward){
  assert.ok(typeof q.family==='string'&&q.family&&typeof q.level==='string'&&q.level);
  const key=JSON.stringify([q.role,q.family,q.level,q.mode??null]);
  if(!buckets.has(key))buckets.set(key,{role:q.role,family:q.family,level:q.level,mode:q.mode??null,ids:[],linked_ids:[],unlinked_ids:[]});
  const b=buckets.get(key);b.ids.push(q.id);(linked.has(q.id)?b.linked_ids:b.unlinked_ids).push(q.id);
 }
 return {linked:linked.size,total:forward.length,unlinked_ids:forward.filter(q=>!linked.has(q.id)).map(q=>q.id),buckets:[...buckets.values()],authority:'PROCEDURE_ASSOCIATION_DIAGNOSTIC_NO_PASS',c09:'REVIEW',new_pass:0};
}

// v1.11: focal review of actual conceptual requirements and official form
// analogues, not a new gate or a decision on historical A/H receipts.
// Source inspected: GUIA-PRE-U-UNAH-2026.pdf, sha256 below, printed pages 4,7,27,28,74.
// Each comparison specifies what matches and what is not established.
const phumaGuide={name:'GUIA-PRE-U-UNAH-2026.pdf',sha256:'cd248afe2a90605b1037f3b2fa6d32f070a6a457a6c4830d24b6c6784eaeabf0',curriculum_printed_page:7,format_printed_page:4};
const focalParity=[
 ['basico-023','modification','CE-03',27,'Biología ejemplo 1','Caso breve que identifica el mecanismo biológico de una observación; cuatro alternativas categóricas. El tema concreto no es el del ejemplo.','FORM_ANALOGUE_REVIEW'],
 ['intermedio-001','growth','CE-01',27,'Biología ejemplo 1','Contexto experimental y selección de una interpretación; dos registros y dos variables incrementan la carga respecto del ejemplo.','FORM_ANALOGUE_REVIEW'],
 ['intermedio-002','tissue','CE-01',27,'Biología ejemplo 1','Interpretar relación biológica respaldada por observaciones; recuperación y control estructural añaden condiciones.','FORM_ANALOGUE_REVIEW'],
 ['intermedio-034','fraction','CE-03',28,'Biología ejemplo 2','Situación experimental e interpretación de mediciones; el ejemplo identifica una variable, no evalúa el límite de extrapolación de fracciones.','FORM_DEPTH_REVIEW'],
 ['intermedio-048','separate','CE-03',28,'Biología ejemplo 2','Selección única sobre variables de un ensayo; elegir mediciones discriminantes excede la identificación directa del ejemplo.','FORM_DEPTH_REVIEW'],
 ['avanzado-026','balance','CE-03',74,'Ciencias Naturales práctica 99','Integra datos para una conclusión en selección única; la práctica 99 combina información conceptual, no reconstruye dos cantidades de ATP. No demuestra por sí sola esta carga numérica.','FORM_DEPTH_REVIEW']
];
export function reviewCellV111Parity({projection=projectCellUniCoverageRepairs(),links,support,delta,play_checkout}){
 assert.equal(play_checkout,'9edbb4d3add1921b70774e7c05deae72de5a45e2');
 const canonical=projectCellUniCoverageRepairs(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(by.size,168);assert.equal(projection.rows.length,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale PC/PF identity '+q.id);
 assert.equal(support.length,6);assert.equal(new Set(support.map(q=>q.id)).size,6);
 const changes=new Map([...canonical.changes,...canonical.coverage_changes].map(q=>[q.id,q.content_hash]));
 const records=focalParity.map(([suffix,feature,objective,page,example,comparison,status])=>{
  const id=sid(suffix),q=by.get(id),h=digest(q);assert.equal(h,changes.get(id));assert.equal(q.objective,objective);assert.equal(q.bankRole,'estudio');
  assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);
  const p=links.find(l=>l.id===id&&l.content_hash===h&&l.objective===objective&&l.status==='PROCEDURE_REVIEW');
  assert.ok(p,'missing procedure link '+id);assert.equal(p.level,q.level);assert.equal(p.family,q.familyId);
  const witness=support.find(x=>x.id===feature);assert.ok(witness&&witness.objective===objective,'missing taught support '+feature);
  const d=delta.find(x=>x.id===witness.bridge_id&&x.objective===objective);
  assert.ok(d&&d.hash===witness.hash&&/^[a-f0-9]{64}$/.test(witness.hash),'stale taught support '+feature);
  return {id,content_hash:h,objective,family:q.familyId,level:q.level,role:q.bankRole,pc:{status:'CANDIDATE_SUPPORT_REVIEW',node:p.node,procedure:p.procedure,bridge_id:witness.bridge_id,bridge_hash:witness.hash,play_checkout},pf:{status,source:phumaGuide,printed_page:page,physical_page:page+1,example,comparison},new_pass:0};
 });
 assert.equal(records.length,changes.size);
 return {authority:'CELL_V111_FOCAL_PC_PF_REVIEW_NO_PASS',records,pc_candidate_support:records.length,pf_analogue:records.filter(x=>x.pf.status==='FORM_ANALOGUE_REVIEW').length,pf_depth_review:records.filter(x=>x.pf.status==='FORM_DEPTH_REVIEW').length,c09:'REVIEW',new_pass:0};
}
