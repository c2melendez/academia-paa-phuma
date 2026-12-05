// Case-by-case Cell Study review. No admission, no active bank mutation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {cellStudyCandidates,cellExamCandidates} from '../data/cellCandidates.js';
import {verifyCellProposedWitness} from '../qa/certification/cell-proposed-witness.mjs';
import {digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {decideNativeDossier} from '../qa/certification/native-dossier-gate.mjs';
const source='tests/adm-cell-study-upper-dossiers.test.js';
const sha=x=>createHash('sha256').update(x).digest('hex');
// Independently transcribed answer TEXT, case-specific reasoning and difficulty.
// Optional fourth field: criteria left unresolved; no inferred acceptance.
const reviews={
 intermedio:[
 ['evaluar-postulado','CE-01','Recuento aislado no establece linaje; metabolismo apoya función; seguimiento de progenitora apoya procedencia; cortes de organismos apoyan composición.',[
 ['No permite probar el postulado','Aumentar unidades no muestra de dónde proceden.','Distinguir recuento de seguimiento causal.'],
 ['Respalda unidad funcional','Consumo de nutrientes por unidad demuestra actividad metabólica celular.','Relacionar medición individual con postulado.'],
 ['Respalda procedencia celular','La separación seguida en el tiempo muestra continuidad de progenitora y descendientes.','Interpretar secuencia temporal.'],
 ['Respalda composición celular','Tres organismos muestran unidades celulares, sin observación de su linaje.','Generalizar entre tres registros.'],
 ['No permite probar el postulado','Una imagen final no documenta procedencia; se requiere trazabilidad.','Reconocer limitación temporal.']]],
 ['virus-control','CE-01','Persistencia no equivale a reproducción; la dependencia de hospedero distingue replicación viral de división celular; genoma aislado no clasifica.',[
 ['Persistencia sin multiplicación','Recuento constante sin células demuestra presencia, no aumento neto.','Separar persistencia de producción.'],
 ['Dependencia de maquinaria celular','El aumento con células y su supresión al impedir uso de maquinaria apoyan dependencia.','Integrar condición y control.'],
 ['División celular','Crecimiento y separación en dos unidades con medio interno corresponden a división.','Reconocimiento directo del mecanismo; contraste con el nivel básico pendiente.','F'],
 ['Evidencia insuficiente de clasificación','Ácido nucleico compartido por virus y células no determina organización.','Valorar suficiencia de dato único.'],
 ['Persistencia sin multiplicación','Conservar genoma sin partículas hijas no demuestra replicación.','Distinguir conservación de producción.']]],
 ['comparar-evidencias','CE-02','Envoltura nuclear comprobada identifica eucariota; ADN, ribosomas, tamaño y forma no sustituyen ese dato.',[
 ['Solo A se identifica como eucariota','A tiene cromatina delimitada; B presenta cromosoma sin envoltura.','Comparar dos registros estructurales.'],
 ['Solo B se identifica como eucariota','Solo B presenta genoma delimitado; A carece de datos de ubicación.','Contrastar evidencia positiva e incompleta.'],
 ['Ambas se identifican como eucariotas','Ambas tienen envolturas; la diferencia de forma no invalida el rasgo.','Separar rasgo diagnóstico de variación morfológica.'],
 ['Ninguna queda identificada como eucariota','Ribosomas en A y ADN en B son rasgos compartidos, no prueban núcleo.','Combinar dos registros insuficientes.'],
 ['Solo A se identifica como eucariota','El núcleo de A basta; tamaño de B no determina organización.','Distinguir mediciones de distinto valor diagnóstico.']]],
 ['seleccionar-prueba','CE-02','Localización del genoma y envoltura discrimina; ribosomas y flujo de solutos prueban funciones comunes; tamaño puede solaparse.',[
 ['Localizar ADN y envoltura nuclear','Ubicar material genético permite mostrar ADN sin núcleo delimitado.','Elegir medición discriminante ante confusión.'],
 ['Buscar ribosomas','La estructura responsable de traducción se identifica directamente como ribosoma.','Reconocimiento directo de función; falta demostrar progresión.','F'],
 ['Examinar intercambio de solutos','La función de mantener medio interno se explora mediante intercambio selectivo.','Relacionar prueba funcional con condición de comparación.'],
 ['Medir tamaño','Bacteria grande y eucariota pequeña muestran solapamiento de tamaño.','Inferir insuficiencia desde contraejemplo.'],
 ['Localizar ADN y envoltura nuclear','Los tres rasgos registrados son compartidos; falta organización cromosómica.','Seleccionar dato ausente de un conjunto.']]],
 ['secuencia-secretora','CE-03','Traducción ensambla, retículo recibe, Golgi clasifica y vesículas entregan; no inferir fallo en una etapa por el mero nombre de otra.',[
 ['Ensamblaje del polipéptido','Marca inicial en cadena nueva indica incorporación de aminoácidos.','Identificación directa de traducción; revisar progresión.','F'],
 ['Entrada al compartimento inicial','Carga secretora permanece fuera del primer compartimento; investigar ingreso.','Inferir primer punto de fallo.'],
 ['Clasificación posterior','Carga llegó a procesamiento pero destino incorrecto indica clasificación.','Localizar alteración con etapa previa conservada.'],
 ['Entrega vesicular','Carga clasificada en transportadores que no llegan a superficie: falla entrega.','Separar clasificación y desplazamiento.'],
 ['Ensamblaje del polipéptido','Proteínas antiguas conservadas no compensan pérdida de incorporación nueva.','Discriminar síntesis actual de inventario anterior.']]],
 ['frontera-agua','CE-03','Flujo selectivo depende de membrana; resistencia de pared; presión de agua; envoltura delimita genoma.',[
 ['Transporte selectivo','Cambiar entrada de un soluto sin cambiar forma señala función de membrana.','Inferencia funcional bajo condición conservada.'],
 ['Soporte de pared','Resistencia disminuye con intercambio conservado; se investiga soporte.','Separar dos variables funcionales.'],
 ['Turgencia vacuolar','Pérdida de agua y flacidez con pared sin ruptura visible apoyan menor turgencia.','Relacionar condición hídrica y efecto mecánico.'],
 ['Organización nuclear','Cromosomas fuera de compartimento con superficie conservada indican pérdida de delimitación nuclear.','Distinguir envoltura interna de límite externo.'],
 ['Transporte selectivo','Con pared igual, expresión de canal explica ingreso diferencial del ion.','Comparar grupos con rasgo controlado.']]],
 ['energia-diferencial','CE-03','Respiración mitocondrial y fotosíntesis son distintas y coexistentes; ATP total no identifica su fuente.',[
 ['Respiración aerobia mitocondrial','Raíz aerobia con consumo de oxígeno asociado a ATP: se investiga respiración.','Relacionar tejido, oxígeno y energía.'],
 ['Fotosíntesis','Incorporar carbono inorgánico a orgánico bajo luz en hoja apoya fotosíntesis.','Interpretar evidencia funcional.'],
 ['Ambos procesos pueden coexistir','Fijación luminosa y consumo de oxígeno en oscuridad sustentan las dos funciones.','Integrar dos condiciones.'],
 ['No permite localizar el proceso','ATP sin tejido ni condiciones no permite asignar origen a un organelo.','Evaluar suficiencia del indicador agregado.'],
 ['Respiración aerobia mitocondrial','Tejido no fotosintético con actividad respiratoria obtiene ATP de respiración.','Aplicar función conocida; verificar exigencia intermedia.','F']]],
 ['modelos-matriz','CE-04','Pared de celulosa, cloroplastos y procedencia sustentan modelos; núcleo y mitocondria compartidos no discriminan.',[
 ['A es compatible con vegetal; B con animal','A posee pared y cloroplastos; B procede de epitelio animal.','Clasificar dos registros por evidencia explícita.'],
 ['B es compatible con vegetal; A con animal','A procede de músculo; B tiene pared de celulosa aun sin cloroplastos.','Clasificar con excepción fotosintética.'],
 ['Ambos compatibles con vegetal','Hoja y raíz son tejidos vegetales y presentan rasgos concordantes.','Comparar dos modelos vegetales diferentes.'],
 ['Datos insuficientes para distinguir','Núcleo y mitocondrias comunes no permiten atribuir origen.','Evaluar conjunto de rasgos compartidos.'],
 ['A es compatible con vegetal; B con animal','A posee pared de celulosa; B procede de mucosa animal sin pared.','Combinar estructura y procedencia.']]],
 ['excepciones-modelo','CE-04','Cloroplastos no universales en plantas; mitocondrias y núcleo comunes en modelos típicos; pared y membrana distintas.',[
 ['No toda célula vegetal posee cloroplastos','Tubérculo con pared y sin cloroplastos contradice universalidad.','Usar contraejemplo explícito.'],
 ['Animales y vegetales poseen mitocondrias','Hoja y músculo poseen organelos respiratorios.','Generalizar entre dos tipos.'],
 ['Núcleo no distingue animal de vegetal','Raíz y epitelio comparten cromosomas delimitados.','Evaluar rasgo común.'],
 ['Pared y membrana son diferentes','Rigidez y selección de solutos corresponden a estructuras diferentes.','Corregir modelo que fusiona dos funciones.'],
 ['No toda célula vegetal posee cloroplastos','Ausencia de pigmento observado no demuestra ausencia de cloroplastos; la generalización es correcta pero el dato no basta para esa inferencia.','Precisar evidencia funcional o ausencia confirmada.','BCDE']]],
 ['causa-directa','CE-03','Traducir, distribuir, aportar ATP oxidativo y regular solutos son funciones distinguibles; no inferir efectos secundarios universales.',[
 ['Disminuye síntesis de nuevas proteínas','Inactivar maquinaria que une aminoácidos compromete cadenas nuevas pese a energía disponible.','Predecir efecto bajo condición conservada.'],
 ['Se altera destino de proteínas existentes','Interrumpir clasificación después de fabricar cadenas afecta distribución.','Separar síntesis previa de destino.'],
 ['Disminuye aporte oxidativo de ATP','Bloqueo mitocondrial con glucólisis inicial conservada reduce aporte oxidativo.','Predecir componente de un total.'],
 ['Se altera intercambio de un soluto','Canal que deja de conducir afecta flujo de esa sustancia; organelos funcionan.','Inferir efecto específico sin generalizar.'],
 ['Disminuye síntesis de nuevas proteínas','Interferir lectura de ARNm con destino antiguo conservado compromete traducción nueva.','Distinguir efecto inmediato de distribución.']]]
 ],
 avanzado:[
 ['distinguir-hipotesis','CE-01','Seguimiento prueba linaje; actividad propia apoya función; carencia de organización y dependencia apoyan interpretación acelular; observación incompleta no discrimina.',[
 ['Continuidad de células preexistentes','Recuentos iguales al inicio no muestran linaje; seguimiento de todas las hijas lo establece.','Distinguir evidencia causal de recuento comparativo.'],
 ['Unidad funcional','Actividad de células aisladas y controles sin células apoya función a esa escala, no independencia del organismo.','Interpretar control y limitar conclusión.'],
 ['Dependencia acelular','Aumento solo con células y ausencia de citoplasma/ribosomas propios apoyan interpretación acelular.','Integrar dos líneas de evidencia.'],
 ['Conclusión no demostrada','Aumento sin seguimiento ni control de contaminación no excluye proliferación previa o contaminación.','Evaluar explicaciones alternativas.'],
 ['Conclusión no demostrada','Genoma y aislamiento sin organización ni multiplicación no demuestran que todas sean virus.','Limitar conclusión universal ante datos incompletos.']]],
 ['control-virus','CE-01','Traducción hospedera es necesaria para proteínas virales; confusores impiden causalidad específica; detección inicial no es producción; división celular genera unidades hijas.',[
 ['Dependencia de traducción hospedera','Bloqueo selectivo y disminución de cápsides apoyan dependencia; integridad solo inicial no excluye deterioro posterior durante medición.','Precisar viabilidad durante la observación para distinguir efecto causal.','BCDE'],
 ['Control insuficiente','Temperatura e infección varían simultáneamente; no se aísla su efecto.','Detectar confusión experimental.'],
 ['Persistencia de partículas iniciales','Genomas iniciales sin incremento de cápsides no prueban producción.','Distinguir persistencia; contrastar exigencia con intermedio.','F'],
 ['División de unidades celulares','Unidades crecen y originan hijas con membrana propia, evidencia de división.','Contraste directo ya exigido en niveles inferiores.','F'],
 ['Control insuficiente','Destrucción de hospedadoras explica reducción de partículas sin inhibición viral específica.','Evaluar causa alternativa necesaria.']]],
 ['diagnostico-por-restricciones','CE-02','Núcleo demostrado identifica eucariota; organización procariota requiere evidencia estructural; rasgos comunes no deciden; control fallido o preparación destructiva no prueba ausencia.',[
 ['Eucariota identificada','Marcador validado y cromosomas delimitados en X confirman envoltura.','Interpretar resultado con control.'],
 ['Procariota identificada','Localización cromosómica sin envoltura confirmada y maquinaria ribosomal sustentan organización procariota.','Integrar comprobaciones estructurales.'],
 ['Rasgos compartidos sin decisión','Traducción y ADN compartidos no localizan genoma.','Caso de insuficiencia semejante al intermedio; calibrar progresión.','F'],
 ['Observación incompleta o contradictoria','El control eucariota tampoco marca; la prueba no demuestra ausencia de núcleo.','Identificar fallo de control positivo.'],
 ['Observación incompleta o contradictoria','Romper membranas puede eliminar envoltura; extracto no conserva organización inicial.','Considerar sesgo de preparación.']]],
 ['interpretar-representacion','CE-02','Ubicación del ADN respecto de envoltura distingue tipos; traducción y selectividad son compartidas; fracciones incompletas no representan célula original.',[
 ['El dato nuclear separa los modelos','La columna que ubica ADN respecto a envoltura distingue; ribosomas aparecen en ambos.','Seleccionar evidencia diagnóstica en matriz.'],
 ['El dato de traducción es compartido','Ambos incorporan aminoácidos aun con diferente organización nuclear.','Interpretar actividad compartida y rasgo distintivo.'],
 ['El dato de superficie es compartido','Restricción de un soluto en ambas muestra selectividad común pese a ubicación distinta del ADN.','Relacionar dos variables de tabla.'],
 ['Se requiere recuperar el contexto celular','Fraccionamiento citoplasmático puede excluir núcleo; no permite atribuir tipo inicial.','Evaluar límite de representación.'],
 ['El dato nuclear separa los modelos','Dimensiones discordantes no invalidan la evidencia de envoltura.','Contraste tamaño/organización ya presente en intermedio; revisar F.','F']]],
 ['localizar-fallo-secrecion','CE-03','Primera etapa anómala entre síntesis, entrada, clasificación y entrega se identifica mediante carga nueva y pasos preservados.',[
 ['Traducción ribosomal','No aparece marca en cadenas nuevas mientras carga antigua se transporta: falla síntesis, no ruta posterior.','Disociar cadena nueva y carga preexistente.'],
 ['Entrada al retículo rugoso','La interpretación supone que las cadenas fuera del compartimento son carga secretora; el estímulo no la nombra inequívocamente.','Precisar naturaleza secretora de cadenas rastreadas.','BCD'],
 ['Clasificación en Golgi','Carga entra y llega a sacos posteriores, pero termina en vesículas de destino incorrecto.','Localizar defecto tras dos etapas preservadas.'],
 ['Transporte vesicular posterior','Síntesis y clasificación correctas, acumulación antes de superficie: falla traslado.','Repite localización intermedia casi directamente; revisar F y G.','F'],
 ['Entrada al retículo rugoso','Número de cadenas nuevas conservado, señal secretora fuera del retículo y caída de exportación apoyan defecto de ingreso.','Integrar tres resultados y descartar síntesis global.']]],
 ['disociar-energia','CE-03','Aporte mitocondrial no equivale a todo ATP; fijación y respiración pueden separarse o coexistir; agregado no localiza defecto.',[
 ['Alteración del aporte mitocondrial','Glucólisis y sustratos conservados, menor ATP de organelos respiratorios: cae aporte oxidativo.','Limitar inferencia a fuente específica.'],
 ['Alteración fotosintética','Respiración y oxígeno conservados, pérdida de fijación tras lesión de organelos pigmentados: maquinaria fotosintética.','Localizar vía por intervención y controles.'],
 ['Funciones coexistentes','Fijación con luz y consumo de oxígeno sin luz sustentan coexistencia.','Misma decisión que intermedio; revisar exigencia avanzada.','F'],
 ['Inferencia energética insuficiente','Reducciones iguales en ATP total no permiten identificar organelo sin medición de vías.','Comparar intervenciones con resultado agregado.'],
 ['Alteración del aporte mitocondrial','Tejido no fotosintético con respiración pierde aporte al alterar organelo respiratorio.','Inferencia directa desde función conocida; revisar F.','F']]],
 ['separar-funciones-limite','CE-03','Membrana controla flujo; pared resistencia; agua turgencia; envoltura delimita material nuclear; disociación identifica funciones.',[
 ['Membrana selectiva','X cambia flujo sin rigidez; Y cambia rigidez sin flujo: X afecta selectividad.','Interpretar doble disociación.'],
 ['Pared resistente','Eliminar celulosa reduce resistencia con selectividad y presión osmótica conservadas.','Separar tres variables.'],
 ['Presión de turgencia','Reponer agua restaura firmeza con celulosa y proteínas de superficie constantes.','Inferir mecanismo reversible bajo controles.'],
 ['Delimitación nuclear','Cromatina y citosol dejan de separarse mientras límite externo y flujo permanecen.','Localizar compartimento afectado.'],
 ['Membrana selectiva','Con pared intacta y forma similar, transportador funcional explica acumulación diferencial.','Muy próximo a caso intermedio del canal; revisar F.','F']]],
 ['inferencia-modelos','CE-04','Origen vegetal no exige fotosíntesis; respiración compartida; rasgos comunes no deciden; control fallido no excluye origen.',[
 ['Vegetal compatible sin fotosíntesis obligatoria','Mismo organismo, pared y núcleo en A, cloroplastos en B y ausencia de fijación en A: tejidos vegetales con funciones distintas.','Integrar parentesco, estructura y función.'],
 ['Ambos modelos pueden respirar','Hoja y epitelio consumen oxígeno ligado a ATP; hoja fija además carbono.','Comparar funciones compartidas y exclusivas; calibrar nivel.','F'],
 ['Núcleo y mitocondrias no bastan','Ocultar columnas diferenciadoras deja rasgos comunes insuficientes.','Interpretar pérdida deliberada de información.'],
 ['La muestra requiere verificar rasgos diagnósticos','Marcador falla incluso en hoja control, por lo que ausencia de señal no excluye origen vegetal.','Detectar control positivo fallido.'],
 ['Vegetal compatible sin fotosíntesis obligatoria','Raíz con pared y núcleo, respiración y ausencia de fijación no contradice origen vegetal.','Integra estructura y metabolismo, evita inferencia por respiración.']]],
 ['controlar-generalizacion','CE-04','Diferenciar pared/membrana, fotosíntesis/origen, respiración/origen y núcleo/tipo de tejido; contraejemplos refutan exclusividad.',[
 ['Separar pared y membrana','Ensayo cambia flujo sin rigidez y refuta atribución de toda selectividad a pared.','Usar segundo ensayo contra hipótesis inicial.'],
 ['Separar fotosíntesis y origen vegetal','Raíz conocida sin señal pero con pared demuestra que criterio de señal no identifica todos los tejidos vegetales.','Contrastar origen conocido con indicador funcional.'],
 ['Separar respiración y origen animal','Respiración mitocondrial en hoja refuta asignación exclusivamente animal.','Contraejemplo directo similar al intermedio; revisar F.','F'],
 ['Separar eucariota y tipo de tejido','Raíz con envoltura cromosómica y pared refuta que todo núcleo implique animal.','Contraejemplo directo similar al intermedio; revisar F.','F'],
 ['Separar fotosíntesis y origen vegetal','La relación correcta distingue función y pertenencia; el referente de «segunda» no está definido por un orden explícito.','Identificar dos células por rótulos y corregir referente.','D']]],
 ['predecir-disociaciones','CE-03','Síntesis y distribución separables; ATP total incluye otras vías; resistencia y flujo independientes; turgencia depende de agua aun con pared intacta.',[
 ['Síntesis y distribución pueden separarse','Un tratamiento conserva síntesis y pierde exportación; otro pierde síntesis y conserva traslado antiguo.','Interpretar doble disociación de etapas.'],
 ['ATP total y aporte mitocondrial no son idénticos','ATP medible con glucólisis conservada pese a menor producción mitocondrial implica aportes distintos.','Relacionar total y componente bajo control.'],
 ['Resistencia e intercambio pueden separarse','Dos intervenciones alteran por separado soporte y flujo, demostrando funciones distintas.','Integrar doble disociación mecánica y selectiva.'],
 ['Turgencia no equivale a pared intacta','Pérdida y recuperación de agua y firmeza con pared intacta evidencia dependencia hídrica.','Interpretar reversibilidad con estructura conservada.'],
 ['Síntesis y distribución pueden separarse','Igual fabricación pero carga mal dirigida tras procesamiento muestra diferencia posterior.','Distinguir resultados con síntesis controlada.']]]
 ]
};
const all=[...cellStudyCandidates,...cellExamCandidates];
const bank=cellStudyCandidates.filter(q=>q.level!=='basico');
const byId=new Map(all.map(q=>[q.id,q]));
const expected=Object.entries(reviews).flatMap(([level,families])=>families.flatMap(([family,objective,contrast,cases],g)=>cases.map(([answer,reason,depth,hold=''],k)=>({
 id:'adm-estudio-celula-'+level+'-'+String(g*5+k+1).padStart(3,'0'),level,family:'cell-study-'+family,objective,contrast,answer,reason,depth,hold
}))));
export function reviewUpper(candidates,cohort=all){
 const witness=new Map(verifyCellProposedWitness(cohort).map(w=>[w.id,w]));
 const table=new Map(expected.map(e=>[e.id,e]));
 assert.equal(table.size,100);assert.equal(candidates.length,100);assert.equal(new Set(candidates.map(q=>q.id)).size,100);
 return candidates.map(q=>{
  const row=table.get(q.id),w=witness.get(q.id);
  assert.ok(row&&w,'unmapped independent review');assert.equal(q.level,row.level);assert.equal(q.familyId,row.family);assert.equal(q.objective,row.objective);assert.equal(q.bankRole,'estudio');
  assert.equal(digest(q),digest(byId.get(q.id)),'candidate identity differs');
  assert.equal(q.options.filter(o=>o===row.answer).length,1,'independent answer is not unique');
  assert.equal(q.options[q.correct],row.answer,'independent answer mismatch');
  assert.equal(w.expected_answer,row.answer,'witness disagreement');
  assert.equal(q.optionExplanations[q.correct],q.explanation);
  assert.ok(q.options.every((_,i)=>typeof q.optionExplanations[i]==='string'&&q.optionExplanations[i].length>20));
  const evidence=[{source_ref:source,source_sha256:sha(readFileSync(new URL('./adm-cell-study-upper-dossiers.test.js',import.meta.url))),content_hash:digest(q),check_hash:fingerprint(q),source_anchor:'UNAH PRE-U 2026 p. impresa 7 / física 8; Célula',criteria_revision:'7.11',authority:'ASSISTED_CANDIDATE_REVIEW_NO_PASS'}];
  const partial=reason=>({status:'PARTIAL',score:null,reason,evidence});
  const criterion=(k,reason,extra={})=>row.hold.includes(k)?partial(reason):{status:'ASSESSED_SUFFICIENT',score:3,reason,evidence,...extra};
  const criteria={
   A:criterion('A',row.objective+': '+row.reason),
   B:criterion('B',row.reason,{oracle_status:'VERIFIED'}),
   C:criterion('C',row.contrast+' Caso: '+row.reason),
   D:criterion('D',row.hold.includes('D')?row.reason:'Estímulo textual autosuficiente: '+row.reason),
   E:criterion('E',row.contrast+' Aplicación: '+row.reason),
   F:criterion('F',row.depth+' Calibración cualitativa, no psicométrica.'),
   G:partial('Pendiente revisión semántica individual del contraste vigente entre bancos; señales no equivalen a duplicado confirmado.'),
   H:partial('Pendiente sesión de Estudio ejecutada con selector real y evidencia por ID.')
  };
  const d={id:q.id,scope:{area:q.area,topic:q.topic,subtopic:q.subtopic,level:q.level},bank_role:q.bankRole,content_hash:digest(q),criteria};
  return {...d,...decideNativeDossier(d)};
 });
}
test('100 upper Cell Study dossiers: independent answer and explicit unresolved criteria',()=>{
 const rows=reviewUpper(bank);
 assert.equal(rows.filter(r=>r.scope.level==='intermedio').length,50);
 assert.equal(rows.filter(r=>r.scope.level==='avanzado').length,50);
 assert.equal(rows.filter(r=>r.criteria.B.oracle_status==='VERIFIED').length,97);
 assert.ok(rows.every(r=>r.semantic_status==='REVIEW'&&r.new_pass===0&&r.pending.includes('G')&&r.pending.includes('H')));
 assert.ok(rows.some(r=>r.pending.includes('F')));
 for(const r of rows)console.log('ADM_CELL_STUDY_UPPER_DOSSIER '+JSON.stringify(r));
 const counts=Object.fromEntries(['intermedio','avanzado'].map(level=>{const cohort=rows.filter(r=>r.scope.level===level);return [level,{reviewed:cohort.length,verified_B:cohort.filter(r=>r.criteria.B.oracle_status==='VERIFIED').length,complete_A_F:cohort.filter(r=>r.pending.join('')==='GH').length,pending_F:cohort.filter(r=>r.pending.includes('F')).length,other_repair:cohort.filter(r=>r.pending.some(k=>'BCDE'.includes(k))).length}]}));
 console.log('ADM_CELL_STUDY_UPPER_SUMMARY '+JSON.stringify({counts,pending_G:100,pending_H:100,new_pass:0}));
});
test('upper review rejects stimulus, option, key, feedback, or ID mutation',()=>{
 const mutate=patch=>bank.map((q,i)=>i===0?{...q,...patch(q)}:q);
 for(const patch of [q=>({prompt:q.prompt+' alterado'}),q=>({options:q.options.map((o,j)=>j===0?'Otra opción':o)}),q=>({correct:(q.correct+1)%4}),q=>({optionExplanations:{...q.optionExplanations,[q.correct]:'Incorrecto'}})])assert.throws(()=>reviewUpper(mutate(patch)),/candidate identity differs/);
 assert.throws(()=>reviewUpper([bank[0],...bank.slice(0,99)]));
});
