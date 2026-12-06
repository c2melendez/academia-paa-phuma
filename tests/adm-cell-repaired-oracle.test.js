// Independent answer text and reasoning for the 26 changed payloads. The
// predecessor's B receipt is not consulted; the repaired source is blob-pinned.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {projectCellRepairs} from '../qa/certification/cell-repaired-projection.mjs';
import {digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {decideNativeDossier} from '../qa/certification/native-dossier-gate.mjs';
const source='tests/adm-cell-repaired-oracle.test.js';
const pin='3f168f0eb887099988aaf50c9f212674420d6659';
const sha=x=>createHash('sha256').update(x).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
// Each row: ID suffix, answer text (not index), independent solution,
// contrast with distractors, cognitive demand, semantic G risk if observed.
const reviews=[
 ['estudio-basico-045','Vegetal no fotosintética','Pared de celulosa y plastidios sin cloroplastos comprobados sustentan modelo vegetal no fotosintético.','No es modelo animal; núcleo solo no decide, y cloroplastos están ausentes.','Identificación estructural directa.','Comparar con intermedio-045 y avanzado-045: mismo rasgo diagnóstico en tejido de reserva.'],
 ['estudio-intermedio-008','División celular','P da dos hijas con medio interno propio, Q no; el registro prueba división de P.','No se observa replicación viral ni mera persistencia de P; la trayectoria permite clasificar el mecanismo.','Comparar trayectorias temporales.','Comparar con avanzado-009 y otros casos de división.'],
 ['estudio-intermedio-017','Buscar ribosomas','Complejos ARN-proteína eliminados son maquinaria de traducción; ADN conservado no la sustituye.','Tamaño, envoltura y flujo no explican pérdida de incorporación de aminoácidos.','Interpretar una intervención y variable conservada.'],
 ['estudio-intermedio-021','Ensamblaje del polipéptido','El marcador entra en cadenas a 2 min; clasificación se observa recién a 8 min.','La etapa inicial es síntesis, no ingreso, clasificación ni entrega.','Comparar dos tiempos de una trayectoria.'],
 ['estudio-intermedio-035','Respiración aerobia mitocondrial','Inhibición de organelos respiratorios reduce oxígeno y ATP asociado mientras glucólisis persiste.','No es fotosíntesis ni inferencia indeterminada: se midieron vías y condición.','Distinguir vías con control.','Comparar con avanzado-026 y 030: conservación de glucólisis frente a inhibición mitocondrial.'],
 ['estudio-intermedio-045','No toda célula vegetal posee cloroplastos','Reserva sin cloroplastos y hoja con ellos, ambas de una planta, constituyen contraejemplo estructural.','No se está examinando núcleo, mitocondrias ni la distinción pared/membrana.','Contrastar dos tejidos.','Comparar con básico-045 y avanzado-045: contraejemplo vegetal no fotosintético.'],
 ['estudio-avanzado-006','Dependencia de traducción hospedera','Viabilidad e integridad iguales durante medición, genoma inicial igual y síntesis menor aíslan efecto sobre traducción.','No es persistencia ni división; el confusor de destrucción queda controlado en el supuesto.','Evaluar controles simultáneos.','Comparar con simulacro avanzado-001: control de viabilidad durante traducción.'],
 ['estudio-avanzado-008','Persistencia de partículas iniciales','El marcador de cápsides nuevas es cero con control válido; quedan 80 cápsides intactas y 40 genomas libres, sin evidencia de producción nueva.','Genoma libre no equivale a cápside nueva ni división; no se observa hospedero.','Integrar recuentos y validez del marcador.'],
 ['estudio-avanzado-009','División de unidades celulares','Linaje de membranas, duplicación de masa y dos hijas con metabolismo identifican división de X; Y solo crece en X.','La dependencia de Y no explica formación de hijas de X; tampoco mera persistencia.','Integrar dos trayectorias y distinguir mecanismos.','Comparar con intermedio-008: división por trayectoria.'],
 ['estudio-avanzado-013','Rasgos compartidos sin decisión','30 y 45 unidades muestran diferencia de traducción, no localización de ADN; flujo y ADN son comunes.','No hay evidencia positiva de núcleo o nucleoide; no se reporta un ensayo nuclear fallido.','Evaluar inferencia causal a partir de datos cuantitativos.'],
 ['estudio-avanzado-020','El dato nuclear separa los modelos','P y R comparten diámetro 8 pero no organización nuclear; Q y R comparten envoltura con diámetros diferentes.','Traducción, superficie y fraccionamiento no son la columna discriminante.','Comparar agrupaciones alternativas en matriz.','Comparar con simulacro intermedio-002: tres registros y tamaño discordante.'],
 ['estudio-avanzado-022','Entrada al retículo rugoso','Las cadenas específicamente secretoras se fabrican pero no entran al retículo; el primer defecto antecede a Golgi.','Síntesis comprobada; clasificación y entrega son posteriores al punto de pérdida.','Localizar primer fallo con controles de identidad de carga.'],
 ['estudio-avanzado-024','Transporte vesicular posterior','Las dos cargas están clasificadas; solo una no llega; restaurar movimiento de sus transportadores aborda entrega.','No se modifica fabricación, entrada ni clasificación previamente normales.','Predecir efecto de rescate selectivo en dos rutas.'],
 ['estudio-avanzado-028','Funciones coexistentes','En una célula se miden fijación y respiración; cada intervención suprime una señal sin suprimir inicialmente la otra.','No es una sola vía ni falta de localización: ambas funciones y perturbaciones están explícitas.','Interpretar doble disociación.'],
 ['estudio-avanzado-030','Alteración del aporte mitocondrial','A pasa de 35+15=50 a 15+15=30; B conserva 50. Los 20 perdidos son respiratorios.','No cambian otras vías; no se atribuye el ATP a fotosíntesis ni se trata de un total sin desglose.','Balance cuantitativo por vía con comparación.','Comparar con simulacro avanzado-004: balance cuantitativo del aporte mitocondrial.'],
 ['estudio-avanzado-035','Membrana selectiva','12→2→11 unidades al bloquear y restaurar transportador, con pared y firmeza constantes, sustentan flujo selectivo.','Ni resistencia, turgencia ni delimitación nuclear explican ese rescate específico.','Interpretar bloqueo y rescate cuantitativo.'],
 ['estudio-avanzado-037','Ambos modelos pueden respirar','El aporte respiratorio cae en hoja y epitelio al inhibir mitocondrias; solo hoja mantiene fijación.','Respirar no identifica origen animal; los datos no se limitan a núcleo/mitocondrias observados ni a marcador fallido.','Integrar respuesta al tratamiento y función adicional.','Comparar con avanzado-043: mismo control mitocondrial en hoja con fijación conservada.'],
 ['estudio-avanzado-043','Separar respiración y origen animal','Hoja confirmada tiene respiración funcional; inhibición reduce ATP respiratorio con fijación inicialmente conservada.','No es una inferencia sobre pared, núcleo ni falta de cloroplastos.','Refutar exclusividad animal mediante control funcional.','Comparar con avanzado-037: intervención mitocondrial y fijación conservada.'],
 ['estudio-avanzado-044','Separar eucariota y tipo de tejido','X raíz e Y epitelio tienen núcleo; X es vegetal por procedencia y pared. El criterio nuclear no identifica animal.','La pregunta pide corregir asignación animal por núcleo, no función respiratoria o selectividad.','Contrastar regla de clasificación con dos registros.'],
 ['estudio-avanzado-045','Separar fotosíntesis y origen vegetal','R es tejido de reserva de la misma planta y no tiene cloroplastos comprobados; H sí. R no pierde su origen.','No se está probando respiración, pared frente a membrana ni identidad eucariota.','Evaluar afirmación errónea mediante muestras rotuladas.','Comparar con intermedio-045: mismo tejido de reserva frente a hoja.'],
 ['simulacro-basico-002','Un órgano completo es una única célula porque realiza una función','Órgano reúne tejidos; realizar función no convierte el órgano en célula.','Las otras tres afirmaciones son compatibles con postulados celulares.','Reconocer una afirmación incorrecta.','Difiere de virus/bacteria; verificar con ejercicios de niveles de organización, en particular simulacro básico-001.'],
 ['simulacro-basico-003','Ribosomas y membrana plasmática','Polipéptidos se fabrican en ribosomas; intercambio se regula en membrana plasmática, en ese orden.','Núcleo/pared y Golgi/cloroplasto no satisfacen las dos funciones; la inversión cambia el orden.','Asignación funcional de dos rótulos.'],
 ['simulacro-basico-004','Clasificar la carga según su destino','Después de fabricación y procesamiento inicial, dirigir dos proteínas a destinos diferentes requiere clasificación.','Copiar ADN, unir aminoácidos y almacenar agua son funciones distintas.','Reconocer función de distribución.','Aunque no reproduce la secuencia completa, coincide con la decisión Golgi/clasificación de Estudio ruta-proteina-023 y secuencia-secretora-023.'],
 ['simulacro-intermedio-001','I está sustentada; II requiere seguimiento adicional','Cortes simultáneos de tres organismos muestran composición de los observados, pero no procedencia de células nuevas.','Medir metabolismo no es requisito para composición; los cortes no establecen linaje.','Evaluar dos proposiciones con una evidencia.','Comparar con Estudio evaluar-postulado-004 y -005: composición y falta de seguimiento.'],
 ['simulacro-intermedio-005','Membrana plasmática compartida y fotosíntesis en P','Hoja y epitelio poseen membrana; fotosíntesis corresponde al modelo de hoja con cloroplastos.','Pared y cloroplastos no son comunes; núcleo, traducción, intercambio y respiración son compartidos.','Cruzar estructura común y función distintiva.'],
 ['simulacro-avanzado-003','La clasificación de la proteína B hacia su destino se altera, sin bloqueo general de síntesis ni de entrega','A mantiene 90 llegadas correctas; B tiene 15 correctas y 75 desviadas: 90 llegaron a algún destino. Síntesis y entrada normales.','No hay bloqueo global de traducción, tránsito vesicular ni ingreso al retículo.','Comparar dos cargas y balance de destinos.','Comparar con Estudio avanzado-023 y -050: clasificación hacia destino incorrecto, aunque aquí hay balance selectivo.']
];
const table=new Map(reviews.map(([suffix,answer,reason,contrast,depth,risk])=>['adm-'+suffix.replace(/^(estudio|simulacro)-/,'$1-celula-'),{answer,reason,contrast,depth,risk}]));
const p=projectCellRepairs(),canonical=new Map(p.rows.map(q=>[q.id,q])),changes=new Map(p.changes.map(q=>[q.id,q]));
export function reviewRepairedCell(rows=p.rows,reader=readFileSync){
 assert.equal(blob(reader(new URL('../qa/certification/cell-repaired-projection.mjs',import.meta.url))),pin,'stale repair source');
 assert.equal(table.size,26);assert.equal(rows.length,168);assert.equal(new Set(rows.map(q=>q.id)).size,168);
 for(const q of rows)assert.equal(digest(q),digest(canonical.get(q.id)),'changed reviewed payload '+q.id);
 return rows.filter(q=>changes.has(q.id)).map(q=>{
  const w=table.get(q.id),change=changes.get(q.id);assert.ok(w);assert.equal(change.content_hash,digest(q));
  const matching=q.options.flatMap((s,i)=>s===w.answer?[i]:[]);
  assert.equal(matching.length,1,'oracle answer not unique '+q.id);
  assert.equal(matching[0],q.correct,'independent answer mismatch '+q.id);
  assert.equal(q.optionExplanations[q.correct],q.explanation);
  assert.ok(q.options.every((_,i)=>q.optionExplanations[i]?.length>20));
  const evidence=[{source_ref:source,source_sha256:sha(reader(new URL('./adm-cell-repaired-oracle.test.js',import.meta.url))),repair_blob:pin,content_hash:digest(q),check_hash:fingerprint(q),predecessor_hash:change.predecessor_hash,authority:'ASSISTED_REPAIR_REVIEW_NO_PASS',criteria_revision:'7.11',scope:'NATURALES-01'}];
  const full=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence,...extra});
  const partial=reason=>({status:'PARTIAL',score:null,reason,evidence});
  const criteria={A:full(q.objective+'; Guía UNAH PRE-U 2026, p. impresa 7: '+w.reason),B:full(w.reason,{oracle_status:'VERIFIED'}),C:full(w.contrast),D:full('Estímulo textual autosuficiente y alternativa única: '+w.reason),E:full(w.reason+' '+w.contrast),F:full(w.depth+' Clasificación cualitativa, no psicométrica.'),G:partial(w.risk??'Sin coincidencia material identificada en esta revisión focal; pendiente reconciliación con inventario bilateral completo.'),H:partial('Pendiente evidencia de navegador vinculada a esta nueva huella.')};
  const d={id:q.id,bank_role:q.bankRole,scope:{area:q.area,topic:q.topic,subtopic:q.subtopic,level:q.level},content_hash:digest(q),criteria};
  return {...d,...decideNativeDossier(d),g_focus_risk:!!w.risk};
 });
}
test('all 26 repaired contents have separate textual oracle and explicit G/H holds',()=>{
 const rows=reviewRepairedCell();
 assert.equal(rows.length,26);assert.equal(rows.filter(r=>r.criteria.B.oracle_status==='VERIFIED').length,26);
 assert.ok(rows.every(r=>r.pending.join('')==='GH'&&r.semantic_status==='REVIEW'&&r.new_pass===0));
 for(const r of rows)console.log('ADM_CELL_REPAIRED_DOSSIER '+JSON.stringify(r));
 console.log('ADM_CELL_REPAIRED_ORACLE_SUMMARY '+JSON.stringify({reviewed:26,verified_B:26,complete_A_F:26,focused_G_risks:rows.filter(r=>r.g_focus_risk).length,pending_G:26,pending_H:26,new_pass:0}));
});
test('repaired oracle rejects changed stimulus, answer, feedback, or source blob',()=>{
 const id=p.changes[0].id;
 for(const patch of [q=>({prompt:q.prompt+' alterado'}),q=>({correct:(q.correct+1)%4}),q=>({optionExplanations:{...q.optionExplanations,[q.correct]:'Alterada'}})])
  assert.throws(()=>reviewRepairedCell(p.rows.map(q=>q.id===id?{...q,...patch(q)}:q)),/changed reviewed payload/);
 assert.throws(()=>reviewRepairedCell(p.rows,()=>Buffer.from('changed')),/stale repair source/);
});
