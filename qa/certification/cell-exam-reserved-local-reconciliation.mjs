// R248: resolve three obsolete local reserved-pair holds on exact current
// stimuli. A local distinction never substitutes for full external G.
import assert from 'node:assert/strict';
import {projectCellRepairs} from './cell-repaired-projection.mjs';
import {projectCellStudyReservedRepairs} from './cell-study-reserved-repairs.mjs';
import {digest} from './incremental-index.mjs';
import {resolveScopedIdentitySignals} from './native-dossier-gate.mjs';
import {stimulusKey} from '../../src/certification/identity.js';
const specs=[
 {exam:'intermedio-002',study:'avanzado-020',objective:'CE-02',exam_hash:'5ecd1ddba1cab0d3f914e51ca194738983607aaa1d2b2fdcaf313ee6cf82e0e5',
  examPrompt:/tres registros completos.*M, célula con ADN en nucleoide.*N, célula pequeña.*P, célula grande/,
  studyPrompt:/dos límites: X rodea todo el citoplasma.*Y forma un compartimento cerrado.*Al retirar Y del dibujo/,
  examAnswer:'M y P son procariotas; N es eucariota',studyAnswer:'Solo Y delimita el compartimento nuclear; X delimita la célula completa',
  reason:'El reservado agrupa tres organismos por la localización del ADN; Estudio corrige dos límites en la representación de una única célula. La relación envoltura/genoma es conocimiento común, pero el esquema no presenta los tres registros ni su agrupación.'},
 {exam:'avanzado-001',study:'avanzado-006',objective:'CE-01',exam_hash:'c0d4b93779970e9f2d77eca53f6df00ffb2c353fe182bfdff76902c64a3540bb',
  examPrompt:/dos cultivos infectados.*Qué comprobación adicional.*no simplemente a la destrucción de las células/,
  studyPrompt:/sistema acelular de estudio.*ARN viral.*fracción de ribosomas celulares.*No se investigó ensamblaje/,
  examAnswer:'Comprobar integridad y viabilidad comparables antes y durante la medición posterior al tratamiento',studyAnswer:'La síntesis de esa proteína depende de la maquinaria ribosomal añadida; no se demuestra multiplicación viral completa',
  reason:'El examen solicita escoger un control temporal de viabilidad de células infectadas; la práctica interpreta incorporación de aminoácidos en un sistema sin células. La dependencia de traducción es curricular y no aporta el control temporal reservado.'},
 {exam:'avanzado-004',study:'avanzado-030',objective:'CE-03',exam_hash:'d34609cda8d6926867039697912be72e6584b3009dfaea0c43e7dede5e1500b1',
  examPrompt:/60 unidades de ATP.*20 de otras vías.*25 unidades.*20 de las otras vías/,
  studyPrompt:/Dos cámaras contienen mitocondrias aisladas.*P recibe un sustrato respiratorio utilizable y Q no recibe sustrato/,
  examAnswer:'El ATP medido pasa de 80 a 45 unidades; la reducción se localiza en el aporte mitocondrial',studyAnswer:'El aporte respiratorio requiere sustrato utilizable además de oxígeno; el ensayo no mide otras fuentes celulares de ATP',
  reason:'El reservado integra dos aportes medidos antes/después (60+20 y 25+20) en hoja; Estudio compara presencia de sustrato con oxígeno constante en organelos aislados y no mide aportes de una célula completa. Se conserva la regla respiratoria sin reproducir el balance.'}
];
const eid=s=>'adm-simulacro-celula-'+s,sid=s=>'adm-estudio-celula-'+s;
function answer(q,expected){assert.deepEqual(q.options.flatMap((o,i)=>o===expected?[i]:[]),[q.correct],'changed decision '+q.id);}
export function reconcileCellReservedLocalHolds({projection=projectCellStudyReservedRepairs()}={}){
 const canonical=projectCellStudyReservedRepairs(),by=new Map(projection.rows.map(q=>[q.id,q])),old=new Map(projectCellRepairs().rows.map(q=>[q.id,q]));
 assert.equal(projection.rows.length,168);assert.equal(by.size,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale current identity '+q.id);
 return specs.map(s=>{
  const exam=by.get(eid(s.exam)),study=by.get(sid(s.study)),predecessor=old.get(study.id);
  assert.equal(exam.bankRole,'simulacro');assert.equal(study.bankRole,'estudio');
  assert.equal(exam.objective,s.objective);assert.equal(study.objective,s.objective);
  assert.equal(digest(exam),s.exam_hash);assert.equal(digest(old.get(exam.id)),s.exam_hash);
  assert.notEqual(digest(predecessor),digest(study),'old Study hold still current');
  assert.notEqual(stimulusKey(exam),stimulusKey(study));
  assert.match(exam.prompt,s.examPrompt);assert.match(study.prompt,s.studyPrompt);
  answer(exam,s.examAnswer);answer(study,s.studyAnswer);
  assert.ok(!study.options.includes(s.examAnswer),'reserved answer exposed');
  const d={decision:'DISTINCT_PEDAGOGICAL_STIMULUS',peer_id:study.id,item_hash:digest(exam),peer_hash:digest(study),reason:s.reason,evidence_ref:'qa/certification/cell-exam-reserved-local-reconciliation.mjs#reconcileCellReservedLocalHolds'};
  const gate=resolveScopedIdentitySignals({exact:[],compound:[],near:[study.id]},new Map([[study.id,d]]),{itemHash:digest(exam),peerHashes:new Map([[study.id,digest(study)]])});
  assert.equal(gate.hold,false);
  return {id:exam.id,content_hash:digest(exam),previous_peer_hash:digest(predecessor),...d,local_hold_resolved:true,full_G_pending:true,semantic_status:'REVIEW',new_pass:0};
 });
}
