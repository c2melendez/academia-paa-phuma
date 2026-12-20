import assert from 'node:assert/strict';
import {projectCellUniSingleDecisionRepair} from './cell-uni-coverage-repairs.mjs';
import {digest} from './incremental-index.mjs';
import {auditIdentities,stimulusKey} from '../../src/certification/identity.js';


// V1.11: keep the existing six repairs and remove only material answer cues in
// two intermediate Study items. This successor is isolated from admission.
let _distractorCache;
export function projectCellV111DistractorRepairs(_opts){
 const hasProjection = !!(_opts && _opts.projection !== undefined);
 if(!hasProjection && _distractorCache) return structuredClone(_distractorCache);
 const projection = hasProjection ? _opts.projection : projectCellUniSingleDecisionRepair();
 const canonical=projectCellUniSingleDecisionRepair(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(projection.rows.length,168);assert.equal(by.size,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale distractor repair scope '+q.id);
 const repairs=[
  {id:'adm-estudio-celula-intermedio-034',node:'CE-R2-APP-5',
   question:'¿Qué conclusión está respaldada directamente por estos resultados?',
   answer:'El citosol produce ATP sin la cadena respiratoria; falta cuantificar los aportes en células intactas.',
   wrong:[
    ['El citosol produce ATP sin la cadena respiratoria; su aporte en células intactas supera al mitocondrial.','La producción de ATP citosólica no establece cuánto aporta respecto de las mitocondrias en células intactas.'],
    ['El ATP mitocondrial disminuye por el inhibidor; el aporte citosólico aumenta en células intactas.','Se observa producción citosólica conservada en una fracción, no un aumento compensatorio dentro de células intactas.'],
    ['Ambas fracciones producen ATP antes del inhibidor; sus aportes son equivalentes en células intactas.','Detectar ATP en dos fracciones no demuestra igualdad cuantitativa de sus aportes.']
   ],
   explanation:'En la fracción mitocondrial se detiene la producción medida al inhibir la cadena respiratoria. La fracción citosólica conserva producción, compatible con glucólisis. Estos datos distinguen procesos en las fracciones; no cuantifican sus aportes dentro de una célula intacta.',
   reason:'Sustituir distractores categóricos o fácilmente descartables por inferencias alternativas plausibles sobre los mismos datos. Evaluar una conclusión respaldada, sin añadir prerrequisitos.'},
  {id:'adm-estudio-celula-intermedio-048',node:'CE-T3',
   question:'¿Qué diseño de medición permite distinguir si cambia uno de los aportes o ambos?',
   answer:'Medir ambos aportes antes y después del tratamiento, manteniendo comparables las condiciones.',
   wrong:[
    ['Medir ambos aportes después del tratamiento y comparar sus valores entre sí.','Comparar dos vías después del tratamiento no indica cuánto cambió cada una respecto de su valor inicial.'],
    ['Medir el aporte mitocondrial antes y el glucolítico después, en las mismas condiciones.','Se comparan vías diferentes en momentos diferentes; falta una medición inicial y final para cada vía.'],
    ['Medir ambos aportes antes y después, variando también la temperatura entre las mediciones.','Variar la temperatura introduce otro factor y no permite atribuir las diferencias al tratamiento en condiciones comparables.']
   ],
   explanation:'Para localizar el cambio, se mide cada aporte antes y después del tratamiento en condiciones comparables. Así se identifica si disminuye el aporte respiratorio, el glucolítico o ambos. Un valor final aislado, una comparación entre vías distintas o un cambio adicional de condiciones no responde a esa pregunta.',
   reason:'Reemplazar opciones ajenas a la decisión experimental por diseños de medición plausibles con fallos concretos de comparación, temporalidad o control.'}
 ];
 const specs=new Map(repairs.map(s=>[s.id,s])),changes=[];
 const rows=projection.rows.map(q=>{
  const s=specs.get(q.id);if(!s)return q;
  assert.equal(q.bankRole,'estudio');assert.equal(q.level,'intermedio');assert.equal(q.objective,'CE-03');
  assert.equal(q.candidateOnly,true);assert.equal(q.semantic_status,'REVIEW');
  const start=q.prompt.lastIndexOf('¿');assert.ok(start>0);
  const prompt=q.prompt.slice(0,start)+s.question;
  const options=s.wrong.map(x=>x[0]);options.splice(q.correct,0,s.answer);
  const feedback=new Map(s.wrong);
  assert.equal(new Set(options).size,4);
  const successor={...q,prompt,options,explanation:s.explanation,wrongExplanation:s.explanation,optionExplanations:Object.fromEntries(options.map((o,i)=>[i,o===s.answer?s.explanation:feedback.get(o)+' '+s.explanation])),bankVersion:q.bankVersion+1,variationClass:'REPAIRED_CANDIDATE'};
  assert.notEqual(stimulusKey(q),stimulusKey(successor));
  changes.push({id:q.id,node:s.node,predecessor_hash:digest(q),content_hash:digest(successor),reason:s.reason,invalidated:[...'ABCDEFGH'],decision:'REVIEW',new_pass:0});
  return successor;
 });
 assert.equal(changes.length,2);
 assert.equal(rows.filter(q=>digest(q)!==digest(by.get(q.id))).length,2);
 const audit=auditIdentities(rows);assert.deepEqual(audit.duplicateIds,[]);assert.deepEqual(audit.stimulusCollisions,[]);
 const _result={...projection,authority:'CELL_V111_DISTRACTOR_SUCCESSORS_NO_PASS',rows,distractor_changes:changes,publication_authorized:false,new_pass:0};
 if(!hasProjection) _distractorCache=structuredClone(_result);
 return _result;
}
