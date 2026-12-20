// Reconcile executed criterion decisions for the current Study candidates.
// A changed payload never inherits its predecessor's review. This is a native
// dossier submission stage, not admission, publication, or a second ledger.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {projectCellRepairs} from './cell-repaired-projection.mjs';
import {digest,fingerprint} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';
const afPath='qa/certification/evidence/ADM-cell-study-af-observed.json';
const hPath='qa/certification/evidence/ADM-cell-repaired-executed-h.json';
const pairPath='qa/certification/evidence/ADM-cell-current-pair-equivalence.json';
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const reader=p=>readFileSync(new URL('../../'+p,import.meta.url));
function pinned(read,p,h){const b=read(p);assert.equal(blob(b),h,'stale Cell Study source '+p);return JSON.parse(b);}
export function reconcileCellStudyDossiers({read=reader,projection=projectCellRepairs()}={}){
 const af=pinned(read,afPath,'5fce220e44b97b2e3bddc0bb4a4a13abdb21e069');
 const h=pinned(read,hPath,'d4e0f3b276a05b822bd00919af6e7ba286dba9da');
 const pair=pinned(read,pairPath,'3a29d8becd8a7e2bf3d98d0c0ed28310e1d69c9e');
 assert.equal(af.authority,'EXECUTED_CELL_STUDY_INDIVIDUAL_A_F_NO_PASS');
 assert.deepEqual([af.checkout,af.run,af.job,af.conclusion],['f5006a13b66f35de4dcdf9c79378f651a34bbef6',47316090684,144983399923,'success']);
 assert.deepEqual(af.summary,{unchanged:130,repaired:20,study:150,new_pass:0});
 assert.equal(h.authority,'EXECUTED_REPAIRED_CELL_H_AND_G_SCREEN_NO_PASS');
 assert.deepEqual([h.run,h.job,h.conclusion,h.fixture_only,h.new_pass],[47285194701,144880071137,'success',true,0]);
 assert.equal(h.study_artifact.id,15818390801);
 assert.equal(h.study_artifact.digest,'sha256:a43a80137b314de8620b0aa8807c4defa8c2de594a3b043fea40ad68c8a210b5');
 assert.equal(h.screen.artifact,15817916088);
 assert.equal(h.screen.artifact_digest,'sha256:6d6ea078eded5ddf652d1c0ee92575ac04ba92a36e1a489d9208e802ba8071eb');
 assert.deepEqual([h.screen.study,h.screen.exam,h.screen.play,h.screen.repaso,h.screen.whole_signal_ids,h.screen.subdecision_signal_ids],[150,18,450,64,0,0]);
 assert.equal(pair.authority,'EXECUTED_CURRENT_PAIR_EQUIVALENCE_NO_PASS');
 assert.equal(pair.proof.previous_play_checkout,h.screen.play_checkout);
 assert.deepEqual([pair.proof.games,pair.proof.repaso,pair.proof.study,pair.proof.exam,pair.proof.new_pass],[450,64,150,18,0]);
 // Scope pins of the executed observation are immutable; do not infer H from
 // a green job or apply it to a different version of the actual UI.
 assert.equal(Object.keys(h.pins).length,22);
 for(const [p,pin] of Object.entries(h.pins)){if(p==='data/questionBank.js')continue;assert.equal(blob(read(p)),pin,'stale H/G dependency '+p);}
 const study=projection.rows.filter(q=>q.bankRole==='estudio');
 const changes=new Map(projection.changes.filter(q=>q.bank_role==='estudio').map(x=>[x.id,x]));
 const ar=new Map(af.records.map(r=>[r.id,r])),hr=new Map(h.study.map(r=>[r.id,r]));
 assert.equal(study.length,150);assert.equal(new Set(study.map(q=>q.id)).size,150);
 assert.equal(af.records.length,150);assert.equal(ar.size,150);assert.equal(h.study.length,150);assert.equal(hr.size,150);assert.equal(changes.size,20);
 const rows=study.map(q=>{
  const a=ar.get(q.id),b=hr.get(q.id),change=changes.get(q.id),hash=digest(q);
  assert.ok(a&&b,'missing individual evidence '+q.id);
  assert.equal(a.content_hash,hash,'stale A-F '+q.id);assert.equal(b.content_hash,hash,'stale H '+q.id);
  assert.equal(a.level,q.level);assert.equal(b.level,q.level);assert.equal(b.bank_role,'estudio');
  assert.ok(q.candidateOnly&&q.reviewStatus==='REVIEW'&&q.semantic_status==='REVIEW');
  assert.deepEqual([b.correct_path,b.distractor_path,b.fixture_only,b.semantic_status,b.new_pass],[true,true,true,'REVIEW',0]);
  assert.equal(a.predecessor_hash,change?.predecessor_hash??null,'predecessor lineage '+q.id);
  if(change){assert.equal(change.content_hash,hash);assert.notEqual(a.predecessor_hash,hash);}
  const source=a.source;
  assert.equal(source.content_hash,hash);assert.equal(source.check_hash,fingerprint(q));assert.equal(source.criteria_revision,'7.11');
  assert.ok(['tests/adm-cell-study-basic-dossiers.test.js','tests/adm-cell-study-upper-dossiers.test.js','tests/adm-cell-repaired-oracle.test.js'].includes(source.source_ref));
  assert.equal(source.source_ref==='tests/adm-cell-repaired-oracle.test.js',!!change);
  assert.equal(sha(read(source.source_ref)),source.source_sha256,'stale individual source '+q.id);
  assert.equal(Object.keys(a.criteria).sort().join(''),'ABCDEF');
  const criteria=Object.fromEntries(Object.entries(a.criteria).map(([k,c])=>{
   assert.equal(c.status,'ASSESSED_SUFFICIENT');assert.ok(Number.isInteger(c.score)&&c.score>=3&&c.score<=4&&c.reason.trim());
   if(k==='B')assert.equal(c.oracle_status,'VERIFIED');
   return [k,{...c,evidence:[{...source,executed_receipt:afPath,checkout:af.checkout,run:af.run,job:af.job}]}];
  }));
  criteria.H={status:'ASSESSED_SUFFICIENT',score:3,reason:'Interfaz compilada observada con selector estricto proyectado: cuatro opciones, respuesta correcta e incorrecta, feedback causal, foco, bloqueo de doble respuesta e historial por ID. Alcance candidato aislado; no acredita publicación, recorrido de tres distractores, ni capacidad pública de cinco sesiones.',evidence:[{source_ref:hPath,source_sha256:sha(read(hPath)),content_hash:hash,checkout:h.checkout,run:h.run,job:h.job,artifact:h.study_artifact.id,artifact_digest:h.study_artifact.digest,fixture_only:true}]};
  // The zero-signal screen is evidence of screening only, never automatic G.
  criteria.G={status:'PARTIAL',score:null,reason:a.g_reason,evidence:[{source_ref:hPath,content_hash:hash,screen_only:true,run:h.screen.run,job:h.screen.job,artifact:h.screen.artifact,artifact_digest:h.screen.artifact_digest,play_checkout:h.screen.play_checkout},{source_ref:pairPath,source_sha256:sha(read(pairPath)),scope:'exact export equivalence; not semantic or publication authority'}]};
  const d={id:q.id,bank_role:q.bankRole,scope:{area:q.area,topic:q.topic,subtopic:q.subtopic,level:q.level},content_hash:hash,criteria};
  return {...d,...decideNativeDossier(d),g_focus_risk:a.g_focus_risk,teacher_status:'PENDING',empirical_status:'NOT_RUN'};
 });
 assert.ok(rows.every(r=>r.pending.join('')==='G'&&r.decision==='COMPLETE_CRITERIA'&&r.new_pass===0));
 return {authority:'NATIVE_DOSSIER_RECONCILIATION_NO_PASS',records:rows,summary:{study:rows.length,reused_exact:130,repaired_revalidated:20,verified_B:150,complete_A_F_H:150,hold_G:150,focused_G:rows.filter(r=>r.g_focus_risk).length,new_pass:0},publication_authorized:false};
}

