import { execFileSync, spawnSync } from 'node:child_process';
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
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const result=checkSyntax();
 console.log('ADM_SYNTAX '+JSON.stringify({checked:result.checked,failed:result.failures.length}));
 for(const failure of result.failures)console.error(failure.path+'\n'+failure.error);
 if(!result.ok)process.exitCode=1;
}
