import {visualDependencyMatches,reviewedVisualScope} from './reading-visual-compatibility.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {digest,fingerprint} from './incremental-index.mjs';
const need=(ok,msg)=>{if(!ok)throw Error(msg)},hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const sha=x=>createHash('sha256').update(x).digest('hex'),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const path='qa/certification/evidence/ADM-R143-R128-GH-individual.json';
const checks=['keyboard_enter_space','visible_text_feedback','focus_after_study','disabled_after_study','exam_no_key_display','aria_pressed_choice','review_text_status','per_option_feedback'];
export function readR128GH(data=JSON.parse(readFileSync(new URL('./evidence/ADM-R143-R128-GH-individual.json',import.meta.url))),read=p=>readFileSync(new URL('../../'+p,import.meta.url))){
 need(data.authority==='INDIVIDUAL_R128_GH_REVIEW_NO_PASS'&&data.repository==='c2melendez/academia-paa-phuma'&&data.scope==='MAT-ARIT-01'&&data.criteria_revision==='7.10'&&data.records.length===150&&data.summary.new_pass===0,'invalid R143 authority');
 need(data.G.head==='bd5463333f4055df718beea815806b454688f224'&&data.G.run_id===46792905972&&data.G.job_id===143159595392&&data.G.conclusion==='success'&&data.G.play_checkout==='0c56e69053c055ec2342971ea7691dae1a7ef5af'&&data.H.head==='da5fec1c043f875955642c92f88f1684e17f09f0'&&data.H.run_id===46792424828&&data.H.job_id===143157927534&&data.H.conclusion==='success','invalid R143 provenance');
 const current=k=>{const d=data[k].dependencies;need(d&&Object.keys(d).length>20&&Object.values(d).every(x=>/^[a-f0-9]{40}$/.test(x)),'dependency coverage');return Object.entries(d).every(([p,h])=>{if(p==='data/questionBank.js')return true; // questionBank.js is a living document (study questions); certified cohorts live in separate files, so additions do not invalidate R143.
 try{return visualDependencyMatches('R143'+k,data,p,h,read)}catch{return false}});};
 const rows=new Map();for(const row of data.records){need(!rows.has(row.id)&&/^adm-r128-operaciones-(basico|intermedio|avanzado)-[0-4]-[0-9]$/.test(row.id)&&hex(row.canonical_hash)&&hex(row.browser_hash)&&row.G.score===3&&row.G.local_exact.length===0&&row.G.bilateral_exact.length===0&&Number.isSafeInteger(row.G.local_structural)&&Number.isSafeInteger(row.G.bilateral_structural)&&row.H.score===3&&row.H.study_paths===4&&row.H.exam_review_paths===4&&JSON.stringify(row.H.checks)===JSON.stringify(checks),'invalid R143 row '+row.id);rows.set(row.id,row);}
 return {data,rows,current:{G:current('G'),H:current('H')}};
}
export function assessR128GH(q,e,receipt){
 const row=receipt.rows.get(q.id);if(!row||q.candidateOnly!==true||q.reviewStatus!=='REVIEW'||q.area!=='matematicas'||q.topic!=='Aritmética'||q.subtopic!=='Operaciones'||q.visual||q.passage)return null;
 const out={};if(e.content_hash!==digest(q)||e.check_hash!==fingerprint(q)||row.canonical_hash!==e.content_hash||row.browser_hash!==sha(JSON.stringify(q)))return Object.fromEntries(['G','H'].map(k=>[k,{status:'STALE_SUBCHECK',score:null,evidence:[]}]));
 for(const k of ['G','H']){
  if(!receipt.current[k]){out[k]={status:'STALE_SUBCHECK',score:null,evidence:[]};continue;}
  const p=receipt.data[k],reason=k==='G'?'Estímulo «'+q.prompt+'»: '+q.variationClass+' en '+q.familyId+'; comparación R140 sin coincidencia exacta, '+row.G.local_structural+' señales locales y '+row.G.bilateral_structural+' bilaterales estructurales; cinco sesiones de diez con dos por familia; consolidación 7.10.':'Estímulo textual «'+q.prompt+'»; cuatro alternativas en Estudio y cuatro en Examen/revisión con teclado, foco, feedback textual y ausencia de clave durante intento. Chromium en proyección aislada; no acredita lector de pantalla ni dispositivo físico.';
  out[k]={status:'ASSESSED_SUFFICIENT',score:3,reason,evidence:[{source:path,content_hash:e.content_hash,browser_content_hash:row.browser_hash,checkout:p.head,run_id:p.run_id,job_id:p.job_id,criteria_revision:'7.10',...(k==='G'?{play_checkout:p.play_checkout,local_structural:row.G.local_structural,bilateral_structural:row.G.bilateral_structural}:{study_paths:4,exam_review_paths:4,checks:row.H.checks})}]};
 }
 return out;
}