// Pair-level decisions for the eleven explicit G risks, not a complete G
// adjudication. The bilateral screen is necessary but cannot settle these pairs.
const focusedStudyPairs=[
 ['basico-045',['estudio:intermedio-045','estudio:avanzado-045'],'DISTINCT_PAIR','Reconocer el modelo de una sola célula a partir de pared y plastidios no exige comparar dos tejidos ni evaluar una generalización.'],
 ['intermedio-008',['estudio:avanzado-009'],'DISTINCT_PAIR','Comparar dos trayectorias de crecimiento y descendencia frente a contrastar linaje celular marcado con un agente dependiente del hospedero; práctica de consolidación, no identidad del caso.'],
 ['intermedio-035',['estudio:avanzado-026','estudio:avanzado-030'],'HOLD_LEVEL_COMPARISON','La inhibición respiratoria con glucólisis conservada coincide con la decisión del caso 026; comprobar utilidad y progresión respecto de 026, no solo el balance adicional de 030.'],
 ['intermedio-045',['estudio:basico-045','estudio:avanzado-045'],'HOLD_LEVEL_COMPARISON','Los casos 045 intermedio y avanzado comparan hoja y reserva sin cloroplastos y corrigen la misma generalización; no se ha demostrado diferenciación suficiente entre niveles.'],
 ['avanzado-006',['simulacro:avanzado-001'],'HOLD_RESERVED_CONFLICT','Estudio proporciona explícitamente viabilidad e integridad durante toda la medición, precisamente el control que debe elegir el alumno en el estímulo reservado. No autorizar el par.'],
 ['avanzado-009',['estudio:intermedio-008'],'DISTINCT_PAIR','La marca de membrana, organización de hijas y agente Y introducen evidencia de linaje y contraste con dependencia hospedera no presentes en las dos trayectorias de Estudio intermedio.'],
 ['avanzado-020',['simulacro:intermedio-002'],'HOLD_RESERVED_CONFLICT','Los dos casos usan tres registros, tamaño discordante y nucleoide/envoltura como regla para formar grupos; cambiar el grupo mayoritario no demuestra independencia del estímulo reservado.'],
 ['avanzado-030',['simulacro:avanzado-004'],'HOLD_RESERVED_CONFLICT','Ambos casos dan aportes respiratorios y restantes antes/después, con otras vías constantes; Estudio reproduce el modelo de balance reservado aunque cambien valores y tejido.'],
 ['avanzado-037',['estudio:avanzado-043'],'DISTINCT_PAIR','Dos tejidos responden a inhibición y solo uno conserva fijación; la decisión es una propiedad fisiológica compartida. El caso 043 refuta una regla taxonómica mediante un contraejemplo vegetal.'],
 ['avanzado-043',['estudio:avanzado-037'],'DISTINCT_PAIR','El informe de exclusividad animal es la hipótesis que se debe refutar; el caso 037 exige integrar el control comparado de dos tejidos. No son el mismo estímulo ni decisión.'],
 ['avanzado-045',['estudio:intermedio-045'],'HOLD_LEVEL_COMPARISON','La afirmación de pérdida de origen vegetal y la generalización de cloroplastos universales se resuelven con el mismo contraste hoja/reserva; verificar una aportación diferenciada antes de cerrar.']
];
export function reviewCellStudyFocusedG({read=reader,projection=projectCellRepairs()}={}){
 const review=reconcileCellStudyDossiers({read,projection});
 const h=JSON.parse(read(hPath));
 const study=new Map(review.records.map(r=>[r.id,r]));
 const exam=new Map(h.exam.records.map(r=>[r.id,r]));
 const rows=new Map(projection.rows.map(q=>[q.id,q]));
 const risks=new Set(review.records.filter(r=>r.g_focus_risk).map(r=>r.id));
 assert.equal(focusedStudyPairs.length,risks.size);
 const decisions=focusedStudyPairs.map(([suffix,comparators,decision,reason])=>{
  const id='adm-estudio-celula-'+suffix,d=study.get(id);
  assert.ok(risks.delete(id)&&d?.criteria.G.status==='PARTIAL','unobserved G risk '+id);
  const comparisons=comparators.map(ref=>{
   const [role,s]=ref.split(':'),otherId='adm-'+role+'-celula-'+s,q=rows.get(otherId);
   assert.ok(q&&q.bankRole===role&&otherId!==id,'missing G comparator '+otherId);
   const hash=digest(q);
   if(role==='estudio')assert.equal(hash,study.get(otherId)?.content_hash,'stale Study comparator '+otherId);
   else assert.equal(sha(JSON.stringify(q)),exam.get(otherId)?.visible_sha,'stale reserved comparator '+otherId);
   return {id:otherId,bank_role:role,content_hash:hash};
  });
  return {id,content_hash:d.content_hash,comparisons,decision,reason,scope:'FOCUSED_PAIRS_ONLY',screen_artifact:h.screen.artifact,semantic_status:'REVIEW',new_pass:0};
 });
 assert.equal(risks.size,0);
 return {authority:'FOCUSED_G_PAIR_REVIEW_NO_PASS',decisions,summary:{focused:decisions.length,distinct_pairs:decisions.filter(x=>x.decision==='DISTINCT_PAIR').length,held_reserved:decisions.filter(x=>x.decision==='HOLD_RESERVED_CONFLICT').length,held_levels:decisions.filter(x=>x.decision==='HOLD_LEVEL_COMPARISON').length,full_G_pending:review.records.length,new_pass:0}};
}

