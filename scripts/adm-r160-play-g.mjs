
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {BANK} from '../data/questionBank.js';
import {candidateBank} from './phuma-pair-preventive-screen.mjs';
import {projectR116} from '../data/disciplinaryR116Successors.js';
import {activateReviewedR128,readActivation} from '../qa/certification/r128-admission.mjs';
import {assertBilateralInventory} from './adm-bilateral-inventory.mjs';
import {fingerprintVisible} from './adm-r140-bilateral-g.mjs';
const classificationRun=process.env.ADM_CLASSIFICATION_G==='1';
const EXPECTED_PLAY=classificationRun?'5b2c194de19528a0ec11686a9a2fcd09fa86405b':'9730515e434d8a53b9ec384d9ebf0837e1877bbc';
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const fields=q=>[q.prompt,q.passage,[q.passage,q.prompt].filter(Boolean).join(' '),...(q.options??[])].filter(x=>typeof x==='string'&&x.trim()).map(fingerprintVisible);
function collisions(a,bank){
 const exact=[],compound=[],structural=[];
 for(const r of bank){
  const direct=a.some(x=>r.fields.some(y=>x.task_sha256===y.task_sha256));
  const expr=a.some(x=>r.fields.some(y=>x.expression_signals.some(v=>v.kind==='COMPOUND_EXPRESSION'&&y.expression_signals.some(w=>w.exact===v.exact))));
  const shape=a.some(x=>r.fields.some(y=>x.structure_sha256===y.structure_sha256||x.expression_signals.some(v=>y.expression_signals.some(w=>w.structure===v.structure))));
  if(direct)exact.push(r.id);if(expr)compound.push(r.id);if(shape)structural.push(r.id);
 }
 return {exact,compound,structural};
}
const play=JSON.parse(readFileSync(process.argv[2]));
assert.equal(play.authority,'CURRENT_PLAY_FINGERPRINTS_ONLY');assert.equal(play.checkout,EXPECTED_PLAY);assert.equal(play.sessions,864);assert.equal(play.records.length,450);assert.equal(new Set(play.records.map(q=>q.id)).size,450);
assert.ok(play.records.every(q=>hex(q.hash)&&q.fields.length&&q.appearances>0&&q.max_family>0&&q.max_family<=3));
const live=[...BANK,...activateReviewedR128(readActivation()).map(r=>r.live)];
assertBilateralInventory(live,150);
const sim=[...live,...candidateBank(),...projectR116(BANK).filter(q=>q.editorialRevision==='ADM-R116')].map(q=>({id:q.id,fields:fields(q)}));
const pending=play.records.filter(q=>q.pending);assert.equal(pending.length,classificationRun?33:146);
const records=pending.map(q=>{
 const local=collisions(q.fields,[...play.records.filter(x=>x.id!==q.id),...play.reserved]),bilateral=collisions(q.fields,sim);
 const clean=[local,bilateral].every(x=>!x.exact.length&&!x.compound.length);
 let decisionEvidence=null;
 if(classificationRun&&q.mode==='clasificar'){
  const d=q.classification;
  assert.ok(d&&hex(d.signature)&&d.decision_count===3&&d.contextual.length===3&&new Set(d.contextual.map(x=>x.task_sha256)).size===3);
  const duplicate=play.records.filter(x=>x.id!==q.id&&x.classification?.signature===d.signature).map(x=>x.id);
  const localDecisions=collisions(d.contextual,[...play.records.filter(x=>x.id!==q.id).map(x=>({...x,fields:x.classification?.contextual??x.fields})),...play.reserved]);
  const bilateralDecisions=collisions(d.contextual,sim);
  // A shared subexpression can be legitimate, but remains REVIEW here until
  // a human/independent adjudication resolves the particular signal.
  const adequate=d.oracle_checked&&duplicate.length===0&&[localDecisions,bilateralDecisions].every(x=>x.exact.length===0&&x.compound.length===0);
  decisionEvidence={signature:d.signature,count:3,oracle_checked:d.oracle_checked,duplicate,local:localDecisions,bilateral:bilateralDecisions,adequate};
 }
 const sufficient=clean&&(q.mode!=='clasificar'||decisionEvidence?.adequate===true);
 const family=play.records.filter(x=>x.mode===q.mode&&x.level===q.level&&x.family===q.family).length,designs=new Set(play.records.filter(x=>x.mode===q.mode&&x.level===q.level).map(x=>x.family)).size;
 return {id:q.id,hash:q.hash,mode:q.mode,level:q.level,family:q.family,local,bilateral,appearances:q.appearances,max_family:q.max_family,cell_family:family,cell_designs:designs,...(classificationRun?{decisionEvidence}:{}),G:{status:sufficient?'ASSESSED_SUFFICIENT':'REVIEW',score:sufficient?3:null,reason:'7.10: diseño '+q.family+'; '+family+' variantes en la celda, '+designs+' diseños y máximo '+q.max_family+' por partida observada; consolidación de la operación y decisiones numéricas distintas. '+(clean?'Sin coincidencia exacta de tarea o expresión compuesta en alcances examinados.':'Señal de identidad exige adjudicación individual; no aprobar automáticamente.')+(q.mode==='clasificar'?(decisionEvidence?.adequate?' Tres decisiones visibles verificadas de forma independiente, firma de tarea y afirmaciones sin coincidencia material detectada.':' Clasificación exige contraste de decisiones por separado o resolución de señales. '):'')},semantic_status:'REVIEW'};
});
const out={authority:'INDIVIDUAL_G_ASSESSMENT_NO_PASS',play_checkout:play.checkout,sim_checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),live:live.length,reference_count:sim.length,records,new_pass:0};
writeFileSync(process.argv[3],JSON.stringify(out,null,2)+'\n');
for(const r of records)console.log((classificationRun?'ADM_R164_G_ID ':'ADM_R160_G_ID ')+JSON.stringify(r));
console.log((classificationRun?'ADM_R164_G ':'ADM_R160_G ')+JSON.stringify({ids:records.length,eligible:records.filter(r=>r.G.score===3).length,review:records.filter(r=>r.G.score===null).length,live:live.length,new_pass:0}));
