// Extend the approved build projection without editing R128 source evidence.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {prepareProportions} from '../qa/certification/proportions-r183-admission.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import assert from 'node:assert/strict';
const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,'projection source drift '+a);return s.replace(a,b)};
export function publishProportions(root='dist'){
 const r=prepareProportions();
 assert.equal(r.authority,'NATIVE_ACTIVATION_PROPOSAL_NO_PASS');assert.equal(r.records.length,150);
 for(const row of r.records){assert.equal(row.pending.length,0);assert.equal(row.oracle_status,'VERIFIED');assert.equal(row.live_content_hash,digest(row.live));assert.ok(!row.live.candidateOnly&&!row.live.reviewStatus);assert.ok(Object.values(row.criteria).every(c=>c.score>=3));}
 const bank=root+'/data/questionBank.js',ui=root+'/src/main.js';
 let source=readFileSync(bank,'utf8');
 source=replace(source,'export const BANK=[...PREDECESSOR_BANK,...APPROVED_R128];','export const BANK=[...PREDECESSOR_BANK,...APPROVED_R128,...APPROVED_PROPORTIONS];');
 source=replace(source,'export function nextStudy({area,topic,subtopic,level,history=[]}){','export function nextStudy({area,topic,subtopic,level,history=[]}){\n if(area==="matematicas"&&topic==="Aritmética"&&subtopic==="Proporciones"){\n const pool=APPROVED_PROPORTIONS.filter(q=>q.level===level),used=new Set(history),remaining=pool.filter(q=>!used.has(q.id)),counts=new Map();\n for(const q of pool)if(used.has(q.id))counts.set(q.familyId,(counts.get(q.familyId)||0)+1);\n const min=Math.min(...remaining.map(q=>counts.get(q.familyId)||0)),eligible=remaining.filter(q=>(counts.get(q.familyId)||0)===min);\n return {question:eligible.length?eligible[Math.floor(Math.random()*eligible.length)]:null,recycled:false,available:pool.length,exhausted:!eligible.length};\n }\n');
 let main=readFileSync(ui,'utf8');
 main=replace(main,'alert("Completaste los 50 reactivos inéditos de Operaciones de este nivel. No se reutilizarán automáticamente.")','alert("Completaste los 50 reactivos inéditos de "+study.subtopic+" de este nivel. No se reutilizarán automáticamente.")');
 writeFileSync(root+'/data/approvedProportions.js','export const APPROVED_PROPORTIONS='+JSON.stringify(r.records.map(x=>x.live),null,2)+';\n');
 writeFileSync(bank,'import {APPROVED_PROPORTIONS} from "./approvedProportions.js";\n'+source);writeFileSync(ui,main);
 const report={authority:'REVIEWED_ACTIVATION_BUILD_NO_SEMANTIC_PASS',scope:'Proporciones',ids:r.records.map(({id,reviewed_content_hash,live_content_hash})=>({id,reviewed_content_hash,live_content_hash})),new_pass:0};
 mkdirSync('reports',{recursive:true});writeFileSync('reports/adm-r184-live-projection.json',JSON.stringify(report,null,2)+'\n');
 console.log('ADM_R184_BUILD '+JSON.stringify({ids:report.ids.length,new_pass:0}));return report;
}