// R233: repair only the six held Study identities. Keep the historical
// projection and its executed A-F/H receipts untouched. New hashes need A-H.
const focusedRepairs=[
 ['intermedio-035','En células de una raíz mantenida sin luz se detecta ATP recién formado en mitocondrias y consumo de oxígeno en esas mismas estructuras. ¿Qué proceso explica conjuntamente las dos observaciones?', 'Respiración aerobia mitocondrial','La localización conjunta de producción de ATP y consumo de oxígeno en mitocondrias sustenta respiración aerobia; no se requiere iluminación.',[
 ['Fotosíntesis en cloroplastos','La muestra está sin luz y las señales se localizaron en mitocondrias, no cloroplastos.'],
 ['Traducción ribosomal','La traducción ensambla polipéptidos; no explica el consumo respiratorio de oxígeno asociado con producción de ATP.'],
 ['Transporte selectivo de membrana plasmática','La selectividad regula intercambio con el medio, no explica la producción de ATP localizada en mitocondrias.']],'Localizar función por dos observaciones simultáneas, sin inhibición ni balance de ATP.'],
 ['intermedio-045','Una afirmación de una ficha dice: «Todas las células de una planta contienen cloroplastos». ¿Cuál registro basta para refutarla?', 'Una célula de raíz de origen vegetal confirmado sin cloroplastos, verificado estructuralmente','Una sola célula vegetal comprobada sin cloroplastos contradice una afirmación universal; no se necesita comparar todos los tejidos.',[
 ['Una célula de hoja con cloroplastos funcionales','Es compatible con la afirmación y no constituye un contraejemplo.'],
 ['Una célula de epitelio animal sin cloroplastos','No pertenece al conjunto de células vegetales al que se refiere la afirmación.'],
 ['Una muestra de origen desconocido sin señal de un marcador de cloroplastos','No se confirma origen vegetal ni ausencia real de la estructura.']],'Seleccionar evidencia que refuta una afirmación universal, no clasificar un modelo ni interpretar dos tejidos.'],
 ['avanzado-006','Un sistema acelular de estudio contiene ARN viral que permanece intacto. Se comparan dos muestras con los demás componentes necesarios para la traducción y condiciones iguales: P incorpora aminoácidos a una proteína codificada por ese ARN cuando se añade una fracción de ribosomas celulares; Q, sin la fracción, no incorpora aminoácidos. No se investigó ensamblaje de partículas. ¿Qué conclusión se limita a la evidencia?', 'La síntesis de esa proteína depende de la maquinaria ribosomal añadida; no se demuestra multiplicación viral completa','La incorporación de aminoácidos ocurre solo al añadir ribosomas celulares con ARN viral conservado. El ensayo informa sobre traducción, no sobre ensamblaje de partículas.',[
 ['El ARN viral se divide como una célula y origina descendientes','No se observó división ni unidades celulares hijas.'],
 ['La ausencia de proteína en Q demuestra destrucción del ARN viral','El enunciado establece que el ARN permanece intacto.'],
 ['P demuestra producción de partículas virales completas','Solo se registró síntesis de proteína, no ensamblaje de partículas.']],'Separar traducción de multiplicación en evidencia acelular; no seleccionar ni revelar controles de viabilidad de cultivos infectados.'],
 ['avanzado-020','En una reconstrucción de una célula se marcan dos límites: X rodea todo el citoplasma y Y forma un compartimento cerrado alrededor de los cromosomas. Al retirar Y del dibujo, X y los ribosomas permanecen visibles. ¿Qué corrección debe hacerse si la leyenda afirma que ambos límites delimitan el genoma nuclear?', 'Solo Y delimita el compartimento nuclear; X delimita la célula completa','X es la frontera de la célula, mientras Y encierra los cromosomas. Suprimir Y de la representación no cambia la función de X ni demuestra ausencia real del núcleo.',[
 ['X delimita el núcleo y Y regula el intercambio con el exterior celular','Invierte los límites descritos.'],
 ['Los ribosomas reemplazan Y y forman la envoltura nuclear','Los ribosomas traducen proteínas; no constituyen una envoltura nuclear.'],
 ['Retirar Y de un dibujo demuestra que la célula real carece de núcleo','Omitir un elemento de una representación no es evidencia de ausencia en la célula.']],'Corregir relaciones espaciales y límites de una representación, sin comparar tamaños ni agrupar tres registros.'],
 ['avanzado-030','Dos cámaras contienen mitocondrias aisladas funcionales bajo condiciones idénticas con oxígeno, ADP y fosfato disponibles. P recibe un sustrato respiratorio utilizable y Q no recibe sustrato. Se confirma producción de ATP en P, pero no en Q. ¿Qué conclusión explica la diferencia sin extenderla a toda la célula?', 'El aporte respiratorio requiere sustrato utilizable además de oxígeno; el ensayo no mide otras fuentes celulares de ATP','El oxígeno está disponible en ambas cámaras; el sustrato es la condición diferenciadora. El resultado concierne a las mitocondrias aisladas y no determina el ATP de una célula completa.',[
 ['El oxígeno por sí solo garantiza producción de ATP en ambas cámaras','Q tiene oxígeno pero carece de sustrato y no produjo ATP medible.'],
 ['La diferencia demuestra que Q carece de mitocondrias','Ambas cámaras contienen mitocondrias funcionales.'],
 ['La ausencia de ATP en Q demuestra que toda célula sin ese sustrato carece de cualquier vía energética','No se estudiaron otras vías de una célula completa.']],'Inferir condición necesaria y límite de alcance en un ensayo de organelos; no calcular balance de aportes antes/después.'],
 ['avanzado-045','Un informe de anatomía vegetal estudia únicamente células maduras de un tejido de almacenamiento. La técnica distingue plastidios de reserva y cloroplastos con controles válidos; no observa cloroplastos en las células analizadas. El informe concluye que ninguna célula de esa planta posee cloroplastos. ¿Qué revisión es rigurosa?', 'Limitar la conclusión al tejido analizado y examinar otros tejidos antes de generalizar a toda la planta','Los controles permiten interpretar la ausencia en la muestra, pero la selección de un único tejido no representa todas las células de la planta.',[
 ['Aceptar la conclusión universal porque la técnica tuvo controles válidos','Validar la medición no elimina la limitación de muestreo.'],
 ['Declarar que el tejido dejó de ser vegetal por falta de cloroplastos','La presencia de cloroplastos no es universal en los tejidos vegetales.'],
 ['Afirmar que todos los plastidios de reserva son cloroplastos funcionales','La técnica distinguió ambas estructuras y no detectó cloroplastos en la muestra.']],'Evaluar alcance de una inferencia por muestreo con control válido, no seleccionar un contraejemplo observado.']
];
export function projectCellStudyFocusedRepairs({read=reader,projection=projectCellRepairs()}={}){
 const focused=reviewCellStudyFocusedG({read,projection});
 const holds=new Map(focused.decisions.filter(x=>x.decision!=='DISTINCT_PAIR').map(x=>[x.id,x]));
 assert.equal(holds.size,6);
 const specs=new Map(focusedRepairs.map(x=>['adm-estudio-celula-'+x[0],x]));
 assert.equal(specs.size,holds.size);
 const changes=[];
 const rows=projection.rows.map(q=>{
  const spec=specs.get(q.id);if(!spec)return q;
  const hold=holds.get(q.id);
  assert.ok(hold&&hold.content_hash===digest(q)&&q.bankRole==='estudio','invalid focused repair '+q.id);
  const [,prompt,answer,explanation,wrong,reason]=spec;
  const options=wrong.map(x=>x[0]);options.splice(q.correct,0,answer);
  const feedback=new Map(wrong);
  const next={...q,prompt,options,explanation,wrongExplanation:explanation,optionExplanations:Object.fromEntries(options.map((o,i)=>[i,o===answer?explanation:feedback.get(o)+' '+explanation])),bankVersion:q.bankVersion+1,variationClass:'REPAIRED_CANDIDATE'};
  assert.equal(new Set(options).size,4);assert.equal(options[q.correct],answer);
  assert.notEqual(digest(next),hold.content_hash);
  assert.equal(next.candidateOnly,true);assert.equal(next.semantic_status,'REVIEW');
  changes.push({id:q.id,bank_role:q.bankRole,predecessor_hash:hold.content_hash,content_hash:digest(next),reason,prior_decision:hold.decision,invalidated:[...'ABCDEFGH'],decision:'REVIEW',new_pass:0});
  return next;
 });
 assert.equal(changes.length,6);assert.equal(new Set(rows.map(q=>q.id)).size,168);
 return {authority:'FOCUSED_G_REPAIR_PROJECTION_NO_PASS',rows,changes,summary:{study:150,simulacro:18,changed:6,unchanged_study:144,unchanged_exam:18,full_G_pending:150,new_pass:0},publication_authorized:false};
}
