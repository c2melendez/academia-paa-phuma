// Criterion-specific review projection, no ledger admission. B independent;
 // G/H only accepted with an exact, separately reviewed execution receipt.
import {operationsStudyCoverageCandidates as candidates} from '../../data/operationsStudyCoverageCandidates.js';
import {verifyStudyCoverageCandidate,reconstructStudyCoverage} from './operations-study-coverage-oracle.mjs';
import {digest} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';
const rubrics={
 'basico/OP-02':{family:'costo-unidades',depth:'Interpretar cantidad por grupo y precio unitario; un producto, sin selección entre modelos múltiples.',causes:['Sumaste la cantidad de cuadernos y el precio unitario; son magnitudes distintas.','Restaste la cantidad al precio; se necesita el precio de todos los cuadernos.','Usaste un precio unitario un lempira menor que el indicado.']},
 'intermedio/OP-02':{family:'descuento-envio',depth:'Distinguir descuento por unidad de cargo fijo y construir dos etapas de cálculo.',causes:['Aplicaste el descuento una sola vez, aunque corresponde a cada artículo.','Omitiste el envío.','Cargaste el envío a cada artículo; solo se cobra una vez.']},
 'avanzado/OP-02':{family:'comparacion-descuento',depth:'Construir dos costos con condiciones distintas, comparar en el orden pedido y mantener unidades; tres decisiones encadenadas.',causes:['Ignoraste el descuento por unidad de A.','Invertiste el orden solicitado de la diferencia.','Comparaste solo costos variables, sin los cargos fijos.']},
 'basico/OP-03':{family:'termino-distributivo',depth:'Reconocer un término de la distribución en igualdad explícita; aplicación directa.',causes:['Conservaste el segundo sumando sin multiplicarlo por el factor.','Repetiste el primer producto.','Usaste el valor completo del miembro izquierdo, sin descontar el producto ya presente.']},
 'intermedio/OP-03':{family:'factor-igualdad',depth:'Reconocer factor común no nulo y aislar un sumando; dos operaciones inversas o equivalentes.',causes:['Sumaste el término conocido en vez de restarlo al aislar la incógnita.','Ignoraste el primer sumando.','Calculaste la diferencia de productos, pero no dividiste entre el factor común.']},
 'avanzado/OP-03':{family:'igualdad-dos-miembros',depth:'Distribuir, reunir incógnitas de ambos miembros y conservar igualdad; coeficiente no nulo, comprobación por sustitución.',causes:['Al trasladar la resta exterior, restaste de nuevo su magnitud en vez de sumarla.','Aislaste el producto, pero olvidaste dividir entre el coeficiente.','Tomaste el término independiente del segundo miembro como incógnita.']},
 'basico/OP-04':{family:'raiz-suma-fraccion',depth:'Reconocer raíz racional principal y sumar unidades de igual denominador, sin conversión de unidades.',causes:['Elegiste la raíz negativa en vez de la principal.','Omitiste el segundo sumando.','Sumaste los denominadores aunque las unidades fraccionarias son iguales.']},
 'intermedio/OP-04':{family:'raiz-diferencia-producto',depth:'Coordinar raíz principal, diferencia racional y alcance del producto externo.',causes:['Omitiste el factor exterior.','Usaste la raíz negativa.','Multiplicaste solo el primer término; el factor afecta a toda la diferencia.']},
 'avanzado/OP-04':{family:'raices-cociente',depth:'Coordinar dos raíces principales, división por fracción no nula, reciprocidad y diferencia racional con denominadores resultantes distintos.',causes:['Invertiste el cociente de las dos primeras fracciones.','Omitiste la resta de la segunda raíz.','Sumaste la segunda raíz en vez de restarla.']}
};
const need=(v,m)=>{if(!v)throw Error(m)};
export function projectStudyCoverageReview(bank=candidates){
 need(bank.length===45&&new Set(bank.map(q=>q.id)).size===45,'invalid cohort');
 return bank.map(q=>{
  const o=verifyStudyCoverageCandidate(q),x=reconstructStudyCoverage(q.prompt),rubric=rubrics[q.level+'/'+q.objective];
  need(rubric&&q.familyId==='study-c09-'+rubric.family,'invalid family '+q.id);
  const hash=digest(q),source={source_ref:'qa/certification/operations-study-coverage-review.mjs',content_hash:hash,visible_prompt:q.prompt};
  const full=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[source],...extra});
  const causeMismatch=x.errors.map((v,i)=>({option:v,actual:q.optionExplanations[q.options.indexOf(v)],expected:rubric.causes[i]+' '+q.explanation})).filter(v=>v.actual!==v.expected);
  need(!causeMismatch.length,'causal option mismatch '+q.id);
  const criteria={
   A:full('Objetivo '+q.objective+'; operación visible: '+rubric.depth+' Enlaces R5: '+o.bridges.join(', ')+'; correspondencia local propuesta.'),
   B:full('Reconstrucción exacta independiente desde enunciado: '+x.correct+'; cuatro alternativas distintas.',{oracle_status:'VERIFIED'}),
   C:full('Tres errores reconstruidos: '+x.errors.map((v,i)=>v+' → '+rubric.causes[i]).join(' | ')),
   D:full('Enunciado reconocido de forma completa por gramática independiente, magnitudes dadas, igualdad con solución única o denominador no nulo. '+q.prompt),
   // Correct solution prose still requires an explicit content review; no pass
   // based only on equal suffix, presence of text or numerical oracle.
   E:{status:'PARTIAL',score:null,reason:'Causas vinculadas a sus valores reconstruidos; falta comprobación individual del desarrollo completo: '+q.explanation,evidence:[source]},
   F:full(rubric.depth+' Dificultad relativa, no psicométrica.'),
   G:{status:'PARTIAL',score:null,reason:'Pantalla bilateral observada sin señales; falta recibo exacto por ID, revisión de variantes y decisión de originalidad.',evidence:[source]},
   H:{status:'PARTIAL',score:null,reason:'Prueba aislada de cuatro rutas de Estudio por ID incorporada en CI; falta ejecución y publicación propia.',evidence:[source]}
  };
  return {id:q.id,scope:'MAT-ARIT-01',bank_role:'estudio',content_hash:hash,criteria_revision:'7.10',criteria,...decideNativeDossier({id:q.id,criteria}),teacher_status:'PENDING',empirical_status:'NOT_RUN'};
 });
}
