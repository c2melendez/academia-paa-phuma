// Explicit build projection, same source bank and UI as historical evidence.
// All approved semantic payloads are rechecked before any dist write.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {activateReviewedR128,readActivation} from '../qa/certification/r128-admission.mjs';
import {BANK} from '../data/questionBank.js';
import {stimulusKey} from '../src/certification/identity.js';
const replace=(s,from,to)=>{if(s.split(from).length!==2)throw Error('projection source drift '+from);return s.replace(from,to);};
export function publishR128(root='dist'){
 const rows=activateReviewedR128(readActivation()),path=root+'/data/questionBank.js';
 let source=readFileSync(path,'utf8');
 if(source!==readFileSync('data/questionBank.js','utf8'))throw Error('source copy mismatch');
 source=replace(source,'export const BANK=[','const PREDECESSOR_BANK=[');
 source=replace(source,'export function coverage(){','export const BANK=[...PREDECESSOR_BANK,...APPROVED_R128];\nexport function coverage(){');
 source=replace(source,'export function nextStudy({area,topic,subtopic,level,history=[]}){','export function nextStudy({area,topic,subtopic,level,history=[]}){\n if(area==="matematicas"&&topic==="Aritmética"&&subtopic==="Operaciones"){\n  const pool=APPROVED_R128.filter(q=>q.level===level),used=new Set(history),remaining=pool.filter(q=>!used.has(q.id));\n  const usedFamily=new Map();for(const q of pool)if(used.has(q.id))usedFamily.set(q.familyId,(usedFamily.get(q.familyId)||0)+1);\n  const min=Math.min(...remaining.map(q=>usedFamily.get(q.familyId)||0)),eligible=remaining.filter(q=>(usedFamily.get(q.familyId)||0)===min);\n  return {question:eligible.length?eligible[Math.floor(Math.random()*eligible.length)]:null,recycled:false,available:pool.length,exhausted:!eligible.length};\n }\n');
 // Exact reviewed payloads are written as data, never evaluated as code.
 writeFileSync(root+'/data/approvedR128.js','export const APPROVED_R128='+JSON.stringify(rows.map(r=>r.live),null,2)+';\n');
 writeFileSync(path,'import {APPROVED_R128} from "./approvedR128.js";\n'+source);
 // Actual UI reports exhaustion instead of silently recycling reviewed items.
 const ui=root+'/src/main.js';let main=readFileSync(ui,'utf8');
 main=replace(main,'study.q=pick.question;study.recycled=pick.recycled;','if(pick.exhausted)alert("Completaste los 50 reactivos inéditos de Operaciones de este nivel. No se reutilizarán automáticamente.");study.q=pick.question;study.recycled=pick.recycled;');
 writeFileSync(ui,main);
 const report={authority:'REVIEWED_ACTIVATION_BUILD_NO_SEMANTIC_PASS',source_inventory:BANK.length,live_inventory:BANK.length+rows.length,ids:rows.map(({id,reviewed_content_hash,live_content_hash})=>({id,reviewed_content_hash,live_content_hash})),new_pass:0};
 mkdirSync('reports',{recursive:true});writeFileSync('reports/adm-r146-live-projection.json',JSON.stringify(report,null,2)+'\n');
 console.log('ADM_R146_BUILD '+JSON.stringify({ids:rows.length,source:BANK.length,live:BANK.length+rows.length,new_pass:0}));
 return report;
}
