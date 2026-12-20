import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {digest,fingerprint} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';

const observations={
 '031':[
 'CE-03. El balance de ATP enseña a dividir una disminución entre su valor inicial. Se transfiere la misma regla a dos escalas de medición.',
 'Comparar 4/6 y 7/18 sobre el mismo denominador da 12/18 frente a 7/18. La caída proporcional del ATP es menor.',
 'Distingue igual proporción, comparación de cantidades absolutas y confusión entre actividad residual y conservación.',
 'Muestras de raíz equivalentes, mismo minuto y nutrientes. Se pide una comparación relativa, sin inferir el mecanismo.',
 'El ejemplo de 6 unidades restantes permite refutar la proporcionalidad idéntica. Para el error de escala se explicita el denominador pertinente.',
 'Intermedio. Reconstruir dos pérdidas, normalizarlas y compararlas sin exigir una vía metabólica específica.',
 'La transferencia guiada de ATP reconstruye un aporte faltante. Aquí ambas series están completas y el orden de las diferencias absolutas se invierte al normalizar.',
 'Guía física 73, ejercicio 88. Caso cuantitativo de dos operaciones con cuatro opciones. Se reemplaza la conversión de unidades por una comparación de razones en contexto biológico.'],
 '032':[
 'CE-03. El modelo separa fijación de carbono y aporte energético. El control de CE-01 permite interpretar una diferencia sin atribuirle una segunda variable.',
 'La lectura con luz menos la lectura oscura es 14 menos 2, igual a 12. Ninguna mide la respiración.',
 'Confundir lectura bruta y diferencia, tratar una señal positiva como cero o suponer que la fotosíntesis excluye la respiración.',
 'Se fijan temperatura, tiempo y aporte de carbono. Se contrasta incorporación a azúcares en dos condiciones explícitas.',
 'Cada error dirige la atención a la referencia, al valor distinto de cero o a la ausencia de medición respiratoria.',
 'Intermedio. Identificar la referencia, descontarla y limitar la conclusión a la variable medida.',
 'El juego de hoja y raíz compara tejidos. Aquí se conserva el tejido, cambia la luz y hay que descontar un fondo positivo. La observación cualitativa del ejercicio 033 no basta.',
 'Guía física 29 y 73, ejemplo de Biología y ejercicio 88. Selección de variable y contraste cuantitativo breve. Una sola conclusión entre cuatro interpretaciones.'],
 '042':[
 'CE-04. La comparación de tejidos distingue estructura detectada de actividad medida. Se transfiere esa limitación a la respiración de hoja y músculo.',
 'Las dos muestras contienen mitocondrias. Una sola medición no determina el orden ni la igualdad de ambos consumos.',
 'Separa tres inferencias injustificadas. Ordenar por disponibilidad, igualar por estructura compartida y asignar cero a un dato ausente.',
 'La pérdida se refiere al registro del músculo. La presencia del organelo en ambas muestras es explícita.',
 'El feedback diferencia una lectura perdida de un cero y explica por qué compartir organelos no garantiza tasas iguales.',
 'Intermedio. Conservar una conclusión estructural y descartar una comparación funcional incompleta.',
 'En CE-T4 se observan cloroplastos sin mediciones funcionales. Aquí existe una medición cuantitativa, se comparan dos tipos celulares y falta la segunda lectura.',
 'Guía física 74, ejercicio 92. Distinguir el dato que falta para sustentar una conclusión en un contexto breve. Cuatro alternativas sin depender de un gráfico.']
};
const read=path=>readFileSync(new URL('../../'+path,import.meta.url));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export function reviewEnergy({candidate,energy,play,readSource=read}){
 const receiptPath='qa/certification/evidence/ADM-cell-energy-h.json';
 const bytes=readSource(receiptPath);
 assert.equal(blob(bytes),'69977012e08df31c2d59a91016d24021c8c6b0dc');
 const receipt=JSON.parse(bytes);
 const hCurrent=Object.entries(receipt.pins).every(([p,v])=>p==='data/questionBank.js'||blob(readSource(p))===v);
 const refs={
  'src/components/review/LearningBridge.tsx':'a6ac132fd0fac95ed61bcecdb6630170c5cd9987696fd2733bceb5d57f2c3476',
  'src/components/review/CellReviewR4.tsx':'b3b54c6bc3a244b3f37bd5fecef1994b471c589832d1f7bd4ffd696510b39da7',
  'qa/certification/PDF/GUIA-PRE-U-UNAH-2026.pdf':'cd248afe2a90605b1037f3b2fa6d32f070a6a457a6c4830d24b6c6784eaeabf0'
 };
 for(const [path,hash] of Object.entries(refs))assert.equal(createHash('sha256').update(play(path)).digest('hex'),hash,'stale teaching reference '+path);
 assert.equal(energy.comparisons,3828);assert.equal(energy.sessions.length,15);
 return receipt.records.map(observed=>{
  const {id,content_hash}=observed;
  const q=candidate.rows.find(r=>r.id===id);
  assert.equal(digest(q),content_hash,'stale energy item');
  const local=energy.records.find(r=>r.id===id);
  assert.equal(local.content_hash,content_hash);
  assert.deepEqual(observed.all_option_paths,[q.correct,...[0,1,2,3].filter(i=>i!==q.correct)]);
  const reasons=observations[id.slice(-3)];
  const evidence={content_hash,check_hash:fingerprint(q),source_ref:'qa/certification/cell-energy-dossiers.mjs',
   source_sha256:createHash('sha256').update(readSource('qa/certification/cell-energy-dossiers.mjs')).digest('hex'),
   guide_physical_page:8,refs,play_checkout:'012450e94a4c5893da130d65866907fec3151854'};
  const criteria=Object.fromEntries([...'ABCDEFGH'].map((key,i)=>[key,{score:3,status:'ASSESSED_SUFFICIENT',reason:reasons[i],evidence:[evidence]}]));
  criteria.B.oracle_status='VERIFIED';
  criteria.B.evidence.push({source_ref:'scripts/adm-cell-energy-h.mjs',source_blob:receipt.pins['scripts/adm-cell-energy-h.mjs'],run:receipt.run});
  const hold=local.next!=='REVIEW_NEW_PAYLOAD'||energy.hits.some(hit=>hit.id===id||hit.peer===id);
  if(hold)delete criteria.G;
  else criteria.G.evidence.push({peers:local.peers,session:energy.sessions.find(s=>s.ids.includes(id)),comparisons:energy.comparisons});
  if(!hCurrent)delete criteria.H;
  else criteria.H.evidence.push({source_ref:receiptPath,artifact:receipt.artifact,run:receipt.run,job:receipt.job,fixture_only:true});
  const dossier={id,content_hash,bank_role:q.bankRole,objective:q.objective,family:q.familyId,level:q.level,criteria,
   teacher_status:'PENDING',empirical_status:'NOT_RUN',publication_authorized:false};
  return {...dossier,...decideNativeDossier(dossier,{identityHold:hold})};
 });
}
