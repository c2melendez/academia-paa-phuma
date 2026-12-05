// Separate disciplinary witness for the authored stimuli, not generated from
// candidate.correct or option positions. Fixed input blobs are part of its scope.
// Assisted review; this is a proposed B witness, not a native VERIFIED receipt.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
// Bind the independent answer witness to the actual visible stimulus, not only
// a source blob and a stable ID. The authored key columns are deliberately ignored.
import {cellBasic} from '../../data/cellStudyBasicDesigns.js';
import {cellIntermediate} from '../../data/cellStudyIntermediateDesigns.js';
import {cellAdvanced} from '../../data/cellStudyAdvancedDesigns.js';
import {cellExamDesigns} from '../../data/cellExamDesigns.js';
function visibleContracts(){
 const map=new Map();
 for(const [level,groups] of Object.entries({basico:cellBasic,intermedio:cellIntermediate,avanzado:cellAdvanced})){
  groups.forEach(([family,objective,options,cases],g)=>cases.forEach(([prompt],k)=>{
   map.set('adm-estudio-celula-'+level+'-'+String(g*5+k+1).padStart(3,'0'),{role:'estudio',level,objective,prompt,options:options.map(([label])=>label)});
  }));
 }
 for(const level of ['basico','intermedio','avanzado']){
  cellExamDesigns.filter(row=>row[0]===level).forEach(([,objective,,prompt,answer,,wrong],i)=>{
   // Authored option text is used solely as a set; the expected answer comes
   // from the separate disciplinary witness below, not the authored position.
   map.set('adm-simulacro-celula-'+level+'-'+String(i+1).padStart(3,'0'),{role:'simulacro',level,objective,prompt,options:[answer,...wrong.map(([label])=>label)]});
  });
 }
 return map;
}

