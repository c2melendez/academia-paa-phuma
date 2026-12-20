// R249: one material reserved overlap, not a novelty quota. Preserve the
// entire exam and 149 other Study payloads; the successor needs new A-H.
import assert from 'node:assert/strict';
import {projectCellStudyReservedRepairs} from './cell-study-reserved-repairs.mjs';
import {digest} from './incremental-index.mjs';
import {stimulusKey} from '../../src/certification/identity.js';
const id='adm-estudio-celula-intermedio-004',peer='adm-simulacro-celula-intermedio-001';
export const expectedAnswer='El tejido contiene células y material extracelular; la teoría no afirma que cada componente del tejido sea una célula';
const explanation='La teoría celular identifica a las células como unidades estructurales y funcionales de los seres vivos. Un tejido también puede contener materiales extracelulares producidos por sus células. Esos materiales no son células completas.';
const wrong=[
 ['Cada porción de material extracelular constituye por sí sola una célula','El material extracelular descrito no presenta organización celular completa.'],
 ['El tejido deja de pertenecer a un ser vivo porque contiene material extracelular','La presencia de componentes extracelulares es compatible con un tejido vivo.'],
 ['Cada célula delimitada constituye necesariamente un organismo pluricelular completo','Una célula de un tejido no equivale al organismo completo.']
];
let _compositionCache;
export function projectCellCompositionRepair(_opts){
 const hasProjection = !!(_opts && _opts.projection !== undefined);
 if(!hasProjection && _compositionCache) return structuredClone(_compositionCache);
 const projection = hasProjection ? _opts.projection : projectCellStudyReservedRepairs();
 const canonical=projectCellStudyReservedRepairs(),by=new Map(projection.rows.map(q=>[q.id,q]));
 assert.equal(projection.rows.length,168);assert.equal(by.size,168);
 for(const q of canonical.rows)assert.equal(digest(by.get(q.id)),digest(q),'stale R249 identity '+q.id);
 const q=by.get(id),exam=by.get(peer);
 assert.equal(q.objective,'CE-01');assert.equal(q.bankRole,'estudio');assert.equal(q.level,'intermedio');
 assert.equal(exam.bankRole,'simulacro');assert.equal(digest(exam),'833ec36ae097f638076459e6c4121801e0d19455e6ade6c5f10aef0689e3a65f');
 assert.match(q.prompt,/cortes de tres organismos/);
 assert.match(q.explanation,/composición celular.*no demuestra el origen/);
 assert.match(exam.prompt,/cortes de tres organismos tomados al mismo tiempo/);
 const options=wrong.map(x=>x[0]);options.splice(q.correct,0,expectedAnswer);
 const feedback=new Map(wrong);
 const successor={...q,prompt:'En un corte de un tejido se distinguen células delimitadas y material extracelular producido por ellas. Un informe interpreta la teoría celular como la afirmación de que cada porción de ese tejido es una célula completa. ¿Qué corrección corresponde a lo observado?',options,explanation,wrongExplanation:explanation,optionExplanations:Object.fromEntries(options.map((o,i)=>[i,o===expectedAnswer?explanation:feedback.get(o)+' '+explanation])),bankVersion:q.bankVersion+1,variationClass:'REPAIRED_CANDIDATE'};
 assert.notEqual(stimulusKey(q),stimulusKey(successor));assert.equal(successor.candidateOnly,true);
 const rows=projection.rows.map(x=>x.id===id?successor:x),changes=[{id,predecessor_hash:digest(q),content_hash:digest(successor),reserved_peer:{id:peer,content_hash:digest(exam)},reason:'El predecesor repetía los tres cortes y anticipaba ambas conclusiones del reservado. El sucesor interpreta composición celular y material extracelular, no el linaje ni el caso de tres cortes.',invalidated:[...'ABCDEFGH'],decision:'REVIEW',new_pass:0}];
 const _result={authority:'CELL_COMPOSITION_SUCCESSOR_NO_PASS',rows,changes,summary:{study:150,exam:18,changed:1,unchanged_study:149,unchanged_exam:18,new_pass:0},publication_authorized:false};
 if(!hasProjection) _compositionCache=structuredClone(_result);
 return _result;
}
