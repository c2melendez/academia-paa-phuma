// Exact current local pair review. Common knowledge and procedures are allowed;
 // only identical evaluative decisions are material conflicts. Not a full G receipt.
import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';
import {projectCellUniLocalRepair} from './cell-uni-local-repair.mjs';
const sid=s=>'adm-estudio-celula-'+s,eid=s=>'adm-simulacro-celula-'+s;
const specs=[
 ['basico-002',[['exam','basico-001'],['study','basico-010']],/ficha de teoría celular/, 'Reconocer un error de escala: órgano completo no equivale a una célula. El otro reservado identifica una unidad celular entre niveles; Estudio identifica un organismo unicelular completo. Cambian la relación evaluada y la evidencia, no solo el nombre.', 'Suficiencia local; examinar decisiones de escala de Juegos y Repaso.'],
 ['basico-003',[['study','basico-013'],['study','basico-014']],/leyenda para dos esquemas/, 'El examen asigna simultáneamente dos rótulos funcionales en orden. Los sucesores de Estudio explican independencia de traducción respecto de núcleo y extensión espacial del límite celular. Son reglas comunes, no las dos señales que exige rotular el examen.', 'Suficiencia local; comprobar si alguna decisión doble de Juegos ya presenta esa pareja.'],
 ['basico-004',[['study','basico-023']],/destinos diferentes después del procesamiento inicial/, 'La nueva práctica reconoce modificación química mediante incorporación de azúcares; el examen decide clasificación según destino. Ambas son funciones de Golgi, pero la evidencia y decisión no son equivalentes.', 'Suficiencia local tras reparar Estudio; falta revisión material de los ejemplos guiados y Juegos.'],
 ['intermedio-001',[['study','intermedio-004'],['study','intermedio-005']],/cortes de tres organismos tomados al mismo tiempo/, 'Estudio 004 ahora distingue células y material extracelular. Estudio 005 evalúa la insuficiencia de una fotografía final para determinar procedencia. El examen contrasta dos postulados con cortes simultáneos, seleccionando cuál se apoya y cuál exige evidencia distinta. Compartir la regla temporal no equivale a reproducir el contraste completo.', 'Suficiencia local; revisar combinaciones de postulados en Juegos.'],
 ['intermedio-005',[['study','intermedio-036'],['study','intermedio-039'],['study','intermedio-042']],/ficha P describe célula de hoja/, 'El examen selecciona una estructura común y una función exclusiva del modelo de hoja. Estudio compara asignación animal/vegetal, insuficiencia de núcleo y mitocondrias y respiración compartida. No pide el cruce estructura común/función diferencial bajo esa combinación de modelos.', 'Suficiencia local; revisar pares de Juegos y modelos anatómicos.'],
 ['avanzado-003',[['study','avanzado-023'],['study','avanzado-050'],['study','intermedio-047']],/75 moléculas de B fueron enviadas a otro destino/, 'El examen localiza un defecto selectivo de clasificación utilizando dos cargas y un balance de llegada correcta/alternativa. Estudio 023 distingue modificación química de entrega conservada, 050 evita localizar una etapa sin seguimiento interno, y 047 parte de una interrupción de clasificación ya identificada. Conocer la función de Golgi es legítimo; inferir qué etapa falla con dos registros discriminantes constituye una decisión distinta.', 'Suficiencia local; revisar caso de dos cargas de Juegos y Repaso, sin usar el balance como único argumento.']
];
export function reviewCellUniLocalPairs({projection=projectCellUniLocalRepair()}={}){
 const canonical=projectCellUniLocalRepair(),rows=projection.rows,by=new Map(rows.map(q=>[q.id,q]));
 assert.equal(by.size,168);assert.equal(rows.length,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale local review identity '+q.id);
 const held=new Map(canonical.held.map(q=>[q.id,q.content_hash]));
 const records=specs.map(([suffix,peers,pattern,reason,limit])=>{
  const q=by.get(eid(suffix));assert.equal(digest(q),held.get(q.id));assert.match(q.prompt,pattern);
  const comparisons=peers.map(([role,id])=>{
   const p=by.get(role==='exam'?eid(id):sid(id));assert.ok(p&&p.id!==q.id);
   return {id:p.id,content_hash:digest(p),role:p.bankRole,level:p.level};
  });
  assert.ok(comparisons.length>0);
  return {id:q.id,content_hash:digest(q),comparisons,local_decision:'DISTINCT_PEDAGOGICAL_DECISION',reason,limit,full_G_pending:true,semantic_status:'REVIEW',new_pass:0};
 });
 assert.deepEqual(records.map(q=>q.id).sort(),[...held.keys()].sort());
 return {authority:'CELL_UNI_FOCUSED_LOCAL_REVIEW_NO_PASS',records,new_pass:0,full_G_pending:6};
}
