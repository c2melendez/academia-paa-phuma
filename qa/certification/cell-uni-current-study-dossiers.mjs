// Independent, identity-bound assisted review for the six new Study successors.
 // Reopen A-F, never inherit predecessor scores. G and H remain separately gated.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {digest,fingerprint} from './incremental-index.mjs';
import {projectCellUniCoverageRepairs} from './cell-uni-coverage-repairs.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';
const source='qa/certification/cell-uni-current-study-dossiers.mjs';
const sourceHash=createHash('sha256').update(readFileSync(new URL('../../'+source,import.meta.url))).digest('hex');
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
 ['intermedio-002','CE-01','intermedio','La función del tejido depende de la actividad coordinada de sus células; conservar su organización no garantiza conservar su función',
  'Número y organización permanecen constantes; fuerza y contracción disminuyen y se recuperan conjuntamente. Se respalda la dependencia de la función tisular respecto de actividad celular; no se mide directamente el mecanismo de coordinación.',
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
export function reviewCurrentCellStudy({projection=projectCellUniCoverageRepairs()}={}){
 const canonical=projectCellUniCoverageRepairs(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(projection.rows.length,168);assert.equal(by.size,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale current study dossier '+q.id);
 const changes=[...canonical.changes,...canonical.coverage_changes],expected=new Map(changes.map(q=>[q.id,q.content_hash]));
 assert.equal(expected.size,6);
 const records=cases.map(([suffix,objective,level,answer,reason,wrong,why,depth,curriculum])=>{
  const id='adm-estudio-celula-'+suffix,q=by.get(id);assert.ok(q);
  assert.equal(digest(q),expected.get(id));assert.equal(q.objective,objective);assert.equal(q.level,level);assert.equal(q.bankRole,'estudio');
  assert.equal(q.anchorPrintedPage,7);assert.equal(q.options[q.correct],answer);assert.equal(q.options.filter(o=>o===answer).length,1);
  assert.deepEqual(q.options.filter((_,i)=>i!==q.correct).sort(),[...wrong].sort());
  assert.equal(new Set(q.options).size,4);assert.equal(Object.keys(q.optionExplanations).length,4);
  const distractors=wrong.map((option,i)=>{const index=q.options.indexOf(option);assert.ok(index>=0&&index!==q.correct&&q.optionExplanations[index].trim());return {index,reason:why[i]};});
  const ev={source_ref:source,source_sha256:sourceHash,content_hash:digest(q),check_hash:fingerprint(q),authority:'ASSISTED_CURRENT_STUDY_REVIEW_NO_PASS'};
  const assessed=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[ev],...extra});
  const partial=(reason)=>({status:'PARTIAL',score:null,reason,evidence:[ev]});
  const criteria={A:assessed('CE '+objective+'; Guía PRE-U UNAH 2026, p. física 8 / impresa 7: '+curriculum),
   B:assessed(reason,{oracle_status:'VERIFIED',oracle_kind:'INDEPENDENT_ASSISTED_DISCIPLINARY_REASONING',distractors}),
   C:assessed(why.join(' ')),
   D:assessed('Se contrastaron las cuatro opciones exactas con los datos del estímulo; la opción sustentada es única.'),
   E:assessed('Cada distractor dispone de razón propia y explicación común; la ejecución visible se comprueba en H.'),
   F:assessed(depth+' Calibración cualitativa, no empírica.'),
   G:partial('El cotejo bilateral no sustituye adjudicación material integral y admisión.'),
   H:partial('Requiere recibo de ejecución actual de las cuatro opciones con esta misma huella.')};
  // The muscle case claims coordination not directly measured: do not mark
  // sufficiency of stimulus or key until the precise wording is adjudicated.
  if(suffix==='intermedio-002'){
   criteria.B=partial(reason+' La coordinación no se aisló experimentalmente; revisar si debe acotarse la conclusión a actividad celular.');
   criteria.D=partial('La respuesta correcta añade coordinación, que no se mide de forma independiente; revisar alcance de la conclusión.');
  }
  const dossier={id,bank_role:q.bankRole,scope:{area:q.area,topic:q.topic,subtopic:q.subtopic,level},content_hash:digest(q),criteria,teacher_status:'PENDING',empirical_status:'NOT_RUN'};
  return {...dossier,...decideNativeDossier(dossier)};
 });
 assert.deepEqual(records.map(x=>x.id).sort(),[...expected.keys()].sort());
 return {authority:'CELL_UNI_CURRENT_STUDY_ASSISTED_DOSSIERS_NO_PASS',records,summary:{ids:6,complete_A_F:records.filter(q=>!q.pending.some(k=>'ABCDEF'.includes(k))).length,partial_A_F:records.filter(q=>q.pending.some(k=>'ABCDEF'.includes(k))).length,full_G_pending:6,current_H_pending:6,new_pass:0},publication_authorized:false};
}
