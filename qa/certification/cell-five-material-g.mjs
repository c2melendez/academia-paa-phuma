import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';

// Individual contrasts for one fixed universe. The similarity screen is a veto,
// never the reason to assign a score. No inference for the other 145 subjects.
const reviews=[
 ['004','CE-01','basico-001','intermedio-001',
 'Corregir la generalización de que cada parte de un tejido es una célula completa requiere reconciliar células delimitadas y material producido por ellas. El examen básico identifica una unidad y el intermedio distingue composición de linaje. La observación de tejidos en Repaso compara estructuras fotosintéticas. Aquí se cuestiona el alcance de un postulado.'],
 ['028','CE-03','avanzado-049','avanzado-005',
 'El control isotónico y el cambio de medio con pared intacta exigen predecir dos trayectorias iniciales. El otro ejercicio de Estudio compara tamaños a igual presión. El examen interpreta dos alteraciones observadas y el juego de eliminación de celulosa cambia la resistencia mecánica. Se consolida la relación agua-presión bajo control experimental.'],
 ['034','CE-03','avanzado-037','avanzado-004',
 'La intervención en fracciones aisladas permite localizar actividad y limitar la extrapolación a la célula intacta. En Estudio se contrasta consumo de oxígeno en tejidos y en Examen se integran aportes ya medidos con fijación de carbono. Frente al juego que asocia membrana interna y ATP, se debe descartar una conclusión de cantidad relativa.'],
 ['048','CE-03','avanzado-026','avanzado-004',
 'Seleccionar qué medir antes y después para separar dos hipótesis invierte el trabajo del balance de Repaso y del cálculo de un aporte faltante en Estudio. En Examen ya se entregan las mediciones. A diferencia de 034, aquí se diseña la comparación y se controla la temperatura. La caída total por sí sola no identifica la vía.'],
 ['049','CE-03','intermedio-030','intermedio-004',
 'Interpretar un flujo reducido de 12 a 3 y otro estable en 8 permite delimitar un efecto sin identificar el transportador. El ejercicio de canal pasivo predice movimiento desde un mecanismo dado. El examen elige observaciones de pared y bicapa. Frente al bloqueo conocido de Juegos, se evalúa el límite de una inferencia inversa.']
];
const reference='63475a71c74e6d9273ef330e2d06c4a18d94acf6c9d86b6acad080408b89ce2a';
export function contrastFive({native,report,cohort}){
 const rows=new Map(native.rows.map(q=>[q.id,q]));
 assert.equal(rows.size,168);
 assert.equal(digest(native.rows.map(q=>[q.id,digest(q)]).sort()),reference,'changed peer universe');
 assert.equal(report.play_checkout,'012450e94a4c5893da130d65866907fec3151854');
 assert.match(report.play_fingerprints_sha256,/^[a-f0-9]{64}$/);
 const records=reviews.map(([suffix,objective,study,exam,reason])=>{
  const id='adm-estudio-celula-intermedio-'+suffix;
  const q=rows.get(id);
  assert.equal(q.objective,objective);
  const prior=cohort.records.find(r=>r.id===id);
  assert.equal(prior.content_hash,digest(q));
  assert.deepEqual(prior.pending,['G']);
  const result=report.records.find(r=>r.id===id);
  assert.equal(result.content_hash,prior.content_hash);
  const counts={play_games:450,play_guided:14,play_transfer:6,play_bridges:2,paa_study:149,paa_exam_candidates:18};
  for(const [group,n] of Object.entries(counts))assert.equal(result.comparison[group].pairs_per_direction,n);
  const peers=['adm-estudio-celula-'+study,'adm-simulacro-celula-'+exam].map(key=>{
   const peer=rows.get(key);
   assert.ok(peer&&key!==id);
   return {id:key,content_hash:digest(peer)};
  });
  const evidence={content_hash:prior.content_hash,peers,reference,play_checkout:report.play_checkout,
   play_fingerprints_sha256:report.play_fingerprints_sha256,checkout:report.checkout,source_ref:'qa/certification/cell-five-material-g.mjs'};
  const criteria={...prior.criteria};
  if(result.decision==='REVIEW_MATERIAL'&&Object.values(result.comparison).every(c=>c.matches.length===0)){
   criteria.G={status:'ASSESSED_SUFFICIENT',reason,score:3,evidence:[evidence]};
  }
  const dossier={...prior,criteria,bank_role:q.bankRole,teacher_status:'PENDING',empirical_status:'NOT_RUN'};
  const decision=decideNativeDossier(dossier,{identityHold:!criteria.G});
  return {...dossier,...decision,next:decision.decision};
 });
 return {records,new_pass:0,publication_authorized:false};
}
