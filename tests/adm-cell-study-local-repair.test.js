import test from 'node:test';
import assert from 'node:assert/strict';
import {projectCellStudyFocusedRepairs} from '../qa/certification/cell-study-reconciliation.mjs';
import {projectCellStudyLocalRepair,reviewIntermediateLocalPairs} from '../qa/certification/cell-study-local-repair.mjs';
import {digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {decideNativeDossier} from '../qa/certification/native-dossier-gate.mjs';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const p=projectCellStudyLocalRepair(),old=projectCellStudyFocusedRepairs(),change=p.changes[0],q=p.rows.find(x=>x.id===change.id);
test('R238 replace only 035, preserve 031 and all reserved and unaffected content',()=>{
 assert.deepEqual(p.summary,{study:150,exam:18,changed:1,unchanged_study:149,unchanged_exam:18,new_pass:0});
 assert.equal(p.publication_authorized,false);
 for(const before of old.rows){const after=p.rows.find(x=>x.id===before.id);if(before.id!==q.id)assert.deepEqual(after,before);else{assert.equal(change.predecessor_hash,digest(before));assert.equal(change.content_hash,digest(after));assert.notEqual(digest(before),digest(after));assert.equal(after.bankVersion,before.bankVersion+1);assert.equal(after.correct,before.correct);assert.deepEqual(change.invalidated,[...'ABCDEFGH']);}}
 assert.equal(q.candidateOnly,true);assert.equal(q.semantic_status,'REVIEW');assert.equal(new Set(q.options).size,4);
});
test('R238 independently solve ATP supply versus production and record A-F only',()=>{
 assert.match(q.prompt,/mantienen su producción de ATP.*reduce la salida.*no dispone de una fuente compensatoria/);
 // Independent implication: a maintained source does not imply maintained
 // flux; lower delivery without compensation may limit a dependent sink.
 const matches=q.options.flatMap((o,i)=>/Puede disminuir la actividad citoplasmática aunque continúe la producción mitocondrial de ATP/.test(o)?[i]:[]);
 assert.deepEqual(matches,[q.correct]);assert.equal(q.optionExplanations[q.correct],q.explanation);
 assert.ok(q.options.every((_,i)=>q.optionExplanations[i]?.length>30));
 const ref='tests/adm-cell-study-local-repair.test.js';
 const evidence=[{source_ref:ref,source_sha256:createHash('sha256').update(readFileSync(ref)).digest('hex'),content_hash:digest(q),check_hash:fingerprint(q),predecessor_hash:change.predecessor_hash,criteria_revision:'7.11',authority:'ASSISTED_REPAIR_REVIEW_NO_PASS'}];
 const full=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence,...extra});
 const partial=reason=>({status:'PARTIAL',score:null,reason,evidence});
 const criteria={A:full('CE-03: relacionar función mitocondrial con disponibilidad energética para procesos celulares.'),B:full('La producción permanece; la entrega disminuye y no hay compensación. El proceso dependiente puede disminuir.',{oracle_status:'VERIFIED'}),C:full('Los distractores confunden producción con entrega, contradicen producción conservada o inventan compensación.'),D:full('El modelo explicita las condiciones y la dependencia; no requiere calcular cantidades ni asumir ausencia de glucólisis.'),E:full('Explica causalmente por qué mantener producción no garantiza suministro y descarta cada distractor.'),F:full('Predicción condicional en dos compartimentos, distinta de reconocer respiración; calibración cualitativa.'),G:partial('Nuevo contraste de la huella y adjudicación material integral.'),H:partial('Nueva observación de cuatro alternativas en navegador.')};
 const d={id:q.id,bank_role:q.bankRole,content_hash:digest(q),criteria};const result={...d,...decideNativeDossier(d)};
 assert.deepEqual(result.pending,['G','H']);assert.equal(result.new_pass,0);
 console.log('ADM_CELL_R238_REPAIR_DOSSIER '+JSON.stringify(result));
});
test('R238 material peer review does not pass held pairs or stale identities',()=>{
 const r=reviewIntermediateLocalPairs();assert.deepEqual(r.summary,{pairs:6,held_ids:12,full_G_pending:150,new_pass:0});
 assert.ok(r.decisions.every(x=>x.decision==='HOLD_LOCAL_MATERIAL'&&x.new_pass===0));
 assert.throws(()=>reviewIntermediateLocalPairs({projection:{...p,rows:p.rows.map(x=>x.id===q.id?{...x,prompt:x.prompt+' alterado'}:x)}}),/stale local peer/);
 console.log('ADM_CELL_R238_LOCAL_PAIRS '+JSON.stringify(r));
});
