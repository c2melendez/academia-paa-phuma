// Add only exact, adjudicated Célula Study payloads to the Pages artifact.
// Keep the shared legacy bank and the contractual exam bank out of this path.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { prepareCellStudyPublicationBatch } from '../qa/certification/cell-study-publication-preflight.mjs';
import { projectCellV111DistractorRepairs } from '../qa/certification/cell-v111-distractor-repairs.mjs';
import { digest } from '../qa/certification/incremental-index.mjs';
import { stimulusKey } from '../src/certification/identity.js';

function replaceOnce(source, anchor, replacement) {
 assert.equal(source.split(anchor).length, 2, 'Cell Study projection source drift: '+anchor);
 return source.replace(anchor, () => replacement);
}

export async function publishCellStudyPages(scaleRoot, root='dist') {
 const decision=prepareCellStudyPublicationBatch({scaleRoot});
 assert.ok(decision.ready.length > 0);
 const current=new Map(projectCellV111DistractorRepairs().rows.map(item=>[item.id,item]));
 const bankPath=join(root,'data/questionBank.js');
 const mainPath=join(root,'src/main.js');
 const out=join(root,'data/cellStudyPublished.js');
 assert.ok(!existsSync(out),'Cell Study projection already present');
 const distImport=path=>import(pathToFileURL(resolve(root,'data',path)).href);
 const [{BANK},{OPERATIONS_STUDY_PUBLISHED},{EXCLUSIVE_BANK}]=await Promise.all([
  distImport('questionBank.js'),distImport('operationsStudyPublished.js'),distImport('contractualPublished.js'),
 ]);
 const other=[...BANK,...OPERATIONS_STUDY_PUBLISHED,...EXCLUSIVE_BANK];
 const ids=new Set(other.map(q=>q.id)),stimuli=new Set(other.map(stimulusKey));
 const items=decision.ready.map(record=>{
  const source=current.get(record.id);
  assert.equal(digest(source),record.reviewed_content_hash,'candidate changed after adjudication');
  const {candidateOnly,reviewStatus,semantic_status,...item}=source;
  assert.equal(item.bankRole,'estudio');
  const stimulus=stimulusKey(item);
  assert.ok(!ids.has(item.id)&&!stimuli.has(stimulus),'Cell Study identity collision '+item.id);
  ids.add(item.id);
  stimuli.add(stimulus);
  return item;
 });

 const scope='area==="naturales"&&topic==="Biología"&&subtopic==="Célula"';
 const anchor='export function nextStudy({area,topic,subtopic,level,history=[]}){';
 const bankSource='import {CELL_STUDY_PUBLISHED} from "./cellStudyPublished.js";\n'+replaceOnce(readFileSync(bankPath,'utf8'),anchor,
  `export function cellStudyAvailability({area,topic,subtopic,level},history=[]){
 if(!(${scope}))return null;
 const seen=new Set(history);
 return CELL_STUDY_PUBLISHED.filter(item=>item.level===level&&!seen.has(item.id));
}
${anchor}
 const cell=cellStudyAvailability({area,topic,subtopic,level},history);
 if(cell){
  return {question:cell.length?cell[Math.floor(Math.random()*cell.length)]:null,recycled:false,available:cell.length,exhausted:!cell.length};
 }
`);
 let main=replaceOnce(readFileSync(mainPath,'utf8'),'nextStudy,validateBank','nextStudy,validateBank,cellStudyAvailability');
 main=replaceOnce(main,';const count=BANK.filter',';const cellAvailable=cellStudyAvailability(study,state.studySeen);const count=cellAvailable?.length??BANK.filter');
 main=replaceOnce(main,'📚 ${count} preguntas disponibles para esta combinación. Las no contestadas tendrán prioridad.',
  '${cellAvailable ? (count ? `📚 ${count} preguntas inéditas de Célula disponibles en esta publicación parcial.` : "No hay más preguntas inéditas de Célula disponibles en este nivel.") : `📚 ${count} preguntas disponibles para esta combinación. Las no contestadas tendrán prioridad.`}');
 main=replaceOnce(main,'if(pick.exhausted)alert(',
  'if(pick.exhausted&&cellStudyAvailability(study,state.studySeen)===null)alert(');

 writeFileSync(out,'export const CELL_STUDY_PUBLISHED='+JSON.stringify(items,null,2)+';\n');
 writeFileSync(bankPath,bankSource);
 writeFileSync(mainPath,main);
 const rows=items.map((item,i)=>({id:item.id,level:item.level,reviewed_content_hash:decision.ready[i].reviewed_content_hash,content_hash:digest(item)}));
 console.log('ADM_CELL_STUDY_PAGES '+JSON.stringify({repaso_checkout:decision.repaso_checkout,rows,held:decision.held.map(item=>item.id),new_pass:0}));
 return rows;
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)
 await publishCellStudyPages(process.argv[2]);
