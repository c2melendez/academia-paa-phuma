// Explicit focal procedure associations, not lexical equivalence or new PASS.
import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';
import {projectCellUniCoverageRepairs} from './cell-uni-coverage-repairs.mjs';
const sid=s=>'adm-estudio-celula-'+s,eid=s=>'adm-simulacro-celula-'+s;
// Each anchor describes the actual stimulus, not merely the objective label.
// Keep the rationale and the limit of the shared procedure explicit.
const specs=[
 ['CE-R2-APP-0','CE-01','study','intermedio-001',/recuento pasa de 20 a 40/,'Distinguir crecimiento individual y proliferación mediante dos variables y seguimiento.','Compara dos cultivos con seguimiento; no repite los dos dibujos del guiado.'],
 ['CE-T6-R4','CE-03','study','avanzado-026',/Una medición independiente confirma igual aporte mitocondrial/,'Reconstruir contribuciones faltantes mediante resta y una igualdad medida.','Compara cultivos y localiza una diferencia no mitocondrial; no repite la intervención antes/después.'],
 ['CE-R2-LINAGE','CE-01','study','avanzado-001',/seguimiento del primero identifica todas las unidades hijas/,'Distinguir seguimiento de descendencia frente a recuento aislado.','El caso avanzado exige interpretar dos cultivos; el guiado compara dos observaciones.'],
 ['CE-R2-APP-1','CE-01','study','basico-001',/alga de una sola célula capta nutrientes/,'Relacionar actividad celular con unidad funcional.','El ejercicio básico aborda organismo unicelular, no pérdida funcional de un tejido; vínculo parcial.','PARTIAL'],
 ['CE-R2-APP-2','CE-01','study','intermedio-007',/partículas aumentan solo cuando hay células susceptibles/,'Distinguir dependencia de maquinaria hospedera y organización celular.','El ejercicio interpreta producción viral bajo intervención, no identifica un rótulo aislado.'],
 ['CE-R2-EVIDENCE','CE-02','study','intermedio-016',/confunde ausencia de núcleo con ausencia de ADN/,'Seleccionar observación de localización del ADN y envoltura para discriminar organización.','La pregunta parte de una confusión conceptual, no del esquema incompleto del guiado.'],
 ['CE-R2-APP-3','CE-03','study','intermedio-049',/canal de membrana deja de conducir un soluto/,'Inferir el efecto directo de alterar transporte específico sin atribuir fallas a otros organelos.','El estímulo conserva otros organelos; cotejar materialidad de la decisión antes de admisión.'],
 ['CE-R2-APP-4','CE-03','study','avanzado-023',/recibe una modificación química.*llega al destino correcto/,'Separar fabricación, modificación y distribución de carga.','El caso avanzado distingue modificación química de entrega normal; el guiado distingue fabricación de clasificación.'],
 ['CE-R2-APP-5','CE-03','study','avanzado-030',/Dos cámaras contienen mitocondrias aisladas/,'Interpretar aporte energético según condiciones y límites de medición.','El ensayo mide organelos aislados, no dos fracciones celulares; vínculo parcial.','PARTIAL'],
 ['CE-R2-APP-6','CE-04','exam','avanzado-005',/menor volumen del compartimento acuoso y pérdida de firmeza/,'Relacionar estado hídrico, turgencia y pared intacta.','El reservado requiere predecir dos recuperaciones independientes, no repetir el caso guiado.'],
 ['CE-R2-APP-7','CE-04','study','intermedio-039',/A y B tienen núcleo y mitocondrias/,'Distinguir rasgos compartidos de rasgos diagnósticos.','Estudio evalúa datos incompletos, no atribuye origen confirmado a las muestras.'],
 ['CE-T1','CE-01','study','avanzado-001',/seguimiento del primero identifica todas las unidades hijas/,'Inferir procedencia celular a partir de seguimiento temporal.','Comparte principio y procedimiento, no el estímulo de levadura del transfer.'],
 ['CE-T2','CE-02','study','avanzado-011',/tinción de envoltura nuclear validada en controles/,'Inferir organización a partir de evidencia nuclear suficiente.','El caso avanzado añade validez de marcador; no reproduce el caso de dos microorganismos.'],
 ['CE-T3','CE-03','study','intermedio-048',/bloquea la respiración mitocondrial sin alterar inicialmente la glucólisis/,'Localizar el aporte respiratorio afectado sin eliminar otras vías.','El ejercicio y la transferencia comparten una decisión central; revisar materialidad de manera explícita.','MATERIAL_REVIEW'],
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
  if(nodes)assert.ok(nodes.some(n=>n.id===node&&n.objective_ids.includes(objective)),'missing native Repaso node '+node);
  records.push({node,id:item.id,content_hash:digest(item),objective,family:item.familyId,level:item.level,role:item.bankRole,procedure,limit,status,new_pass:0});
 }
 const gaps=unmatched.filter(q=>['CE-R2-APP-0','CE-T6-R4'].includes(q.node));
 return {authority:'CELL_NATIVE_PROCEDURE_ASSOCIATIONS_NO_PASS',records,unmatched,gaps,new_pass:0,c09:'REVIEW'};
}
