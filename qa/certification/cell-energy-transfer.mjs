import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';
import {projectCellTransferSuccessors} from './cell-study-cohort-recovery.mjs';
import {distinctOptionFeedback} from '../../src/feedback.js';

const changes=[
 ['031','d28f0d99ee07c5f669ed6910d56230280a0cf85efbfff92e3a20d6f69bba353e',
 'Dos muestras iguales de raíz reciben los mismos nutrientes. Durante un minuto, la muestra de control consume 6 unidades de oxígeno y produce 18 de ATP. La tratada consume 2 y produce 11. ¿Qué conclusión se sostiene al comparar ambas medidas?',
 ['La producción de ATP cae en la misma proporción que el consumo de oxígeno.',
  'La producción de ATP disminuye en una proporción menor que el consumo de oxígeno.',
  'La producción de ATP disminuye en una proporción mayor que el consumo de oxígeno.',
  'La producción de ATP se mantiene porque la muestra todavía consume oxígeno.'],
 ['Si ambas cayeran en igual proporción, quedaría un tercio de 18, es decir, 6 unidades de ATP.',
  'Queda más de la mitad del ATP inicial y solo un tercio del consumo de oxígeno.',
  'Perder 7 unidades frente a 4 compara cantidades de escalas distintas. Usa el valor de control de cada medida.',
  'Que quede actividad no implica que conserve la misma magnitud. El ATP pasó de 18 a 11.'],
 'El consumo de oxígeno cae 4/6 y la producción de ATP cae 7/18. La primera fracción es mayor. Estos datos no identifican la vía afectada.',
 'Comparar cambios relativos con bases diferentes y limitar la inferencia al efecto medido.'],
 ['032','a2008381f6ff6faeafa9ce1696f51ba0511a0716ccd86404f2f61cb360fa6e2a',
 'Dos muestras de la misma hoja reciben carbono marcado durante igual tiempo. Se miden 14 unidades de carbono incorporado a azúcares con luz y 2 en oscuridad. La temperatura y el aporte de carbono son iguales. ¿Qué interpretación respeta los límites de la comparación?',
 ['Con luz se incorporaron 14 unidades más que en oscuridad.',
  'En oscuridad se detuvo toda incorporación de carbono a azúcares.',
  'Con luz la respiración se detuvo al comenzar la fotosíntesis.',
  'Con luz se incorporaron 12 unidades adicionales respecto a la oscuridad.'],
 ['Las 14 unidades son la lectura con luz. El exceso exige descontar la lectura en oscuridad.',
  'La muestra oscura incorporó 2 unidades. Una señal menor sigue siendo una señal positiva.',
  'La incorporación de carbono no mide directamente la respiración. Ambos procesos pueden coexistir.',
  'La muestra oscura proporciona la referencia para interpretar la diferencia.'],
 'La diferencia de 14 menos 2 es 12. Una mayor incorporación con luz es compatible con fotosíntesis, pero no mide la respiración.',
 'Interpretar una diferencia respecto al control sin confundir incorporación de carbono con respiración.'],
 ['042','16cce2b65ea4c6796b0af26f4b56377a3e83c1fa723327d9b95c953c26784866',
 'En células de hoja y de músculo se detectan mitocondrias. Durante el mismo intervalo se registran 9 unidades de consumo de oxígeno en la hoja. El registro del músculo se perdió. ¿Qué se puede informar sobre la respiración aerobia?',
 ['La hoja respira más que el músculo porque solo ella tiene un valor registrado.',
  'Ambas tienen mitocondrias, pero faltan datos para comparar el consumo.',
  'Ambas consumen igual cantidad de oxígeno porque comparten el mismo tipo de organelo.',
  'El músculo carece de respiración aerobia porque no se recuperó su lectura de oxígeno.'],
 ['Una medición disponible no establece un orden entre dos muestras. El valor perdido podría ser mayor.',
  'Reconocer las mitocondrias permite hablar de capacidad. Comparar actividad exige mediciones equivalentes.',
  'Compartir una estructura no fija su actividad. Esta puede variar con la demanda de energía.',
  'Una lectura perdida no equivale a una medición de cero.'],
 'Las mitocondrias participan en la respiración aerobia. Para comparar consumo hace falta medir también el músculo en condiciones comparables.',
 'Separar evidencia estructural y funcional ante un registro ausente.']
];

export function energyTransfer(base=projectCellTransferSuccessors()){
 const rows=new Map(base.rows.map(q=>[q.id,q]));
 assert.equal(rows.size,168);assert.equal(base.rows.length,168);
 const repairs=changes.map(([suffix,pin,prompt,options,feedback,rule,operation])=>{
  const id='adm-estudio-celula-intermedio-'+suffix,old=rows.get(id);
  assert.equal(digest(old),pin,'stale energy predecessor '+id);
  const q={...old,prompt,options:[...options],explanation:rule,wrongExplanation:rule,
   optionExplanations:Object.fromEntries(feedback.map((s,i)=>[i,s+' '+rule])),
   bankVersion:old.bankVersion+1,variationClass:'REPAIRED_CANDIDATE'};
  assert.equal(new Set(options).size,4);
  assert.ok(q.candidateOnly&&q.reviewStatus==='REVIEW'&&q.semantic_status==='REVIEW');
  assert.equal(new Set(options.map((_,i)=>distinctOptionFeedback(q,i)).filter(x=>x.trim())).size,3);
  rows.set(id,q);
  return {id,objective:q.objective,operation,predecessor_hash:pin,content_hash:digest(q),invalidated:[...'ABCDEFGH']};
 });
 return {rows:[...rows.values()],repairs,new_pass:0,publication_authorized:false};
}
