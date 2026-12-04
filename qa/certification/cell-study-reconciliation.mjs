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
 for(const [p,pin] of Object.entries(h.pins))assert.equal(blob(read(p)),pin,'stale H/G dependency '+p);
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
