// Five Study successors for demonstrated coverage gaps. No bank expansion,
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
  ],node:'CE-T6-R4',reason:'El predecesor infería disminución respiratoria con glucólisis conservada, procedimiento ya presente en CE-T3. El sucesor reconstruye dos contribuciones a partir de totales y una igualdad medida entre cultivos; no repite el balance antes/después de Repaso o el reservado.'},

 {id:'adm-estudio-celula-intermedio-002',objective:'CE-01',level:'intermedio',
  predecessor:/Se mantienen células de un tejido en un medio nutritivo/,
  family:'cell-study-funcion-tejido',
  prompt:'Dos fragmentos equivalentes de tejido muscular conservan su número de células y organización. En uno, un tratamiento reversible reduce la capacidad de contracción de sus células; la fuerza del fragmento disminuye. Al retirar el tratamiento se recuperan ambas mediciones. ¿Qué relación está respaldada por este ensayo?',
  answer:'La función del tejido depende de la actividad de sus células; conservar su organización no garantiza conservar su función',
  explanation:'La estructura y el número de células se mantienen. La disminución y recuperación de la actividad celular acompañan la disminución y recuperación de fuerza del tejido. El ensayo respalda la contribución funcional de las células al tejido sin demostrar que una sola célula pueda sustituir al tejido completo.',
  wrong:[
   ['La fuerza disminuye porque desaparecen las células del fragmento','El registro conserva el número y organización de las células.'],
   ['Una célula aislada puede realizar por sí sola toda la función del músculo','El ensayo mide la función de un conjunto organizado, no la suficiencia de una célula aislada.'],
   ['La organización conservada garantiza fuerza constante','La fuerza cambia aun cuando la organización permanece.']
  ],node:'CE-R2-APP-1',reason:'El predecesor solo medía actividad de unidades aisladas. El sucesor relaciona actividad celular, función tisular y recuperación, manteniendo estructura y número constantes.'},
 {id:'adm-estudio-celula-intermedio-034',objective:'CE-03',level:'intermedio',
  predecessor:/Una muestra contiene ATP pero no se conoce el tejido ni las condiciones/,
  family:'cell-study-fracciones-energeticas',
  prompt:'En un modelo experimental se separa una preparación celular en una fracción de citosol y otra con mitocondrias intactas. Ambas producen ATP con los sustratos apropiados. Un inhibidor específico de la cadena respiratoria detiene la producción medida en la fracción mitocondrial, pero la fracción citosólica sigue produciendo ATP. ¿Qué conclusión distingue los resultados?',
  answer:'Las fracciones aportan ATP mediante procesos diferenciables; el ensayo no permite calcular su contribución dentro de la célula intacta',
  explanation:'La fracción con mitocondrias requiere la cadena respiratoria para la producción medida, mientras el citosol conserva producción de ATP, compatible con glucólisis. Separar fracciones demuestra vías diferenciables, pero sin conocer cantidades, condiciones celulares y recuperación de fracciones no se calcula el aporte en una célula intacta.',
  wrong:[
   ['Todo ATP de las dos fracciones depende de la cadena respiratoria','La fracción citosólica mantiene producción pese a la inhibición específica.'],
   ['La producción citosólica demuestra que allí hay mitocondrias intactas','El citosol puede producir ATP por procesos como la glucólisis sin requerir mitocondrias.'],
   ['Cada fracción aporta exactamente la mitad del ATP celular','No se midieron cantidades comparables ni aportes en la célula intacta.']
  ],node:'CE-R2-APP-5',reason:'El predecesor preguntaba por la insuficiencia de un dato de ATP total, regla cubierta por otros casos avanzados. El sucesor exige distinguir procesos y límites de un ensayo por fracciones.'},
 {id:'adm-estudio-celula-intermedio-048',objective:'CE-03',level:'intermedio',
  predecessor:/Se bloquea la respiración mitocondrial sin alterar inicialmente la glucólisis/,
  family:'cell-study-control-aporte-oxidativo',
  prompt:'En un cultivo aerobio, después de un tratamiento disminuye el ATP total. Se proponen dos explicaciones: menor aporte de la respiración mitocondrial o menor aporte de la glucólisis. ¿Qué mediciones permitirían distinguir ambas explicaciones sin usar únicamente el ATP total?',
  answer:'Medir por separado el aporte respiratorio mitocondrial y el aporte glucolítico antes y después del tratamiento, con condiciones comparables',
  explanation:'El ATP total puede disminuir por cambios de distintas vías. Comparar por separado sus aportes en condiciones equivalentes permite localizar cuál cambia y cuál se conserva. Sin estas mediciones no se atribuye el resultado agregado a un proceso específico.',
  wrong:[
   ['Medir únicamente el ATP total después del tratamiento','El resultado agregado no separa las dos hipótesis.'],
   ['Medir solo la cantidad de ADN nuclear','La cantidad de ADN no mide directamente la producción de ATP de ninguna de las dos vías.'],
   ['Cambiar simultáneamente los sustratos y la temperatura de los cultivos','Cambiar otras condiciones introduce explicaciones alternativas y no separa los aportes.']
  ],node:'CE-T3',reason:'El predecesor repetía la predicción de aporte mitocondrial afectado con otras vías conservadas. El sucesor pide diseñar la medición discriminante cuando esa localización aún no se conoce; conserva la regla curricular.'}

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
  const successor={...q,familyId:s.family,prompt:s.prompt,options,explanation:s.explanation,wrongExplanation:s.explanation,optionExplanations:Object.fromEntries(options.map((o,i)=>[i,o===s.answer?s.explanation:feedback.get(o)+' '+s.explanation])),bankVersion:q.bankVersion+(q.id.endsWith('intermedio-002')?2:1),variationClass:'REPAIRED_CANDIDATE'};
  assert.equal(successor.candidateOnly,true);assert.equal(successor.semantic_status,'REVIEW');assert.notEqual(stimulusKey(q),stimulusKey(successor));
  let prior_candidate_hash;
  if(q.id.endsWith('intermedio-002')){
   const priorOptions=[...options];priorOptions[q.correct]='La función del tejido depende de la actividad coordinada de sus células; conservar su organización no garantiza conservar su función';
   prior_candidate_hash=digest({...successor,options:priorOptions,bankVersion:q.bankVersion+1});
   assert.equal(prior_candidate_hash,'f26f026127cee40923d3ecd6bd66ff044d733f4318f581c0165bc026df02dbfe','muscle predecessor identity changed');
  }
  changes.push({...(prior_candidate_hash?{prior_candidate_hash}:{}),id:q.id,node:s.node,predecessor_hash:digest(q),content_hash:digest(successor),previous_family:q.familyId,family:successor.familyId,reason:s.reason,invalidated:[...'ABCDEFGH'],decision:'REVIEW',new_pass:0});
  return successor;
 });
 assert.equal(changes.length,specs.length);assert.equal(rows.filter(q=>digest(q)!==digest(by.get(q.id))).length,specs.length);
 const audit=auditIdentities(rows);assert.deepEqual(audit.duplicateIds,[]);assert.deepEqual(audit.stimulusCollisions,[]);
 assert.ok(rows.filter(q=>q.bankRole==='simulacro').every(q=>digest(q)===digest(by.get(q.id))));
 return {...projection,authority:'CELL_UNI_COVERAGE_SUCCESSORS_NO_PASS',rows,coverage_changes:changes,coverage_summary:{study:150,exam:18,changed:specs.length,unchanged_study:150-specs.length,unchanged_exam:18,new_pass:0},publication_authorized:false};
}

