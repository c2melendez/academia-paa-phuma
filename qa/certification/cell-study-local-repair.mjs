// R238 native successor layer; historical projections and receipts are immutable.
import assert from 'node:assert/strict';
import {projectCellStudyFocusedRepairs} from './cell-study-reconciliation.mjs';
import {recoverCellLiveScreen} from './cell-study-live-g.mjs';
import {digest} from './incremental-index.mjs';
const id='adm-estudio-celula-intermedio-035';
const peer='adm-estudio-celula-intermedio-031';
export function projectCellStudyLocalRepair({projection=projectCellStudyFocusedRepairs()}={}){
 const review=recoverCellLiveScreen({projection});
 assert.deepEqual(review.held,[peer,id]);
 const rows=projection.rows.map(q=>{
  if(q.id!==id)return q;
  assert.equal(q.bankRole,'estudio');assert.equal(q.level,'intermedio');assert.equal(q.objective,'CE-03');
  const prompt='En un modelo de célula eucariota, las mitocondrias mantienen su producción de ATP, pero se reduce la salida de ese ATP al citoplasma. Un proceso citoplasmático depende de dicho aporte y no dispone de una fuente compensatoria. ¿Qué predicción es coherente?';
  const answer='Puede disminuir la actividad citoplasmática aunque continúe la producción mitocondrial de ATP';
  const explanation='La producción de ATP y su disponibilidad en el sitio donde se utiliza son condiciones distintas. Si se reduce el suministro mitocondrial al citoplasma y no hay compensación, el proceso dependiente puede disminuir aunque las mitocondrias sigan produciendo ATP.';
  const wrong=[
   ['La actividad citoplasmática se mantiene necesariamente porque la producción mitocondrial no cambia','Producir ATP no garantiza que llegue en cantidad suficiente al lugar donde se utiliza.'],
   ['La producción mitocondrial de ATP se detiene necesariamente','El enunciado establece que la producción se mantiene; cambia la disponibilidad fuera del organelo.'],
   ['El proceso citoplasmático comienza a producir ATP por sí mismo necesariamente','No se describe una nueva vía productora de ATP ni una fuente compensatoria.']
  ];
  const options=wrong.map(x=>x[0]);options.splice(q.correct,0,answer);
  const why=new Map(wrong);
  return {...q,prompt,options,explanation,wrongExplanation:explanation,optionExplanations:Object.fromEntries(options.map((o,i)=>[i,o===answer?explanation:why.get(o)+' '+explanation])),bankVersion:q.bankVersion+1,variationClass:'REPAIRED_CANDIDATE'};
 });
 const old=projection.rows.find(q=>q.id===id),next=rows.find(q=>q.id===id);
 assert.ok(old&&next);assert.notEqual(digest(old),digest(next));
 const change={id,bank_role:'estudio',predecessor_hash:digest(old),content_hash:digest(next),prior_decision:'HOLD_LOCAL_MATERIAL',reason:'Distinguir producción de ATP y suministro a un proceso dependiente; no identificar respiración por consumo de oxígeno ni inferir caída de producción.',invalidated:[...'ABCDEFGH'],decision:'REVIEW',new_pass:0};
 assert.equal(rows.length,168);assert.equal(new Set(rows.map(q=>q.id)).size,168);
 return {authority:'LOCAL_CELL_SUCCESSOR_PROJECTION_NO_PASS',rows,changes:[change],summary:{study:150,exam:18,changed:1,unchanged_study:149,unchanged_exam:18,new_pass:0},publication_authorized:false};
}
// Independent local peer adjudications; screen silence is never G approval.
// Hold both members pending actual differentiated replacements or evidence.
const pairs=[
 ['intermedio-001','intermedio-005','El recuento o fotografía final sin trayectoria no establece procedencia; ambas solicitan rechazar la misma inferencia.'],
 ['intermedio-006','intermedio-010','En ambos casos persiste material viral sin unidades nuevas; distinguir persistencia de multiplicación es la misma decisión.'],
 ['intermedio-011','intermedio-015','Ambos piden identificar únicamente A como eucariota por su núcleo delimitado; la información de B no demuestra ese rasgo.'],
 ['intermedio-026','intermedio-030','Cambio de proteína/canal superficial con variación del flujo y forma o pared conservada; misma inferencia sobre selectividad.'],
 ['intermedio-036','intermedio-040','El registro A vegetal con pared y B animal de epitelio/mucosa se resuelve con la misma asignación.'],
 ['intermedio-046','intermedio-050','Interferir con maquinaria que forma cadenas o lee ARNm lleva a la misma predicción de menor síntesis de polipéptidos.']
];
export function reviewIntermediateLocalPairs({projection=projectCellStudyLocalRepair()}={}){
 const canonical=projectCellStudyLocalRepair(),map=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(map.size,168);
 for(const q of canonical.rows)assert.equal(digest(map.get(q.id)),digest(q),'stale local peer '+q.id);
 const decisions=pairs.map(([a,b,reason])=>{
  const rows=[a,b].map(s=>map.get('adm-estudio-celula-'+s));
  assert.ok(rows.every(q=>q?.bankRole==='estudio'&&q.level==='intermedio'));
  return {members:rows.map(q=>({id:q.id,content_hash:digest(q)})),decision:'HOLD_LOCAL_MATERIAL',reason,scope:'FOCUSED_PEERS_ONLY',new_pass:0};
 });
 const held=[...new Set(decisions.flatMap(d=>d.members.map(q=>q.id)))].sort();
 return {authority:'LOCAL_INTERMEDIATE_PAIR_REVIEW_NO_PASS',decisions,held,summary:{pairs:6,held_ids:12,full_G_pending:150,new_pass:0}};
}
