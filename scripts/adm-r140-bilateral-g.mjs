import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {BANK} from '../data/questionBank.js';
import {operationsR128Candidates as candidates} from '../data/operationsR128Candidates.js';
import {candidateBank} from './phuma-pair-preventive-screen.mjs';
import {projectR116} from '../data/disciplinaryR116Successors.js';
import {canonicalPrompt,stimulusKey} from '../src/certification/identity.js';
import {taskHashes,expressionSignals} from './phuma-pair-r53-compare.mjs';
import {assembleFreshStudy,measureFiveSessions} from '../src/certification/freshExam.js';
import {digest,fingerprint} from '../qa/certification/incremental-index.mjs';
import {assessR128Operation} from '../qa/certification/operations-adjudication.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
export const EXPECTED_PLAY='0c56e69053c055ec2342971ea7691dae1a7ef5af';
export function fingerprintVisible(s){const raw=canonicalPrompt(s),t=raw.match(/[\p{L}\p{N}]+/gu)??[];return {...taskHashes(s),expression_signals:expressionSignals(s),grams:[...new Set(t.slice(1).map((x,i)=>sha(t[i]+' '+x)))]};}
const visible=q=>[q.prompt,q.passage,[q.passage,q.prompt].filter(Boolean).join(' '),...(q.options??[])].filter(s=>typeof s==='string'&&s.trim());
const simRows=(bank,kind)=>bank.map(q=>({id:q.id,kind,scope:q.area+'/'+q.subtopic,fields:[...new Set(visible(q))].map(fingerprintVisible)}));
function signals(a,rows,{lexical=false}={}){
 const exact=[],structural=[],near=[];
 for(const r of rows){
  let hit=false,shape=false,score=0;
  for(const x of a)for(const y of r.fields){
   if(x.task_sha256===y.task_sha256||x.expression_signals.some(v=>y.expression_signals.some(w=>w.exact===v.exact)))hit=true;
   if(x.structure_sha256===y.structure_sha256||x.expression_signals.some(v=>y.expression_signals.some(w=>w.structure===v.structure)))shape=true;
   if(lexical&&x.grams.length>=5&&y.grams.length>=5){const b=new Set(y.grams),n=x.grams.filter(v=>b.has(v)).length;score=Math.max(score,n/Math.max(1,x.grams.length+b.size-n));}
  }
  const ref={id:r.id,scope:r.scope,kind:r.kind};if(hit)exact.push(ref);if(shape)structural.push(ref);if(score>=.45)near.push({...ref,score:Math.round(score*10000)/10000});
 }
 return {exact,structural,near};
}
const families=['signos','prioridad','agrupacion','division','combinadas'];
const rationale={
 basico:['Contrastar magnitudes de signos opuestos','Interpretar resta orientada','Relacionar factores con grupos iguales','Reconstruir cociente exacto','Consolidar suma positiva'],
 intermedio:['Restar un entero negativo y añadir término','Resolver prioridad producto/suma','Resolver grupo completo y multiplicar','Evaluar división y producto de izquierda a derecha','Resolver producto y resta exterior'],
 avanzado:['Integrar factor negativo, diferencia y suma','Invertir signos al restar agrupación anidada','Comparar dos productos con agrupación','Coordinar división, producto y diferencia de productos','Coordinar dos productos, diferencia agrupada y término final']
};
function rng(){let n=483;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
export function adjudicateG(play){
 assert.equal(play.authority,'CURRENT_PLAY_FINGERPRINTS_ONLY');assert.equal(play.checkout,EXPECTED_PLAY);assert.equal(play.counts.math,450);assert.equal(play.counts.successors,15);
 assert.equal(new Set(play.records.filter(r=>r.scope==='MAT-ARIT-01'&&r.kind==='ACTIVE').map(r=>r.id)).size,450);
 assert.equal(candidates.length,150);assert.equal(new Set(candidates.map(stimulusKey)).size,150);
 const local=[...simRows(BANK,'ACTIVE'),...simRows(candidateBank(),'OTHER_CANDIDATE'),...simRows(projectR116(BANK).filter(q=>q.editorialRevision==='ADM-R116'),'PROJECTED_R116'),...simRows(candidates,'R128')];
 const math=play.records.filter(r=>r.scope==='MAT-ARIT-01');
 const distribution=[];
 for(const level of Object.keys(rationale)){
  const group=candidates.filter(q=>q.level===level);assert.equal(group.length,50);
  const designs=families.map(f=>group.filter(q=>q.familyId==='r128-'+f));
  assert.ok(designs.every(g=>g.length===10));
  const skeletons=designs.map(g=>new Set(g.map(q=>taskHashes(q.prompt).structure_sha256)));
  assert.ok(skeletons.every(s=>s.size===1));assert.equal(new Set(skeletons.map(s=>[...s][0])).size,5);
  const scope={area:'matematicas',topic:'Aritmética',subtopic:'Operaciones',level},m=measureFiveSessions(candidates,(b,h)=>assembleFreshStudy(b,scope,h,rng()));assert.equal(m.complete,true);assert.equal(m.distinct,50);
  for(const ids of m.forms)for(const f of families)assert.equal(ids.filter(id=>group.find(q=>q.id===id)?.familyId==='r128-'+f).length,2);
  distribution.push({level,forms:5,distinct:m.distinct,designs:5,per_family:10,per_session_family:2});
 }
 const records=candidates.map(q=>{
  const qh=digest(q),entry={content_hash:qh,check_hash:fingerprint(q)},a=assessR128Operation(q,entry);
  assert.ok(a&&[...'ABCDEF'].every(k=>a[k]?.status==='ASSESSED_SUFFICIENT'),q.id);
  const f=familyIndex(q.familyId),s=[fingerprintVisible(q.prompt)],own=signals(s,local.filter(r=>r.id!==q.id)),brother=signals(s,math);
  const blocked=own.exact.length>0||brother.exact.length>0;
  // The design rationale is bound to the verified visible grammar and this
  // exact candidate. A structural signal alone is not a v1.4 duplicate.
  return {id:q.id,content_hash:qh,level:q.level,family:q.familyId,variation:q.variationClass,local:own,bilateral:brother,G:{status:blocked?'SIGNAL_REVIEW':'ASSESSED_SUFFICIENT',score:blocked?null:3,reason:rationale[q.level][f]+'; '+q.prompt+'; cinco diseños pertinentes por nivel, diez variantes por diseño y dos por sesión verificados. '+(blocked?'Coincidencia exacta de estímulo o expresión exige adjudicación individual adicional.':'Sin coincidencia exacta en alcances locales y Play examinados; semejanza estructural admitida para consolidación. No equivale a autoría externa verificada.')},semantic_status:'REVIEW'};
 });
 const transfers=play.records.filter(r=>r.kind==='TRANSFER').map(t=>({id:t.id,scope:t.scope,content_hash:t.content_hash,local:signals(t.fields,play.records.filter(r=>r.scope===t.scope&&r.id!==t.id),{lexical:true}),bilateral:signals(t.fields,local,{lexical:true}),authority:'TRANSFER_SCREEN_NO_RDG_READY'}));
 assert.equal(transfers.length,7);
 return {authority:'INDIVIDUAL_G_ASSESSMENT_NO_PASS',play_checkout:play.checkout,play_counts:play.counts,sim_checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),distribution,records,transfers,new_pass:0};
}
function familyIndex(f){const i=families.indexOf(f.replace(/^r128-/,''));assert.ok(i>=0);return i;}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const result=adjudicateG(JSON.parse(readFileSync(process.argv[2],'utf8')));
 writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');
 for(const r of result.records)console.log('ADM_R140_G_ID '+JSON.stringify({id:r.id,hash:r.content_hash,status:r.G.status,local_exact:r.local.exact,bilateral_exact:r.bilateral.exact,local_structural:r.local.structural.length,bilateral_structural:r.bilateral.structural.length}));
 for(const t of result.transfers)console.log('ADM_R140_TRANSFER '+JSON.stringify(t));
 console.log('ADM_R140_SUMMARY '+JSON.stringify({ids:result.records.length,G_sufficient:result.records.filter(r=>r.G.status==='ASSESSED_SUFFICIENT').length,transfer_ids:result.transfers.length,distribution:result.distribution,play_counts:result.play_counts,new_pass:0}));
}
