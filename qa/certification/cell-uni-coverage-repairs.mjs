// Two new Study successors for demonstrated coverage gaps. No bank expansion,
 // no reserved rewrite, no inherited A-H. Preserve the historical projections.
import assert from 'node:assert/strict';
import {projectCellUniLocalRepair} from './cell-uni-local-repair.mjs';
import {digest} from './incremental-index.mjs';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';
const specs=[
 {id:'adm-estudio-celula-intermedio-001',objective:'CE-01',level:'intermedio',
  predecessor:/aparecen más unidades, pero no se ve su origen/,
  family:'cell-study-crecimiento-proliferacion',
  prompt:'Se siguen todas las células de dos cultivos cerrados. En A se conservan las 20 células iniciales y cada una aumenta de volumen. En B se registran divisiones de las células iniciales: el recuento pasa de 20 a 40 y el volumen medio final es igual al inicial. ¿Qué interpretación diferencia los registros?',
  answer:'A muestra crecimiento individual sin aumento del número; B muestra proliferación aunque el volumen medio no aumente',
  explanation:'En A se sigue a las mismas 20 células y se observa su aumento de volumen. En B el seguimiento documenta divisiones y el recuento se duplica; la estabilidad del volumen medio no contradice la proliferación. Tamaño individual y número celular son variables distintas.',
  wrong:[
   ['A y B muestran proliferación porque aumenta alguna medida','En A se conservan las mismas 20 células; aumentar volumen no implica formar células nuevas.'],
   ['Solo A prolifera porque sus células aumentan de volumen','El volumen no mide el número de células; B sí registra divisiones y aumento del recuento.'],
   ['B no puede mostrar proliferación mientras el volumen medio permanezca igual','El número de células puede aumentar sin aumentar su volumen medio final.']
  ],node:'CE-R2-APP-0',reason:'El predecesor repetía la insuficiencia de un recuento para inferir linaje, cubierta también por Estudio intermedio-005. El sucesor interpreta dos variables en dos cultivos con seguimiento y cubre crecimiento frente a proliferación.'},
 {id:'adm-estudio-celula-avanzado-026',objective:'CE-03',level:'avanzado',
  predecessor:/conserva glucólisis y sustratos.*reduce el ATP generado/,
  family:'cell-study-balance-reconstruccion',
  prompt:'En dos cultivos aerobios A y B se mide la producción de ATP durante el mismo intervalo. Solo se contabilizan dos aportes: mitocondrial y otras vías. A produce 72 unidades en total, 24 de otras vías; B produce 60 unidades en total. Una medición independiente confirma igual aporte mitocondrial en ambos. ¿Qué conclusión cuantitativa se obtiene y qué afirmación debe descartarse?',
  answer:'El aporte mitocondrial es 48 en ambos; las otras vías aportan 12 en B, por lo que no son iguales entre cultivos',
  explanation:'En A el aporte mitocondrial es 72 − 24 = 48. Como la medición confirma el mismo aporte en B, sus otras vías aportan 60 − 48 = 12. La diferencia total de 12 se encuentra en las otras vías medidas; no se puede identificar una vía específica ni una causa biológica con estos datos.',
  wrong:[
   ['El aporte mitocondrial es 36 en B porque el total es menor en 12','La medición independiente establece igualdad del aporte mitocondrial: 48 en ambos.'],
   ['Las otras vías aportan 24 en ambos y el aporte mitocondrial también es igual','Si ambos aportes fueran iguales, los totales también serían iguales.'],
   ['B carece de producción mitocondrial y sus 60 unidades provienen de otras vías','El aporte mitocondrial medido es igual al de A, no cero.']
  ],node:'CE-T6-R4',reason:'El predecesor infería disminución respiratoria con glucólisis conservada, procedimiento ya presente en CE-T3. El sucesor reconstruye dos contribuciones a partir de totales y una igualdad medida entre cultivos; no repite el balance antes/después de Repaso o el reservado.'}
];
export function projectCellUniCoverageRepairs({projection=projectCellUniLocalRepair()}={}){
 const canonical=projectCellUniLocalRepair(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(projection.rows.length,168);assert.equal(by.size,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale coverage identity '+q.id);
 const patches=new Map(specs.map(q=>[q.id,q])),changes=[];
 const rows=projection.rows.map(q=>{
  const s=patches.get(q.id);if(!s)return q;
  assert.equal(q.bankRole,'estudio');assert.equal(q.objective,s.objective);assert.equal(q.level,s.level);assert.match(q.prompt,s.predecessor);
  const options=s.wrong.map(x=>x[0]);options.splice(q.correct,0,s.answer);
  const feedback=new Map(s.wrong);assert.equal(new Set(options).size,4);
  const successor={...q,familyId:s.family,prompt:s.prompt,options,explanation:s.explanation,wrongExplanation:s.explanation,optionExplanations:Object.fromEntries(options.map((o,i)=>[i,o===s.answer?s.explanation:feedback.get(o)+' '+s.explanation])),bankVersion:q.bankVersion+1,variationClass:'REPAIRED_CANDIDATE'};
  assert.equal(successor.candidateOnly,true);assert.equal(successor.semantic_status,'REVIEW');assert.notEqual(stimulusKey(q),stimulusKey(successor));
  changes.push({id:q.id,node:s.node,predecessor_hash:digest(q),content_hash:digest(successor),previous_family:q.familyId,family:successor.familyId,reason:s.reason,invalidated:[...'ABCDEFGH'],decision:'REVIEW',new_pass:0});
  return successor;
 });
 assert.equal(changes.length,2);assert.equal(rows.filter(q=>digest(q)!==digest(by.get(q.id))).length,2);
 const audit=auditIdentities(rows);assert.deepEqual(audit.duplicateIds,[]);assert.deepEqual(audit.stimulusCollisions,[]);
 assert.ok(rows.filter(q=>q.bankRole==='simulacro').every(q=>digest(q)===digest(by.get(q.id))));
 return {...projection,authority:'CELL_UNI_COVERAGE_SUCCESSORS_NO_PASS',rows,coverage_changes:changes,coverage_summary:{study:150,exam:18,changed:2,unchanged_study:148,unchanged_exam:18,new_pass:0},publication_authorized:false};
}
