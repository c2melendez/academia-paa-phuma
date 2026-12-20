// Recover exact production pair screening and adjudicate focal comparisons.
// The six decisions below are not full semantic G for the bank.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {projectCellStudyFocusedRepairs} from './cell-study-reconciliation.mjs';
import {digest} from './incremental-index.mjs';
const path='qa/certification/evidence/ADM-cell-live-screen-observed.json',root=new URL('../../',import.meta.url);
const read=p=>readFileSync(new URL(p,root));
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const pairs=[
 ['intermedio-035',['estudio:intermedio-031','estudio:avanzado-026'],'HOLD_LOCAL_MATERIAL','Frente a avanzado 026 ya no hay intervención; sin embargo intermedio 031 también usa raíz, consumo de oxígeno y ATP para identificar respiración. La localización explícita en mitocondrias incluso reduce la demanda. Retener ambos miembros del nuevo par hasta reparación.'],
 ['intermedio-045',['estudio:intermedio-041','estudio:avanzado-042','estudio:avanzado-045'],'DISTINCT_FOCUSED_DECISION','El nuevo caso pide seleccionar un contraejemplo válido entre cuatro evidencias, no inferir una regla a partir de un contraejemplo dado. Avanzado 045 evalúa representatividad del muestreo y no refutación mediante un dato positivo.'],
 ['avanzado-006',['simulacro:avanzado-001','estudio:avanzado-008','estudio:avanzado-010'],'DISTINCT_FOCUSED_DECISION','La síntesis de proteína en sistema acelular reconstituido no selecciona controles de viabilidad del hospedero ni demuestra multiplicación; los otros casos examinan persistencia o pérdida de células. No entrega la respuesta reservada sobre control de viabilidad.'],
 ['avanzado-020',['simulacro:intermedio-002','estudio:avanzado-016','estudio:avanzado-019','estudio:intermedio-016'],'DISTINCT_FOCUSED_DECISION','Diferenciar el límite de toda la célula del límite nuclear mediante inclusión espacial no equivale a agrupar por tamaño y organización, elegir una columna diagnóstica ni clasificar una preparación incompleta. La omisión gráfica es un distractor, no la decisión correcta.'],
 ['avanzado-030',['simulacro:avanzado-004','estudio:avanzado-026','estudio:intermedio-035'],'DISTINCT_FOCUSED_DECISION','El ensayo aislado varía disponibilidad de sustrato con oxígeno, ADP y fosfato constantes. Se infiere condición necesaria y alcance limitado al organelo; no hay balance antes/después ni identificación de una vía a partir de mediciones simultáneas.'],
 ['avanzado-045',['estudio:intermedio-045','estudio:avanzado-039','estudio:avanzado-042'],'DISTINCT_FOCUSED_DECISION','Evalúa sesgo de muestreo con técnica válida; avanzado 039 evalúa marcador inválido y avanzado 042 corrige una regla de clasificación. Intermedio 045 selecciona un contraejemplo; ninguno pide extrapolar desde un único tejido.']
];
export function recoverCellLiveScreen({reader=read,projection=projectCellStudyFocusedRepairs()}={}){
 const bytes=reader(path);assert.equal(blob(bytes),'69d0ba8fcc3d03c1c79dd42980a71b06796c2c63','stale live receipt');
 const r=JSON.parse(bytes);
 assert.equal(r.authority,'EXECUTED_LIVE_CELL_PAIR_SCREEN_NO_PASS');
 assert.deepEqual([r.checkout,r.run,r.job,r.conclusion,r.artifact,r.play_checkout,r.revision],['7b9efb2ad5605119e1601e34b06f917e6e0e5a07',47460824151,145485655078,'success',15907240776,'416b8a69e3342f549e4a97f24ad3ccbe241c4319','CELL_R2_LIVE']);
 assert.equal(blob(reader('.github/workflows/r54-bilateral.yml')),'c48697f8c59b10a0119cf10483f28a31d103e3f0','historical workflow must be restored');
 for(const [p,h] of Object.entries(r.pins)){if(p==='qa/certification/cell-study-reconciliation.mjs')continue;assert.equal(blob(reader(p)),h,'stale live screen dependency '+p);}
 const rows=projection.rows;
 assert.equal(rows.length,168);assert.equal(new Set(rows.map(q=>q.id)).size,168);
 assert.equal(sha(rows.map(q=>q.id+'|'+digest(q)+'|'+sha(JSON.stringify(q))).sort().join('\n')),r.identity_sha256,'stale live cohort');
 assert.equal(sha(rows.filter(q=>q.bankRole==='estudio').map(q=>q.id+'|'+digest(q)).sort().join('\n')),r.study_identity_sha256,'stale study cohort');
 assert.deepEqual(r.summary,{study:150,exam:18,play:450,repaso:37,reference_rows:1420,changed:6,whole_signal_ids:0,subdecision_signal_ids:0,changed_signal_ids:0,new_pass:0});
 const byId=new Map(rows.map(q=>[q.id,q])),changes=new Map(projection.changes.map(c=>[c.id,c]));
 assert.equal(changes.size,6);
 const decisions=pairs.map(([suffix,refs,decision,reason])=>{
  const id='adm-estudio-celula-'+suffix,q=byId.get(id);
  assert.ok(changes.has(id));assert.equal(changes.get(id).content_hash,digest(q));
  const comparisons=refs.map(ref=>{
   const [role,suffix]=ref.split(':'),other=byId.get('adm-'+role+'-celula-'+suffix);
   assert.ok(other&&other.id!==id&&other.bankRole===role);
   return {id:other.id,content_hash:digest(other),bank_role:role};
  });
  return {id,content_hash:digest(q),comparisons,decision,reason,scope:'FOCUSED_PAIRS_ONLY',screen_artifact:r.artifact,semantic_status:'REVIEW',new_pass:0};
 });
 const held=new Set(decisions.filter(d=>d.decision==='HOLD_LOCAL_MATERIAL').flatMap(d=>[d.id,...d.comparisons.filter(c=>c.id.endsWith('intermedio-031')).map(c=>c.id)]));
 return {authority:'LIVE_SCREEN_AND_FOCUSED_PAIR_DECISIONS_NO_PASS',decisions,held:[...held].sort(),summary:{screened:168,study:150,focused:6,distinct_focused:5,local_hold_pairs:1,held_ids:held.size,full_G_pending:150,new_pass:0}};
}