const pins={
 'data/cellStudyBasicDesigns.js':'b002e3217b92db6a4b8b573d2d5fcbbcbe1d7aa1',
 'data/cellStudyIntermediateDesigns.js':'83451d3f2846e7323d68da19151dbd4bf2790bad',
 'data/cellStudyAdvancedDesigns.js':'9a68e08cc837c4eba020ff27acb12ce288f4b063',
 'data/cellExamDesigns.js':'43fdc7eebce3f4bd1313f219e58af49c47f92b8d',
 'data/cellCandidates.js':'f0e3673ac76c6740b1aa32451dda9b3b5f3e52e2'
};
const study={
 basico:[
 ['teoria-alcance','Unidad estructural y funcional|Composición común|Procedencia celular|Límite acelular|Unidad estructural y funcional','Diferenciar postulados de composición, función y procedencia de células, y límite de virus.'],
 ['frontera-celular','Organización celular|Organización viral|Tejido|Organelo|Organización celular','Identificar organización completa, dependencia de hospedero, conjunto tisular y compartimento funcional.'],
 ['evidencia-nuclear','Nucleoide|Núcleo delimitado|Ribosomas|Membrana plasmática|Nucleoide','Localización cromosómica y envoltura; traducción y límite celular son estructuras distintas.'],
 ['rasgo-diagnostico','Insuficiente para distinguir|Eucariota|Procariota|No es criterio celular|Insuficiente para distinguir','ADN y ribosomas compartidos; envoltura nuclear diagnóstica; color de etiqueta no es observación.'],
 ['ruta-proteina','Ribosoma|Retículo rugoso|Golgi|Vesícula|Vesícula','Traducción, entrada inicial, clasificación y transporte corresponden a etapas distintas.'],
 ['limites-soporte','Membrana plasmática|Pared celular vegetal|Vacuola central|Citoplasma|Membrana plasmática','Selectividad de bicapa, soporte de celulosa, almacenamiento acuoso y región extranuclear.'],
 ['energia-informacion','Cloroplasto|Mitocondria|Núcleo|Ribosoma|Mitocondria','Funciones de fotosíntesis, respiración, alojamiento de genoma nuclear y traducción.'],
 ['comparacion-modelos','Núcleo|Pared de celulosa|Mitocondria|Cloroplasto|Núcleo','Rasgos comunes y diagnósticos de modelos animal/vegetal típicos.'],
 ['modelo-vegetal','Vegetal fotosintética|Vegetal no fotosintética|Eucariota sin tipo determinado|Animal típica|Vegetal no fotosintética','No universalizar cloroplastos; usar pared, origen tisular y organización nuclear.'],
 ['lectura-esquema','Límite celular|Compartimento nuclear|Medio citoplasmático|Compartimento acuoso central|Límite celular','Interpretar fronteras de la célula, núcleo, citoplasma y vacuola.']
 ],
 intermedio:[
 ['evaluar-postulado','No permite probar el postulado|Respalda unidad funcional|Respalda procedencia celular|Respalda composición celular|No permite probar el postulado','Distinguir observación temporal de recuentos, actividad de unidad y composición.'],
 ['virus-control','Persistencia sin multiplicación|Dependencia de maquinaria celular|División celular|Evidencia insuficiente de clasificación|Persistencia sin multiplicación','No inferir replicación de persistencia, ni clasificación de genoma aislado.'],
 ['comparar-evidencias','Solo A se identifica como eucariota|Solo B se identifica como eucariota|Ambas se identifican como eucariotas|Ninguna queda identificada como eucariota|Solo A se identifica como eucariota','Clasificar solo cuando hay evidencia de envoltura nuclear.'],
 ['seleccionar-prueba','Localizar ADN y envoltura nuclear|Buscar ribosomas|Examinar intercambio de solutos|Medir tamaño|Localizar ADN y envoltura nuclear','Elegir medición adecuada: organización del ADN, traducción, intercambio; tamaño insuficiente.'],
 ['secuencia-secretora','Ensamblaje del polipéptido|Entrada al compartimento inicial|Clasificación posterior|Entrega vesicular|Ensamblaje del polipéptido','Localizar etapa mediante seguimiento de cadenas/carga.'],
 ['frontera-agua','Transporte selectivo|Soporte de pared|Turgencia vacuolar|Organización nuclear|Transporte selectivo','Efectos directos separables de membrana, pared, volumen acuoso y envoltura.'],
 ['energia-diferencial','Respiración aerobia mitocondrial|Fotosíntesis|Ambos procesos pueden coexistir|No permite localizar el proceso|Respiración aerobia mitocondrial','Distinguir fijación de carbono, respiración y limitaciones de ATP total.'],
 ['modelos-matriz','A es compatible con vegetal; B con animal|B es compatible con vegetal; A con animal|Ambos compatibles con vegetal|Datos insuficientes para distinguir|A es compatible con vegetal; B con animal','Usar rasgos diagnósticos y procedencia; núcleo y mitocondria compartidos.'],
 ['excepciones-modelo','No toda célula vegetal posee cloroplastos|Animales y vegetales poseen mitocondrias|Núcleo no distingue animal de vegetal|Pared y membrana son diferentes|No toda célula vegetal posee cloroplastos','Corregir generalizaciones por excepción de tejido y funciones diferenciadas.'],
 ['causa-directa','Disminuye síntesis de nuevas proteínas|Se altera destino de proteínas existentes|Disminuye aporte oxidativo de ATP|Se altera intercambio de un soluto|Disminuye síntesis de nuevas proteínas','Predecir efecto directo según función alterada, no efectos secundarios universales.']
 ],
 avanzado:[
 ['distinguir-hipotesis','Continuidad de células preexistentes|Unidad funcional|Dependencia acelular|Conclusión no demostrada|Conclusión no demostrada','Razonar a partir de linaje, actividad propia, organización y controles ausentes.'],
 ['control-virus','Dependencia de traducción hospedera|Control insuficiente|Persistencia de partículas iniciales|División de unidades celulares|Control insuficiente','Separar dependencia de traducción, confusores, persistencia y división celular.'],
 ['diagnostico-por-restricciones','Eucariota identificada|Procariota identificada|Rasgos compartidos sin decisión|Observación incompleta o contradictoria|Observación incompleta o contradictoria','No confundir señal negativa o fraccionamiento con ausencia de envoltura original.'],
 ['interpretar-representacion','El dato nuclear separa los modelos|El dato de traducción es compartido|El dato de superficie es compartido|Se requiere recuperar el contexto celular|El dato nuclear separa los modelos','Interpretar matriz y representación sin atribuir rasgos compartidos a un solo tipo.'],
 ['localizar-fallo-secrecion','Traducción ribosomal|Entrada al retículo rugoso|Clasificación en Golgi|Transporte vesicular posterior|Entrada al retículo rugoso','La primera etapa anómala entre síntesis, ingreso, clasificación y entrega localiza el defecto.'],
 ['disociar-energia','Alteración del aporte mitocondrial|Alteración fotosintética|Funciones coexistentes|Inferencia energética insuficiente|Alteración del aporte mitocondrial','Conservación de vías y condiciones permite identificar aporte específico sin extrapolar a todo ATP.'],
 ['separar-funciones-limite','Membrana selectiva|Pared resistente|Presión de turgencia|Delimitación nuclear|Membrana selectiva','Controles mecánicos, de flujo, agua y compartimento cromosómico separan funciones.'],
 ['inferencia-modelos','Vegetal compatible sin fotosíntesis obligatoria|Ambos modelos pueden respirar|Núcleo y mitocondrias no bastan|La muestra requiere verificar rasgos diagnósticos|Vegetal compatible sin fotosíntesis obligatoria','Tejidos vegetales no fotosintéticos, respiración común, información faltante y control fallido.'],
 ['controlar-generalizacion','Separar pared y membrana|Separar fotosíntesis y origen vegetal|Separar respiración y origen animal|Separar eucariota y tipo de tejido|Separar fotosíntesis y origen vegetal','Rechazar inferencia de origen o función exclusiva a partir de rasgos compartidos.'],
 ['predecir-disociaciones','Síntesis y distribución pueden separarse|ATP total y aporte mitocondrial no son idénticos|Resistencia e intercambio pueden separarse|Turgencia no equivale a pared intacta|Síntesis y distribución pueden separarse','Reconocer doble disociación de funciones y límites de inferencia.']
 ]
};
const exam={
 basico:[
 ['escala-organizacion','Una unidad delimitada con citoplasma y maquinaria metabólica','Una célula completa no es tejido ni componente aislado.'],
 ['hospedero-contraste','El virus carece de organización celular y usa maquinaria hospedera','Virus acelular frente a bacteria con organización propia.'],
 ['rasgo-no-universal','Compartimento nuclear rodeado por envoltura','Procariotas tienen ADN sin núcleo delimitado.'],
 ['asociar-proceso','Ribosoma → retículo rugoso → Golgi → vesícula','Orden de la vía secretora desde fabricación a entrega.'],
 ['intercambio-frontera','X: resistencia mecánica; Y: intercambio selectivo','Celulosa exterior y bicapa interior tienen funciones diferentes.'],
 ['compartido-diagnostico','Membrana plasmática y mitocondrias','Ambos modelos eucariotas típicos comparten estos componentes.']
 ],
 intermedio:[
 ['evidencia-linaje','Las células nuevas derivan de células preexistentes','Seguimiento de descendientes marcados sustenta continuidad celular.'],
 ['seleccionar-indicio','M y P son procariotas; N es eucariota','Agrupar por nucleoide frente a envoltura, no por tamaño.'],
 ['comparar-flujo-carga','Cantidad de cadenas recién fabricadas y localización de la carga en Golgi','Comparar síntesis nueva con retención posterior.'],
 ['contrastar-soporte','Medir resistencia a una fuerza controlada y paso selectivo de un soluto','Dos mediciones discriminan soporte y selectividad.'],
 ['tejido-no-verde','Procedencia de tejido de raíz y una cubierta celular de celulosa','Rasgos vegetales aun sin pigmentos fotosintéticos.'],
 ['tabla-rasgos','Ambas tienen mitocondrias, pero solo 2 tiene pared de celulosa','Raíz y músculo comparten respiración; pared diferencia.']
 ],
 avanzado:[
 ['causalidad-control','Comprobar integridad y viabilidad comparables antes y durante la medición posterior al tratamiento','La igualdad basal no excluye muerte inducida por el tratamiento: comprobar viabilidad durante la medición para distinguir ese confusor del bloqueo de traducción.'],
 ['control-marcador','La organización sigue sin resolverse hasta localizar el genoma y determinar si existe una envoltura nuclear','Una señal negativa no demuestra ausencia de envoltura; comprobar localización y presencia o ausencia de envoltura distingue ambos tipos celulares.'],
 ['doble-intervencion','La carga marcada previamente seguiría sin llegar a la superficie aunque se aporte maquinaria de traducción funcional','La carga existe; entrega posterior falla independientemente de traducción.'],
 ['balance-energia','El ATP medido pasa de 80 a 45 unidades; la reducción se localiza en el aporte mitocondrial','60+20=80; 25+20=45; reducción de 35 del aporte mitocondrial.'],
 ['disociacion-turgencia','A puede recuperar turgencia; B puede recuperar flujo selectivo sin que sea necesario reparar celulosa','Rehidratar y restaurar transportador actúan sobre funciones separadas con pared intacta.'],
 ['modelo-predictivo','La fijación fotosintética de la hoja disminuirá y ambas pueden seguir respirando','Luz requerida para fotosíntesis, no directamente para respiración mitocondrial.']
 ]
};
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export function verifyCellProposedWitness(candidates,read=p=>readFileSync(new URL('../../'+p,import.meta.url))){
 for(const [p,h] of Object.entries(pins))assert.equal(blob(read(p)),h,'stale authored stimulus source '+p);
 const expected=new Map(), visible=visibleContracts();
 assert.equal(visible.size,168);
 for(const [level,groups] of Object.entries(study))groups.forEach(([family,labels,reason],g)=>labels.split('|').forEach((answer,k)=>{
  const id='adm-estudio-celula-'+level+'-'+String(g*5+k+1).padStart(3,'0');
  expected.set(id,{family:'cell-study-'+family,answer,reason});
 }));
 for(const [level,groups] of Object.entries(exam))groups.forEach(([family,answer,reason],i)=>expected.set('adm-simulacro-celula-'+level+'-'+String(i+1).padStart(3,'0'),{family:'cell-exam-'+family,answer,reason}));
 assert.equal(expected.size,168);assert.equal(candidates.length,168);assert.equal(new Set(candidates.map(q=>q.id)).size,168);
 return candidates.map(q=>{
  const w=expected.get(q.id);assert.ok(w&&q.familyId===w.family,'unmapped witness '+q.id);
  const v=visible.get(q.id);
  assert.ok(v,'unmapped visible contract '+q.id);
  assert.equal(q.prompt,v.prompt,'visible stimulus differs '+q.id);
  assert.equal(q.bankRole,v.role,'bank role differs '+q.id);
  assert.equal(q.level,v.level,'level differs '+q.id);
  assert.equal(q.objective,v.objective,'objective differs '+q.id);
  assert.equal(q.area,'naturales','area differs '+q.id);
  assert.equal(q.topic,'Biología','topic differs '+q.id);
  assert.equal(q.subtopic,'Célula','subtopic differs '+q.id);
  assert.ok(Array.isArray(q.options)&&q.options.length===4,'invalid visible options '+q.id);
  assert.deepEqual([...q.options].sort(),[...v.options].sort(),'visible options differ '+q.id);
  const matches=q.options.flatMap((o,i)=>o===w.answer?[i]:[]);
  assert.equal(matches.length,1,'witness not unique '+q.id);
  assert.equal(q.correct,matches[0],'proposed key differs from separate witness '+q.id);
  return {id:q.id,expected_answer:w.answer,reason:w.reason,status:'PROPOSED_WITNESS_AGREES',semantic_status:'REVIEW'};
 });
}
