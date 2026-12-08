// Explicit focal procedure associations, not lexical equivalence or new PASS.
import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';
import {projectCellUniCoverageRepairs} from './cell-uni-coverage-repairs.mjs';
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
];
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
  records.push({node,id:item.id,content_hash:digest(item),objective,family:item.familyId,level:item.level,role:item.bankRole,procedure,limit,status,new_pass:0});
 }
 const gaps=unmatched.filter(q=>['CE-03','CE-R2-APP-0','CE-T6-R4'].includes(q.node));
 assert.equal(new Set(records.map(q=>q.node+'|'+q.id)).size,records.length,'duplicate procedure association');
 return {authority:'CELL_NATIVE_PROCEDURE_ASSOCIATIONS_NO_PASS',records,unmatched,gaps,new_pass:0,c09:'REVIEW'};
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
 assert.equal(play_checkout,'e061302ff9a22e13af2ecaf9f768925dafd44353');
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
