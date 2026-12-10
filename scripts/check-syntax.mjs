import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';

// Syntax-only: do not execute or import checked modules. All tracked JS sources,
// data, tests, and certification scripts are included; no node_modules or build output.
export function trackedJavaScript(cwd=process.cwd()){
 const paths=execFileSync('git',['ls-files','-z','--','*.js','*.mjs','*.cjs'],{cwd,encoding:'utf8'});
 return [...new Set(paths.split('\0').filter(Boolean))].sort();
}
export function checkSyntax({cwd=process.cwd(),paths=trackedJavaScript(cwd),execute=spawnSync}={}){
 if(paths.length===0)throw Error('No tracked JavaScript files; syntax scope unavailable');
 const failures=[];
 for(const path of paths){
  const r=execute(process.execPath,['--check','--',path],{cwd,encoding:'utf8',timeout:15000});
  if(r.error||r.status!==0)failures.push({path,exitCode:r.status??null,error:r.error?.message||r.stderr||'Syntax check failed'});
 }
 return {checked:paths.length,failures,ok:failures.length===0};
}
// Independent syntax subprocesses only: same tracked files, command, cwd and
// timeout as the sequential gate. No module execution or cached result.
function executeAsync(cmd,args,options){
 return new Promise(resolve=>{
  execFile(cmd,args,options,(error,stdout,stderr)=>{
   const status=error?(Number.isInteger(error.code)?error.code:null):0;
   resolve({status,stdout,stderr,error:status===null?error:undefined});
  });
 });
}
export async function checkSyntaxBounded({cwd=process.cwd(),paths=trackedJavaScript(cwd),workers=Math.min(2,availableParallelism()),execute=executeAsync}={}){
 if(paths.length===0)throw Error('No tracked JavaScript files; syntax scope unavailable');
 if(!Number.isSafeInteger(workers)||workers<1||workers>2)throw Error('Invalid syntax worker limit');
 const failures=Array(paths.length),start=performance.now();
 let next=0,active=0,peak=0,completed=0;
 const run=async()=>{
  for(;;){
   const i=next++;
   if(i>=paths.length)return;
   const path=paths[i];active++;peak=Math.max(peak,active);
   let r;
   try{r=await execute(process.execPath,['--check','--',path],{cwd,encoding:'utf8',timeout:15000});}
   catch(error){r={status:null,error};}
   finally{active--;completed++;}
   if(!r||r.error||r.status!==0)failures[i]={path,exitCode:r?.status??null,error:r?.error?.message||r?.stderr||'Syntax check failed'};
  }
 };
 await Promise.all(Array.from({length:Math.min(workers,paths.length)},run));
 const errors=failures.filter(Boolean);
 return {checked:completed,failures:errors,ok:completed===paths.length&&errors.length===0,
  execution:{workers,peak_active:peak,elapsed_ms:Math.round(performance.now()-start)}};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const result=await checkSyntaxBounded();
 console.log('STEM_SYNTAX_EXECUTION '+JSON.stringify({checked:result.checked,...result.execution}));
 console.log('ADM_SYNTAX '+JSON.stringify({checked:result.checked,failed:result.failures.length}));
 for(const failure of result.failures)console.error(failure.path+'\n'+failure.error);
 if(!result.ok)process.exitCode=1;
}