// ADM v1.11: replace the one residual compound-form question, not the five
// compatible dossiers. Keep projectCellUniCoverageRepairs() immutable in
// output so historical H/G receipts remain bound to their original payloads.
// This new successor is candidate-only and needs fresh individual A-H.
export function projectCellUniSingleDecisionRepair({projection=projectCellUniCoverageRepairs()}={}){
 const canonical=projectCellUniCoverageRepairs(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(projection.rows.length,168);assert.equal(by.size,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale single-decision repair scope '+q.id);
 const id='adm-estudio-celula-avanzado-026',before=by.get(id);
 assert.equal(digest(before),'6316641c87c26d7f5e70d588ef7876f3133cad65e0e388f0755b434dd50a5848');
 assert.equal(before.bankRole,'estudio');assert.equal(before.objective,'CE-03');assert.equal(before.level,'avanzado');
 const oldQuestion='¿Qué conclusión cuantitativa se obtiene y qué afirmación debe descartarse?';
 assert.ok(before.prompt.endsWith(oldQuestion));
 const prompt=before.prompt.slice(0,-oldQuestion.length)+'¿Cuántas unidades de ATP aportan las otras vías en el cultivo B?';
 const answer='12 unidades',wrong=[
  ['24 unidades','La igualdad medida corresponde al aporte mitocondrial, no a las otras vías.'],
  ['36 unidades','Restar 24 a 60 supone que las otras vías aportan 24 en B; la igualdad medida fija el aporte mitocondrial.'],
  ['48 unidades','Ese es el aporte mitocondrial común; se pregunta por las otras vías de B.']
 ];
 const options=wrong.map(x=>x[0]);options.splice(before.correct,0,answer);
 const explanation='Primero se calcula el aporte mitocondrial de A: 72 − 24 = 48 unidades. La medición independiente establece 48 también en B. Por tanto, las otras vías de B aportan 60 − 48 = 12 unidades. No se identifica una vía específica ni su causa con estos datos.';
 const feedback=new Map(wrong);
 const successor={...before,prompt,options,explanation,wrongExplanation:explanation,optionExplanations:Object.fromEntries(options.map((o,i)=>[i,o===answer?explanation:feedback.get(o)+' '+explanation])),bankVersion:before.bankVersion+1,variationClass:'REPAIRED_CANDIDATE'};
 assert.equal(successor.candidateOnly,true);assert.equal(successor.semantic_status,'REVIEW');assert.equal(successor.reviewStatus,'REVIEW');
 assert.notEqual(stimulusKey(before),stimulusKey(successor));
 const rows=projection.rows.map(q=>q.id===id?successor:q);
 const audit=auditIdentities(rows);assert.deepEqual(audit.duplicateIds,[]);assert.deepEqual(audit.stimulusCollisions,[]);
 assert.equal(rows.filter(q=>digest(q)!==digest(by.get(q.id))).length,1);
 const change={id,node:'CE-T6-R4',predecessor_hash:digest(before),content_hash:digest(successor),previous_family:before.familyId,family:successor.familyId,reason:'ADM v1.11: una sola cantidad solicitada, forma de cálculo contextual de Guía PHUMA 2026 p. impresa 72 práctica 88; conserva la reconstrucción de dos pasos y la igualdad medida, sin pedir una segunda afirmación.',invalidated:[...'ABCDEFGH'],decision:'REVIEW',new_pass:0};
 return {...projection,authority:'CELL_UNI_SINGLE_DECISION_SUCCESSOR_NO_PASS',rows,single_decision_changes:[change],publication_authorized:false,new_pass:0};
}


// V1.11: keep the existing six repairs and remove only material answer cues in
// two intermediate Study items. This successor is isolated from admission.
export function projectCellV111DistractorRepairs({projection=projectCellUniSingleDecisionRepair()}={}){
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
 return {...projection,authority:'CELL_V111_DISTRACTOR_SUCCESSORS_NO_PASS',rows,distractor_changes:changes,publication_authorized:false,new_pass:0};
}
