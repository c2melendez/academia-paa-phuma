import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {digest} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';

// Positive scope is enumerated, never inferred from absence of signals.
// Each line binds a family to the reviewed Study members and one reserved
// comparison. Read together with that member's identity-bound R243 note.
const groups=[
 ['basico','teoria-alcance',[1,2,3,4,5],'basico-002','El examen pide detectar una confusión de niveles. Aquí se interpreta una observación concreta y se escoge el postulado o límite que la explica. En Juegos se combinan registros independientes.'],
 ['basico','frontera-celular',[6,7,8,9],'basico-001','El examen va de nivel a ejemplo. Estos casos recuperan la categoría desde metabolismo, dependencia, cooperación o aislamiento de una parte. Cambia la dirección de la identificación.'],
 ['basico','evidencia-nuclear',[11,12,13,14,15],'intermedio-002','El examen integra tres registros para clasificar. La práctica fija el vocabulario espacial necesario antes de comparar muestras. En Juegos se combinan rasgos con otras atribuciones.'],
 ['basico','rasgo-diagnostico',[16,17,18,19,20],'intermedio-002','Cada ficha aísla el valor diagnóstico de una pista. Frente a un perfil bacteriano completo, poseer ADN o ribosomas por separado deja abierta la clasificación.'],
 ['basico','ruta-proteina',[21,22,24,25],'basico-004','Identificar una etapa o la cubierta de un vehículo desde su función prepara la comparación de destinos proteicos. La clasificación de fallos combinados en Juegos requiere encadenarlas.'],
 ['basico','limites-soporte',[26,27,28,29,30],'basico-005','Se parte de la propiedad o posición para recuperar la estructura. El examen presenta las cubiertas rotuladas y solicita distinguir sus funciones. No se entrega la pareja de correspondencias resuelta.'],
 ['basico','energia-informacion',[33,34,35],'basico-003','Se separan información, producto y portador energético. Reconocer su naturaleza distingue proteína, ADN y ATP del complejo que fabrica proteínas.'],
 ['basico','comparacion-modelos',[36,37,38,39,40],'basico-006','Se analiza un rasgo o recurso por vez en vez de reconstruir un perfil conjunto. Las preguntas sobre fuente luminosa y significado de núcleo cambian incluso la categoría solicitada.'],
 ['basico','modelo-vegetal',[41,42,43,44,45],'intermedio-006','Los casos aíslan compatibilidad, insuficiencia o función conservada. El examen requiere cotejar tres fichas simultáneas. La raíz permite revisar la generalización inducida por el modelo de hoja.'],
 ['basico','lectura-esquema',[46,47,48,49,50],'basico-005','Se reconstruye una relación espacial o dirección de paso desde una leyenda. El examen asigna dos funciones a cubiertas con composición ya identificada.'],
 ['intermedio','evaluar-postulado',[3,5],'intermedio-001','El seguimiento de divisiones aporta continuidad temporal o balance de población. El examen carece de seguimiento y pide limitar la inferencia a partir de cortes.'],
 ['intermedio','virus-control',[6,7,8,9,10],'avanzado-001','Se discriminan estabilidad, dependencia, linaje y desplazamiento de partículas. El contraste del examen cambia disponibilidad de maquinaria. En el caso del marcador, la llegada a otra cámara no demuestra replicación.'],
 ['intermedio','comparar-evidencias',[11,12,13,14,15],'intermedio-002','Dos registros permiten practicar cuatro combinaciones de suficiencia y un cambio con núcleo conservado. El examen incorpora un tercer registro. Los datos ausentes alteran qué clasificaciones se sostienen.'],
 ['intermedio','seleccionar-prueba',[16,17,18,19,20],'avanzado-002','Elegir qué medir o qué variable descartar antecede a interpretar un control de tinción. Se comparan dudas diferentes sobre traducción, compartimentos y utilidad del tamaño.'],
 ['intermedio','secuencia-secretora',[21,24,25],'intermedio-003','La cronología, la entrega de carga clasificada y la conservación de proteínas antiguas permiten localizar una etapa. El examen solicita diseñar la distinción entre dos causas.'],
 ['intermedio','frontera-agua',[26,27,29,30],'intermedio-004','Se infiere la función afectada o dirección de flujo de un gradiente dado. El examen pregunta cómo distinguir hipótesis. Un marcador cromosómico cambia el límite estudiado.'],
 ['intermedio','energia-diferencial',[33,35],'avanzado-004','Se razona sobre coexistencia con cambios de iluminación o sobre independencia de ATP y salida de producto. El examen presenta contribuciones cuantificadas y fijación conservada.'],
 ['intermedio','modelos-matriz',[36,37,38,39,40],'intermedio-006','Pasar de tres fichas completas a dos modelos incompletos obliga a atender al rasgo ausente o eliminado. El tratamiento de la pared separa procedencia de apariencia final.'],
 ['intermedio','excepciones-modelo',[41,43,44,45],'intermedio-005','Un contraejemplo de raíz o tubérculo refuta una proposición universal. Los demás casos revisan el alcance del núcleo y de la doble cubierta, frente a combinar fichas completas.'],
 ['intermedio','causa-directa',[46,47,50],'intermedio-003','Se conoce qué etapa se altera y se predice la consecuencia, o se razona sobre orden frente a composición. El examen va desde una disminución de secreción a una prueba discriminante.'],
 ['avanzado','distinguir-hipotesis',[1,2,3,4,5],'intermedio-001','Se evalúan explicaciones rivales considerando contaminación, seguimiento, función aislada o maquinaria ausente. Un genoma aislado y la combinación de dependencia con ausencia de ribosomas tienen distinto alcance probatorio.'],
 ['avanzado','control-virus',[6,7,8,9,10],'avanzado-001','Los contrastes separan síntesis parcial, confundidores, persistencia de cápsides, división e ingreso. La comparación de cultivos con maquinaria disponible no determina por sí sola ninguno de esos desenlaces.'],
 ['avanzado','diagnostico-por-restricciones',[11,13,14,15],'avanzado-002','Se diferencia control válido, control fallido, propiedad compartida y artefacto de extracción. Un fallo también en el control invalida una lectura negativa que en el examen dispone de control positivo.'],
 ['avanzado','interpretar-representacion',[16,17,18,19,20],'intermedio-002','La tarea identifica la columna o compartimento informativo. En Juegos se clasifica la atribución bacteriana. Compartir traducción o selectividad impide convertir esas columnas en criterio nuclear.'],
 ['avanzado','localizar-fallo-secrecion',[21,23,24,25],'avanzado-003','Se separan producto nuevo y antiguo, modificación y entrega, rescate del movimiento y destino con señal intercambiada. Se exige interpretar qué etapa sigue operativa en cada intervención.'],
 ['avanzado','disociar-energia',[27,28,29,30],'avanzado-004','Se cambian los datos disponibles y la conclusión admisible entre daño fotosintético, intervenciones separadas, totales iguales y fracciones aisladas. El examen sí desglosa aportes y mantiene la fijación.'],
 ['avanzado','separar-funciones-limite',[31,33,34,35],'avanzado-005','Una intervención selectiva, restitución de agua, pérdida de separación nuclear o rescate de transporte exige discriminar causalidad. El examen describe dos efectos simultáneos en células con pared intacta.'],
 ['avanzado','inferencia-modelos',[36,37,38,39,40],'avanzado-006','Se evalúa qué inferir con marcadores fallidos, rasgos ocultos o inhibición respiratoria en organismos distintos. La comparación de hoja y raíz con origen ya conocido no resuelve la validez de esas mediciones.'],
 ['avanzado','controlar-generalizacion',[41,42,43,44,45],'avanzado-006','Se juzga alcance de inferencias desde tejido, estructura o cantidad de organelos. El sesgo por muestra única y la tasa por mitocondria exigen fundamentos distintos de la simple identificación de tipos.'],
 ['avanzado','predecir-disociaciones',[46,47,48,49,50],'avanzado-005','Se predicen resultados bajo intervenciones o balances explícitos. Dos barreras con tres configuraciones y la distinción entre presión y tamaño cambian las condiciones frente al reconocimiento de efectos ya dados.']
];
const focus={
 'basico-010':'Contrastar el nivel de organización solicitado con la unidad funcional sin tejidos en Juegos. El estímulo de partida es muy próximo.',
 'basico-031':'La conversión de luz en una hoja puede identificar el mismo organelo desde la misma pista que Juegos.',
 'basico-032':'La respiración aerobia puede bastar en ambos modos para nombrar la mitocondria. Verificar qué aporta la mención de ATP.',
 'intermedio-022':'El primer fallo de entrada al compartimento secretor también se pide en avanzado 022 y en Juegos. Revisar el cambio real de dificultad.',
 'intermedio-023':'La combinación de sacos y destino equivocado aproxima la misma decisión de clasificación de carga en Juegos.',
 'avanzado-012':'La ubicación del cromosoma sin envoltura puede resolver íntegramente la atribución bacteriana de Juegos. Revisar el papel del dato ribosomal.',
 'avanzado-022':'La traducción normal y la entrada fallida al retículo aparecen juntas en una subdecisión de Juegos. Revisar si el control añade una operación necesaria.',
 'avanzado-032':'La eliminación de celulosa con selectividad intacta reproduce la relación causal de Juegos. La mención de presión podría ser prescindible.'
};
const source='qa/certification/cell-material-contrasts.mjs';
const sha=createHash('sha256').update(readFileSync(new URL('../../'+source,import.meta.url))).digest('hex');
const prefix='adm-estudio-celula-';
const decisions=new Map();
for(const [level,family,members,peer,contrast] of groups)for(const n of members){
 const id=prefix+level+'-'+String(n).padStart(3,'0');
 assert.ok(!decisions.has(id));
 decisions.set(id,{family:'cell-study-'+family,peer:'adm-simulacro-celula-'+peer,contrast});
}
assert.equal(decisions.size,130);
export function materialReview({cohort,candidate,report}){
 const {energy}=report;
 const byId=new Map(candidate.rows.map(q=>[q.id,q]));
 const pool=digest(candidate.rows.map(q=>[q.id,digest(q)]).sort());
 assert.equal(pool,'8da29196c4dea2ebdcc8a3861cae54dc30baf125a891e3a02288f213653a5ec4','unreviewed participant');
 assert.equal(report.play_checkout,'012450e94a4c5893da130d65866907fec3151854');
 assert.match(report.play_fingerprints_sha256,/^[a-f0-9]{64}$/);
 assert.equal(energy.comparisons,3828);
 const records=[];
 for(const row of energy.records){
  const {id,content_hash}=row;
  const review=decisions.get(id),warning=focus[id.slice(prefix.length)];
  if(!review&&!warning)continue;
  assert.ok(!review||!warning);
  const item=byId.get(id);
  const baseline=cohort.records.find(x=>x.id===id);
  const screen=report.records.find(x=>x.id===id);
  assert.equal(digest(item),content_hash);
  assert.equal(baseline.content_hash,content_hash);
  assert.equal(screen.content_hash,content_hash);
  assert.deepEqual(baseline.pending,['G']);
  assert.ok(row.reason.trim()&&row.scope.trim());
  const criteria={...baseline.criteria};
  assert.equal(criteria.B.oracle_status,'VERIFIED');
  delete criteria.G;
  const session=energy.sessions.filter(s=>s.ids.includes(id));
  assert.equal(session.length,1);
  assert.equal(new Set(session[0].ids.map(k=>byId.get(k).familyId)).size,10);
  const hold=screen.decision!=='REVIEW_MATERIAL'||row.next==='ADJUDICATE_IDENTITY_SIGNAL'||
   energy.hits.some(hit=>hit.id===id||hit.peer===id)||Object.values(screen.comparison).some(group=>group.matches.length);
  if(review&&!hold){
   assert.equal(item.familyId,review.family);
   assert.equal(row.next,'REVIEW_CROSS_MODE_MATERIAL');
   const reserved=byId.get(review.peer);
   assert.equal(reserved.bankRole,'simulacro');
   const evidence={source_ref:source,source_sha256:sha,content_hash,pool,play_checkout:report.play_checkout,
    play_fingerprints_sha256:report.play_fingerprints_sha256,checkout:report.checkout,local:row.source,
    family_peers:row.peers,reserved_peer:reserved.id,reserved_hash:digest(reserved),session:session[0]};
   criteria.G={status:'ASSESSED_SUFFICIENT',score:3,reason:[row.reason,row.scope,review.contrast].join(' '),evidence:[evidence]};
  }
  const dossier={id,content_hash,objective:item.objective,family:item.familyId,level:item.level,bank_role:item.bankRole,
   criteria,teacher_status:'PENDING',empirical_status:'NOT_RUN',publication_authorized:false};
  const decision=decideNativeDossier(dossier,{identityHold:hold});
  records.push({...dossier,...decision,warning:warning??null});
 }
 assert.equal(new Set(records.map(q=>q.id)).size,138);
 assert.equal(records.length,138);
 assert.ok(records.every(q=>!q.new_pass&&q.semantic_status==='REVIEW'));
 return records;
}
