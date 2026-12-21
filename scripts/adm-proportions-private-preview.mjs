// Offline QA only. From the PAA root, pipe private items.jsonl to stdin and
// give one new .html path outside the worktree. Never invoke with real data in CI.
import {readFileSync,writeFileSync,realpathSync} from 'node:fs';
import {resolve,relative,dirname,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from '../qa/certification/incremental-index.mjs';
import {allocateExclusiveSubtopic} from '../src/certification/exclusiveSubtopic.js';
const root=realpathSync(fileURLToPath(new URL('../',import.meta.url)));
const read=path=>readFileSync(resolve(root,path),'utf8');
const roster='1175233c7a753743864562a70ccdf895456d0b96dd80298cddffd91cb6dcc0e8';
const check=value=>{if(!value)throw Error('Revisión privada de Proporciones inválida');};
export function privateRows(bytes){
 let items;
 try{items=String(bytes).trim().split(/\r?\n/).map(line=>JSON.parse(line).item);}
 catch{throw Error('Entrada privada ilegible');}
 const c=JSON.parse(read('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json'));
 const area=c.areas.find(x=>x.id==='matematicas');
 const quota=area.subtopics.find(x=>x.topic==='Aritmética'&&x.subtopic==='Proporciones');
 check(items.length===quota.total&&items.every(x=>x?.candidateOnly===true&&x.semantic_status==='REVIEW'));
 check(digest(items.map(q=>digest(q)).sort())===roster);
 return c.levels.flatMap(level=>{
  const group=items.filter(q=>q.level===level);
  const a=allocateExclusiveSubtopic(group,{...quota,area:area.id,level},{candidatePreview:true});
  check(!a.contractual&&a.distinct===quota.per_level&&group.length===a.distinct);
  return a.forms.flat().map(q=>({id:q.id,hash:digest(q),level,role:q.bankRole,subtopic:q.subtopic,
   objective:q.objective,prompt:q.prompt,options:q.options,correct:q.correct,explanation:q.explanation,
   optionExplanations:q.optionExplanations,candidate_only:true}));
 });
}
export function offlinePreview(bytes){
 const rows=privateRows(bytes);
 const ui=read('src/revision-docente.js');
 const start=ui.indexOf(' async function loadPublicReview()'),end=ui.indexOf(' function render(){',start);
 check(start>0&&end>start);
 // Reuse the native session, deferred review and local observations. No fetch,
 // public quotas override, service worker, history write or public payload.
 const init=[
  ' bundle={authority:"LOCAL_REVIEW_ONLY_NO_ADMISSION",rows:'+JSON.stringify(rows).replaceAll('<','\\u003c')+'};',
  ' scope.add(new Option("Proporciones","Proporciones"));scope.disabled=true;',
  ' role.value="simulacro";role.disabled=true;reviewMode.value="session";',
  ' status.textContent="24 candidatos privados · 8 por nivel. Las soluciones de la sesión se muestran al finalizar.";start.disabled=false;',
  ' reload.textContent="Reiniciar vista";reload.onclick=()=>{if(!observations.length||confirm("¿Descartar observaciones locales?"))location.reload()};'
 ].join('\n');
 const js=ui.slice(0,start)+init+'\n'+ui.slice(end);
 check(!js.includes('fetch(')&&!js.includes('</script'));
 const shell=read('src/revision-docente.html');
 const controls=shell.slice(shell.indexOf('<section class="panel">'),shell.indexOf('</main>'))
  .replace(/<p>Operaciones y Célula:[^<]*<\/p>/,'');
 check(controls.includes('id="review-mode"')&&controls.includes('id="answers"')&&!controls.includes('aún no disponible'));
 return '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; form-action \'none\'; base-uri \'none\'">'+
  '<title>Proporciones · Simulacro privado</title><style>'+read('src/style.css')+
  'main{max-width:880px;margin:auto;padding:18px}select,textarea{max-width:100%}#identity{overflow-wrap:anywhere}#answers section{padding:12px 0;border-bottom:1px solid #ccc}textarea{display:block;width:100%;margin:8px 0}button{margin:4px} [hidden]{display:none!important}</style>'+
  '<main><b>ADM · VALIDACIÓN INTERNA</b><h1>Proporciones</h1><p>Simulacro privado en revisión. Este archivo contiene soluciones. Consérvalo fuera de sitios públicos. La inspección por ID permite comprobar cada opción. La sesión de ocho preguntas no habilita el examen completo.</p>'+
  controls+'</main><script type="module">'+js+'</script></html>';
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 check(!process.env.CI&&!process.env.GITHUB_ACTIONS&&process.argv.length===3);
 const target=resolve(process.argv[2]),dir=relative(root,realpathSync(dirname(target)));
 check(target.endsWith('.html')&&(dir==='..'||dir.startsWith('../')||dir.startsWith('..\\')||isAbsolute(dir)));
 writeFileSync(target,offlinePreview(readFileSync(0)),{flag:'wx',mode:0o600});
}
