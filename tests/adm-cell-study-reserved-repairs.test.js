import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {projectCellStudyRemainingPairs} from '../qa/certification/cell-study-remaining-pairs.mjs';
import {projectCellStudyReservedRepairs} from '../qa/certification/cell-study-reserved-repairs.mjs';
import {digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {decideNativeDossier} from '../qa/certification/native-dossier-gate.mjs';
const p=projectCellStudyReservedRepairs(),prior=projectCellStudyRemainingPairs();
test('R242 two Study replacements preserve all reserved and other identities',()=>{
 assert.deepEqual(p.summary,{study:150,exam:18,changed:2,unchanged_study:148,unchanged_exam:18,full_G_pending:150,new_pass:0});
 const changes=new Map(p.changes.map(c=>[c.id,c]));
 for(const q of prior.rows){const next=p.rows.find(x=>x.id===q.id),c=changes.get(q.id);if(!c){assert.deepEqual(next,q);continue;}assert.equal(c.predecessor_hash,digest(q));assert.equal(c.content_hash,digest(next));assert.equal(next.correct,q.correct);assert.equal(next.bankVersion,q.bankVersion+1);assert.deepEqual(c.invalidated,[...'ABCDEFGH']);assert.equal(c.reserved_peer.content_hash,digest(prior.rows.find(x=>x.id===c.reserved_peer.id)));}
 assert.equal(p.publication_authorized,false);
 assert.throws(()=>projectCellStudyReservedRepairs({projection:{...prior,rows:prior.rows.map((q,i)=>i===0?{...q,prompt:q.prompt+' alterado'}:q)}}),/stale R241 identity/);
});
const rules={'023':[/modificación química.*destino correcto en igual cantidad.*forma química anterior/,/entrega correcta no demuestra procesamiento químico normal/,'Normal destination does not imply normal chemical processing; the chemical observation directly distinguishes them.'],'010':[/A muestra partículas adheridas y ninguna señal interna; B muestra adhesión y señal interna.*No se midió síntesis/,/B aporta evidencia de ingreso.*ninguno demuestra.*partículas nuevas/,'Only B shows internal signal; neither record measures synthesis or assembly.']};
test('R242 separately assess two A-F dossiers, no G or H claim',()=>{
 const source='tests/adm-cell-study-reserved-repairs.test.js',source_sha256=createHash('sha256').update(readFileSync(source)).digest('hex');
 for(const c of p.changes){const q=p.rows.find(x=>x.id===c.id),r=rules[q.id.slice(-3)];assert.match(q.prompt,r[0]);assert.deepEqual(q.options.flatMap((o,i)=>r[1].test(o)?[i]:[]),[q.correct]);assert.equal(q.optionExplanations[q.correct],q.explanation);assert.ok(q.options.every((_,i)=>q.optionExplanations[i]?.length>30));
 const evidence=[{source_ref:source,source_sha256,content_hash:digest(q),check_hash:fingerprint(q),predecessor_hash:c.predecessor_hash,criteria_revision:'7.11',authority:'ASSISTED_REPAIR_REVIEW_NO_PASS'}];
 const full=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence,...extra}),partial=reason=>({status:'PARTIAL',score:null,reason,evidence});
 const criteria={A:full(q.objective+': '+c.reason),B:full(r[2],{oracle_status:'VERIFIED'}),C:full('Alternatives contradict observed conditions or confuse stages: '+r[2]),D:full('Explicit observations and a unique bounded conclusion: '+r[2]),E:full('Causal feedback distinguishes stages: '+r[2]),F:full('Multi-stage evidence and inference limit: '+c.reason),G:partial('New bilateral and semantic comparison required.'),H:partial('Four response paths pending.')};
 const d={id:q.id,bank_role:q.bankRole,content_hash:digest(q),criteria};const result={...d,...decideNativeDossier(d)};assert.deepEqual(result.pending,['G','H']);assert.equal(result.new_pass,0);console.log('ADM_CELL_R242_DOSSIER '+JSON.stringify(result));}
});
