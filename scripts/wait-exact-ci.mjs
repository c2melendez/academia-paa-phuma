import {execFileSync} from 'node:child_process';

const PENDING = new Set(['queued','in_progress','waiting','pending','requested']);

function positiveInteger(value,name,{max}={}){
 const parsed=Number(value);
 if(!Number.isSafeInteger(parsed)||parsed<1||(max&&parsed>max))throw Error(`${name} must be a positive integer${max?` <= ${max}`:''}`);
 return parsed;
}

function nonnegativeInteger(value,name,{max}={}){
 const parsed=Number(value);
 if(!Number.isSafeInteger(parsed)||parsed<0||(max&&parsed>max))throw Error(`${name} must be a nonnegative integer${max?` <= ${max}`:''}`);
 return parsed;
}

export function queryExactCi({repository,workflow,sha,execute=execFileSync}){
 if(!/^[^/]+\/[^/]+$/.test(repository))throw Error('GITHUB_REPOSITORY must be owner/repo');
 if(!/^[A-Za-z0-9._-]+\.ya?ml$/.test(workflow))throw Error('workflow must be a YAML filename');
 if(!/^[0-9a-f]{40}$/.test(sha))throw Error('release SHA must contain 40 lowercase hexadecimal characters');
 const endpoint=`repos/${repository}/actions/workflows/${workflow}/runs?event=push&branch=main&head_sha=${sha}&per_page=1`;
 const output=execute('gh',['api',endpoint,'--jq','.workflow_runs[0] // null'],{encoding:'utf8'}).trim();
 if(!output||output==='null')return null;
 const run=JSON.parse(output);
 if(!run||!Number.isSafeInteger(run.id)||run.id<=0||run.event!=='push'||run.head_branch!=='main'||run.head_repository?.full_name!==repository)throw Error('unexpected CI producer identity');
 return run;
}

export async function waitExactCi({
 repository,
 workflow,
 sha,
 attempts=30,
 intervalMs=10000,
 query=queryExactCi,
 pause=ms=>new Promise(resolve=>setTimeout(resolve,ms)),
 log=message=>process.stdout.write(`${message}\n`)
}){
 const boundedAttempts=positiveInteger(attempts,'attempts',{max:120});
 const boundedInterval=nonnegativeInteger(intervalMs,'intervalMs',{max:60000});
 for(let attempt=1;attempt<=boundedAttempts;attempt++){
  let run;
  try{run=await query({repository,workflow,sha});}
  catch(error){throw Error(`CI query failed closed: ${error.message}`);}
  if(run){
   if(run.head_sha!==sha)throw Error(`CI returned unexpected SHA ${run.head_sha||'UNKNOWN'}; expected ${sha}`);
   if(run.status==='completed'){
    if(run.conclusion==='success'){
     log(`Exact CI succeeded: ${workflow} run ${run.id||'UNKNOWN'} at ${sha}`);
     return run;
    }
    throw Error(`Exact CI completed with ${run.conclusion||'UNKNOWN'} for ${sha}`);
   }
   if(!PENDING.has(run.status))throw Error(`Exact CI has unsupported status ${run.status||'UNKNOWN'} for ${sha}`);
  }
  if(attempt===boundedAttempts)throw Error(`Timed out waiting for exact CI ${workflow} at ${sha} after ${boundedAttempts} attempts`);
  log(`Waiting for exact CI ${workflow} at ${sha} (${attempt}/${boundedAttempts})`);
  await pause(boundedInterval);
 }
 throw Error('unreachable CI wait state');
}

async function main(){
 const [workflow,sha]=process.argv.slice(2);
 if(!workflow||!sha)throw Error('usage: node scripts/wait-exact-ci.mjs <workflow.yml> <sha>');
 await waitExactCi({
  repository:process.env.GITHUB_REPOSITORY||'',
  workflow,
  sha,
  attempts:process.env.CI_WAIT_ATTEMPTS||30,
  intervalMs:process.env.CI_WAIT_INTERVAL_MS||10000
 });
}

if(import.meta.url===`file://${process.argv[1]}`)main().catch(error=>{console.error(error.message);process.exitCode=1;});
