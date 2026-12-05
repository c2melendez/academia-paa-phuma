// Independent review of the six R233 successors. No generator key is used to
// choose the option; resolve the disciplinary proposition from the stimulus.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {projectCellStudyFocusedRepairs} from '../qa/certification/cell-study-reconciliation.mjs';
import {digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {decideNativeDossier} from '../qa/certification/native-dossier-gate.mjs';
const source='tests/adm-cell-study-focused-oracle.test.js';
const repairPath='../qa/certification/cell-study-reconciliation.mjs';
const pin='2b80a86aba9a112d817d5043b3c551dc9caa1bbb';
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const p=projectCellStudyFocusedRepairs();
const canonical=new Map(p.rows.map(q=>[q.id,digest(q)]));
// [objective, evidence in prompt, answer predicate, independent reason, distractor contrast, difficulty]
const cases={
 'intermedio-035':['CE-03',/ATP recién formado.*mitocondrias.*consumo de oxígeno/,s=>/^Respiración aerobia mitocondrial$/.test(s),'Coinciden síntesis de ATP y uso de oxígeno en el mismo organelo respiratorio.','Fotosíntesis usa luz; ribosomas fabrican proteínas; membrana regula intercambio.','Relacionar dos mediciones y su localización.'],
 'intermedio-045':['CE-04',/Todas las células.*refutarla/,s=>/raíz.*origen vegetal confirmado.*sin cloroplastos.*estructuralmente/.test(s),'Una instancia perteneciente al conjunto vegetal que carece del rasgo refuta el cuantificador universal.','Hoja positiva no refuta; epitelio no pertenece al conjunto; marcador sin identidad ni ausencia confirmadas no basta.','Aplicar el criterio de contraejemplo a cuatro registros.'],
 'avanzado-006':['CE-01',/ARN viral.*intacto.*demás componentes.*fracción de ribosomas.*no incorpora.*No se investigó ensamblaje/,s=>/depende de la maquinaria ribosomal.*no se demuestra multiplicación/.test(s),'Con el ARN conservado y los demás componentes iguales, añadir ribosomas permite traducción; el resultado no mide formación de nuevas partículas.','División, pérdida de ARN y partículas completas no se observaron.','Aislar variable experimental y distinguir proceso medido de inferencia no medida.'],
 'avanzado-020':['CE-02',/X rodea todo el citoplasma.*Y forma un compartimento cerrado alrededor de los cromosomas.*retirar Y del dibujo/,s=>/^Solo Y delimita el compartimento nuclear; X delimita la célula completa$/.test(s),'Por inclusión espacial, X delimita el citoplasma completo y Y rodea cromosomas; borrar una marca no cambia la organización real.','No invertir límites, sustituir envoltura por ribosomas ni confundir omisión gráfica con ausencia biológica.','Interpretar una representación parcial y corregir una afirmación espacial.'],
 'avanzado-030':['CE-03',/mitocondrias aisladas.*oxígeno, ADP y fosfato.*P recibe un sustrato.*Q no recibe sustrato.*ATP en P, pero no en Q/,s=>/requiere sustrato utilizable además de oxígeno.*no mide otras fuentes/.test(s),'La única variable comparada es el combustible respiratorio; sin él no se detecta ATP en estas mitocondrias. La glucólisis citosólica no forma parte de la preparación.','Oxígeno no basta; Q contiene organelos; no se evaluó ATP de toda una célula.','Aislar una condición y delimitar el alcance de la inferencia.'],
 'avanzado-045':['CE-04',/únicamente células maduras.*tejido de almacenamiento.*controles válidos.*ninguna célula/,s=>/Limitar la conclusión al tejido analizado.*examinar otros tejidos/.test(s),'Validez analítica no equivale a representatividad: una observación negativa en un tejido no permite afirmar ausencia en toda la planta.','No extrapolar por controles válidos ni inferir pérdida de origen o identidad de plastidios.','Evaluar validez de medición frente a alcance de muestreo.']
};
export function reviewFocusedSuccessors(rows=p.rows,reader=readFileSync){
 assert.equal(blob(reader(new URL(repairPath,import.meta.url))),pin,'stale focused repair source');
 assert.equal(rows.length,168);assert.equal(new Set(rows.map(q=>q.id)).size,168);
 for(const q of rows)assert.equal(digest(q),canonical.get(q.id),'changed focused payload '+q.id);
 const changes=new Map(p.changes.map(c=>[c.id,c]));
 return rows.filter(q=>changes.has(q.id)).map(q=>{
  const [objective,signal,answer,reason,contrast,depth]=cases[q.id.replace('adm-estudio-celula-','')];
  assert.equal(q.objective,objective);assert.match(q.prompt,signal);
  const matches=q.options.flatMap((s,i)=>answer(s)?[i]:[]);
  assert.equal(matches.length,1);assert.equal(matches[0],q.correct);
  assert.equal(q.optionExplanations[q.correct],q.explanation);
  assert.ok(q.options.every((_,i)=>q.optionExplanations[i]?.length>20));
  const evidence=[{source_ref:source,source_sha256:sha(reader(new URL('./adm-cell-study-focused-oracle.test.js',import.meta.url))),repair_blob:pin,content_hash:digest(q),check_hash:fingerprint(q),predecessor_hash:changes.get(q.id).predecessor_hash,criteria_revision:'7.11',authority:'ASSISTED_REPAIR_REVIEW_NO_PASS'}];
  const full=(reason,extra={})=>({status:'ASSESSED_SUFFICIENT',score:3,reason,evidence,...extra});
  const partial=reason=>({status:'PARTIAL',score:null,reason,evidence});
  const criteria={A:full(objective+': '+reason),B:full(reason,{oracle_status:'VERIFIED'}),C:full(contrast),D:full('Estímulo autosuficiente: '+reason),E:full(reason+' '+contrast),F:full(depth+' Calibración cualitativa.'),G:partial('Pendiente contraste vigente de la nueva huella con todos los bancos.'),H:partial('Pendiente navegador de la nueva huella.')};
  const d={id:q.id,bank_role:q.bankRole,scope:{area:q.area,topic:q.topic,subtopic:q.subtopic,level:q.level},content_hash:digest(q),criteria};
  return {...d,...decideNativeDossier(d)};
 });
}
test('R234 six successors: separate textual oracle, A-F and G/H holds',()=>{
 const rows=reviewFocusedSuccessors();assert.equal(rows.length,6);
 assert.ok(rows.every(r=>r.criteria.B.oracle_status==='VERIFIED'&&r.pending.join('')==='GH'&&r.new_pass===0));
 for(const r of rows)console.log('ADM_CELL_FOCUSED_SUCCESSOR_DOSSIER '+JSON.stringify(r));
});
test('R234 oracle rejects altered stimulus, key, feedback or source',()=>{
 const id=p.changes[0].id;
 for(const patch of [q=>({prompt:q.prompt+' alterado'}),q=>({correct:(q.correct+1)%4}),q=>({optionExplanations:{...q.optionExplanations,[q.correct]:'Alterada'}})])assert.throws(()=>reviewFocusedSuccessors(p.rows.map(q=>q.id===id?{...q,...patch(q)}:q)),/changed focused payload/);
 assert.throws(()=>reviewFocusedSuccessors(p.rows,()=>Buffer.from('changed')),/stale focused repair source/);
});
