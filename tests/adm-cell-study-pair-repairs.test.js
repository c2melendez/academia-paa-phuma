import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {projectCellStudyLocalRepair} from '../qa/certification/cell-study-local-repair.mjs';
import {projectCellStudyPairRepairs} from '../qa/certification/cell-study-pair-repairs.mjs';
import {digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {decideNativeDossier} from '../qa/certification/native-dossier-gate.mjs';
const p=projectCellStudyPairRepairs(),prior=projectCellStudyLocalRepair();
test('R239 six successors preserve every other Study and Exam payload and balance',()=>{
 assert.deepEqual(p.summary,{study:150,exam:18,changed:6,unchanged_study:144,unchanged_exam:18,full_G_pending:150,new_pass:0});
 const changes=new Map(p.changes.map(c=>[c.id,c]));
 for(const old of prior.rows){const q=p.rows.find(x=>x.id===old.id),c=changes.get(old.id);if(!c){assert.deepEqual(q,old);continue;}
 assert.equal(c.predecessor_hash,digest(old));assert.equal(c.content_hash,digest(q));assert.notEqual(digest(old),digest(q));assert.equal(q.correct,old.correct);assert.equal(q.bankVersion,old.bankVersion+1);assert.equal(q.objective,old.objective);assert.equal(q.candidateOnly,true);assert.deepEqual(c.invalidated,[...'ABCDEFGH']);}
});
const oracle={
 '005':{objective:'CE-01',stimulus:/12 células al inicio y 12 al final.*cuatro divisiones.*desaparición de cuatro/,choose:o=>/agregaron cuatro unidades netas.*pérdidas compensaron/.test(o),reason:'4*(2-1)-4=0; 12+0=12, despite four divisions.',difference:'Balance of formation and loss, not inference from final snapshot.'},
 '010':{objective:'CE-01',stimulus:/otro sin células.*marca de origen.*aparecen partículas con esa marca/,choose:o=>/Desplazamiento.*sin demostrar producción local/.test(o),reason:'Source mark + permeable passage + no host establishes arrival by transport, not local reproduction.',difference:'Spatial migration instead of temporal persistence.'},
 '015':{objective:'CE-02',stimulus:/envoltura nuclear intacta.*reduce la incorporación.*sin modificar esa organización/,choose:o=>/Conservar la clasificación eucariota.*organización nuclear/.test(o),reason:'A verified nuclear envelope remains; translation rate does not change organization.',difference:'Classification invariant under functional perturbation.'},
 '030':{objective:'CE-03',stimulus:/canal pasivo.*solo permite.*P, no al Q.*A, P está inicialmente solo fuera y Q solo dentro.*B se invierten/,choose:o=>/P entra en A y sale en B; Q no atraviesa/.test(o),reason:'P moves down its initial gradient in either direction; Q lacks a path.',difference:'Direction and selectivity under reversed gradients.'},
 '040':{objective:'CE-04',stimulus:/hoja de origen confirmado.*elimina su pared.*sin dañar su membrana.*cloroplastos/,choose:o=>/ausencia de pared es consecuencia de la preparación.*origen confirmado/.test(o),reason:'Removal of one trait during preparation does not change provenance; plastids remain.',difference:'Preparation artifact rather than classification by static traits.'},
 '050':{objective:'CE-03',stimulus:/A–B–C y A–C–B.*ribosomas funcionales.*disponibilidad igual/,choose:o=>/Igual número y tipos de aminoácidos, pero distinto orden/.test(o),reason:'Both strings have length 3 and equal multiset; the order differs.',difference:'Compare product sequence rather than amount of synthesis.'}
};
test('R239 separate A-F reasoning for all six successors, G and H pending',()=>{
 const source='tests/adm-cell-study-pair-repairs.test.js',source_sha256=createHash('sha256').update(readFileSync(source)).digest('hex');
 for(const c of p.changes){const q=p.rows.find(x=>x.id===c.id),rule=oracle[q.id.slice(-3)];
 assert.ok(rule);assert.equal(q.objective,rule.objective);assert.match(q.prompt,rule.stimulus);
 assert.deepEqual(q.options.flatMap((o,i)=>rule.choose(o)?[i]:[]),[q.correct]);
 assert.equal(q.optionExplanations[q.correct],q.explanation);assert.ok(q.options.every((o,i)=>q.optionExplanations[i]?.length>35));
 const evidence=[{source_ref:source,source_sha256,content_hash:digest(q),check_hash:fingerprint(q),predecessor_hash:c.predecessor_hash,criteria_revision:'7.11',authority:'ASSISTED_REPAIR_REVIEW_NO_PASS'}];
 const full=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence,...extra}),partial=reason=>({status:'PARTIAL',score:null,reason,evidence});
 const criteria={A:full(rule.objective+': '+rule.difference),B:full(rule.reason,{oracle_status:'VERIFIED'}),C:full('Three alternatives contradict an explicit condition or confuse the causal relation: '+rule.reason),D:full('Conditions and task are explicit; the correct inference is unique: '+rule.reason),E:full('Causal explanation and separate reason for each distractor: '+rule.reason),F:full('Applied conditional inference: '+rule.difference),G:partial('New material and visible comparison required.'),H:partial('Four response paths not yet reconciled.')};
 const d={id:q.id,bank_role:q.bankRole,content_hash:digest(q),criteria};const r={...d,...decideNativeDossier(d)};
 assert.deepEqual(r.pending,['G','H']);assert.equal(r.new_pass,0);console.log('ADM_CELL_R239_DOSSIER '+JSON.stringify(r));
 }
});
