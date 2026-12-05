import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {projectCellCompositionRepair,expectedAnswer} from '../qa/certification/cell-study-composition-repair.mjs';
import {projectCellStudyReservedRepairs} from '../qa/certification/cell-study-reserved-repairs.mjs';
import {digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {decideNativeDossier} from '../qa/certification/native-dossier-gate.mjs';
test('R249 preserves 167 payloads and independently evaluates the single successor A-F',()=>{
 const p=projectCellCompositionRepair(),old=projectCellStudyReservedRepairs(),c=p.changes[0],q=p.rows.find(q=>q.id===c.id);
 assert.deepEqual(p.summary,{study:150,exam:18,changed:1,unchanged_study:149,unchanged_exam:18,new_pass:0});
 for(const a of old.rows){const b=p.rows.find(q=>q.id===a.id);if(a.id!==c.id)assert.deepEqual(a,b);else{assert.equal(digest(a),c.predecessor_hash);assert.equal(digest(b),c.content_hash);assert.equal(a.correct,b.correct);}}
 assert.match(q.prompt,/material extracelular producido por ellas.*cada porción.*célula completa/);
 assert.deepEqual(q.options.flatMap((s,i)=>s===expectedAnswer?[i]:[]),[q.correct]);
 assert.ok(q.options.every((_,i)=>q.optionExplanations[i].length>30));
 assert.ok(!/tres organismos|seguimiento de descendientes/.test(q.prompt+' '+q.explanation));
 assert.throws(()=>projectCellCompositionRepair({projection:{...old,rows:old.rows.map(q=>q.id===c.id?{...q,prompt:q.prompt+' alterado'}:q)}}),/stale R249 identity/);
 const source='tests/adm-cell-study-composition-repair.test.js',ev={source_ref:source,source_sha256:createHash('sha256').update(readFileSync(source)).digest('hex'),content_hash:digest(q),check_hash:fingerprint(q),predecessor_hash:c.predecessor_hash,criteria_revision:'7.11'};
 const full=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[ev],...extra});
 const criteria={A:full('CE-01: alcance de teoría celular en un tejido observado.'),B:full('La matriz extracelular no constituye una unidad celular; la teoría celular no excluye componentes extracelulares.',{oracle_status:'VERIFIED'}),C:full('Distractores confunden componente, tejido vivo y organismo.'),D:full('El registro distingue explícitamente células delimitadas y material extracelular.'),E:full('Explicación causal por cada alternativa y límite de teoría celular.'),F:full('Intermedio: corregir una inferencia universal mediante observación, no solo nombrar una estructura.'),G:{status:'PARTIAL'},H:{status:'PARTIAL'}};
 const d={id:q.id,bank_role:q.bankRole,content_hash:digest(q),criteria},result={...d,...decideNativeDossier(d)};assert.deepEqual(result.pending,['G','H']);assert.equal(result.new_pass,0);
 console.log('ADM_CELL_R249_DOSSIER '+JSON.stringify(result));
});
