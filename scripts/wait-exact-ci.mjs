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

import {testRuntime} from './qa-module.mjs';
import {createHash} from 'node:crypto';
import {readFileSync,appendFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';

// Names include skip markers and multiplicity. Reviewed against main run
// 50080608064 + this test, with or without the two tests in PR 307.
// Unknown inventories always run the full suite, never update pins at runtime.
// 50100018121 → 50144463939 adds exactly three Idea principal checks,
// retaining all five skips. The successor adds one SAC regression test.
// 50158180451 (457 checks, consumed in Pages) → 50193071637 (460 checks):
// PR 318/319/320 add three reviewed checks and keep the five skips.
// 50193071637 (460 checks) → 50203443317 (461 checks): PR 321 adds one
// reviewed matrix check in tests/stem-adm-mechanisms.test.js, same five skips.
// 50203443317 (461 checks) → 50305024700 (473 checks): adds reviewed rank
// projection and observation checks (R207/R208 H, G and PC/PF) through fee1206,
// same five skips. Digest taken from the m0-verification artifact of run 50305024700.
// 50305024700 (473 checks) → 50328476870 (475 checks): adds reviewed rank E
// check (tests/adm-arithmetic-rank-e.test.js) through 26a664f, same five skips.
// Digest taken from the m0-verification artifact of run 50328476870 (checkout 26a664f).
// 50328476870 (475 checks) → 50338837850 (478 checks): adds exactly three reviewed
// F checks (F evidence structure, F inspector monotonic, F load score finite) in
// 05389dd, nothing removed, same five skips. Digest recomputed from the validate job
// log of run 50338837850 (job 155285662606) with the same parser; the same method
// reproduces the pinned digest of run 50328476870 exactly.
// 50338837850 (478 checks) → 50467497300 (482 checks): main merge 15464c33 adds
// the four reviewed rank C/D checks (tests/adm-arithmetic-rank-cd.test.js),
// nothing removed, same five skips. Digest recomputed from artifact 17301174048
// (m0-verification) with the same parser; it reproduces the 478-check pin exactly.
// Require exact multisets, including every skip marker, on the SAME tree.
const inventories=[
 "4ef2ca432102538e9b91768a4d1b4605a493888d27719eaa9faa59ef0e4b4630",
 "99f69893a1ea4a2dfd025d73a82c2a1e777aa7a2aeec475ae0d5806758afbc77",
 "bf88d760a7a2b28eea5c65c93dafaaf015d65515b3ceda891e601fb52b07c6c4","182cb9a541135962c75c6a9bc65db20569f233e6a86ed9b10b6daabaa805c26b",
 "beabc912e83328a6158e0aedb1eb664e52333582ae99fb81d3b01dd42f0c4da5",
 "7e87ca781873ce6e52f5b573f0672bb81700a47f5b8781d7c764bf38d4edf956",
 "e9000feb0e8e4b1ea447c3a28f2e7a30b08406a2a4418a826f6b120b41bf0332",
 "d3ecc7b44be70f3b071b63c7da6fe7be56fbd866e351f3e0fa548889fd6fb4d6",
 "475e001d6cd1ee4ff0cc35ce041c06dd907fb379aada67bd07197ddd49581f1f",
 "78d862f529c7041aae9bba0ce4b458dc2199894513257355e99784fe26aff625"];
const digest=b=>createHash('sha256').update(b).digest('hex');
// Reviewed against push 52195781818 and Pages 52197031739. The sole
// difference is a passing CI-only profile assertion. Require BOTH complete
// multisets, including multiplicity. Never erase or accept an extra skip.
export function coversPages(tests){
 const profile='STEM-14 PAA: current Play --uni profiles are consumed without granting PASS';
 const pin=rows=>digest(JSON.stringify([...rows].sort()));
 return pin(tests)==='4b7e1192f19324eb2481747bb81fb55503af4fe19040bc74c62abeed870f0699'&&
  tests.filter(t=>t===profile).length===1&&
  pin(tests.map(t=>t===profile?t+' # SKIP':t))==='c2161a9e6e0daa28cfb7963348dd419ad8d9e2006da96083aa6464e3a7ec15f2';
}
export function compatibleM0(report,run,runtime,options={}){
 const allowed=options.inventories??inventories;
 const stages=['syntax','tests','coverage','quality','games','inventory','build'];
 if(!runtime||report?.ok!==true||report.module!=='M0'||report.gitSha!==runtime.checkout||
    run.head_sha!==runtime.checkout||run.event!=='push'||run.head_branch!=='main'||
    run.path!=='.github/workflows/deploy.yml'||run.conclusion!=='success'||run.status!=='completed'||
    run.head_repository?.full_name!=='c2melendez/academia-paa-phuma'||
    !Number.isSafeInteger(run.id)||run.id<1||!Number.isSafeInteger(run.run_attempt)||run.run_attempt<1||
    report.results?.length!==stages.length||!stages.every((s,i)=>{
      const item=report.results[i];return item?.stage===s&&item.status==='PASS'&&item.exitCode===0;
    }))return false;
 const o=report.results[1].observation;
 return o?.repo===run.head_repository.full_name&&o.job==='validate'&&o.run===String(run.id)&&
  o.attempt===String(run.run_attempt)&&o.command==='npm test'&&isDeepStrictEqual(o.runtime,runtime)&&
  Array.isArray(o.tests)&&o.tests.every(x=>typeof x==='string')&&
  isDeepStrictEqual(o.omitted,o.tests.filter(s=>s.endsWith(' # SKIP')).map(s=>s.slice(0,-7)).sort())&&
  (options.inventories ? allowed.includes(digest(JSON.stringify([...o.tests].sort()))) :
   run.run_attempt===1&&coversPages(o.tests));
}

export function verifiedProducer(page,run){
 if(!Array.isArray(page?.jobs)||page.total_count!==page.jobs.length)return false;
 const matches=page.jobs.filter(j=>j.name==='validate');
 if(matches.length!==1)return false;
 const j=matches[0];
 return Number.isSafeInteger(j.id)&&j.id>0&&j.run_id===run.id&&j.run_attempt===run.run_attempt&&
  j.head_sha===run.head_sha&&j.status==='completed'&&j.conclusion==='success';
}

// Parse only the approved data member. Reject ambiguous fields at every
// depth before evaluating the TAP inventory or recording any reuse.
export function readM0Zip(archive,expected){
 if('sha256:'+digest(archive)!==expected)throw Error('M0 archive integrity mismatch');
 const raw=execFileSync('python3',['-c',`import io,json,sys,zipfile
def unique(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("ambiguous M0 key")
        result[key] = value
    return result
def reject(value):
    raise ValueError("non-finite M0 value")
def decode(raw):
    import math
    def finite(n):
        value = float(n)
        return value if math.isfinite(value) else reject(n)
    return json.loads(raw.decode("utf-8"), object_pairs_hook=unique,
                      parse_constant=reject, parse_float=finite)
with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())) as z:
    if z.namelist().count('qa-m0.json') != 1 or z.getinfo('qa-m0.json').file_size > 1000000:
        raise ValueError('unexpected M0 archive')
    raw = z.read('qa-m0.json')
    decode(raw)
    sys.stdout.buffer.write(raw)`],{input:archive,timeout:10000,stdio:'pipe'});
 return JSON.parse(raw);
}

function recoverM0(run){
 const env=process.env;
 if(env.GITHUB_EVENT_NAME!=='workflow_run'||env.GITHUB_JOB!=='build'||
    env.GITHUB_REPOSITORY!=='c2melendez/academia-paa-phuma')return false;
 let archive,artifact,runtime,job;
 const start=Date.now();
 try{
  const trigger=JSON.parse(readFileSync(env.GITHUB_EVENT_PATH,'utf8')).workflow_run;
  if(run.run_attempt!==1||trigger.event!=='push'||trigger.head_branch!=='main'||
     trigger.head_repository?.full_name!==env.GITHUB_REPOSITORY||trigger.id!==run.id||trigger.run_attempt!==run.run_attempt||trigger.head_sha!==run.head_sha||
     trigger.workflow_id!==run.workflow_id||trigger.conclusion!=='success')return false;
  runtime=testRuntime();
  if(!runtime||runtime.checkout!==run.head_sha)return false;
  const api=path=>execFileSync('gh',['api','repos/'+env.GITHUB_REPOSITORY+'/actions/'+path],
   {timeout:30000,maxBuffer:32*1024*1024});
  const jobs=JSON.parse(api('runs/'+run.id+'/attempts/'+run.run_attempt+'/jobs?per_page=100'));
  if(!verifiedProducer(jobs,run))return false;
  job=jobs.jobs.find(j=>j.name==='validate').id;
  const list=JSON.parse(api('runs/'+run.id+'/artifacts?name=m0-verification'));
  if(list.total_count!==1||list.artifacts?.length!==1)return false;
  artifact=list.artifacts[0];
  if(artifact.expired!==false||artifact.workflow_run?.head_branch!=='main'||artifact.name!=='m0-verification'||artifact.workflow_run?.id!==run.id||
    artifact.workflow_run.head_sha!==run.head_sha||!Number.isSafeInteger(artifact.id)||
    !/^sha256:[0-9a-f]{64}$/.test(artifact.digest))return false;
  archive=api('artifacts/'+artifact.id+'/zip');
 }catch{return false;}
 const report=readM0Zip(archive,artifact.digest);
 if(!compatibleM0(report,run,runtime))return false;
 console.log('STEM-09 M0 validate '+JSON.stringify({run:run.id,attempt:run.run_attempt,checkout:run.head_sha,
  job,json_contract:"UNIQUE_KEYS_FINITE_V1",elapsed_ms:Date.now()-start,producer_tests_ms:report.results[1].durationMs,
  artifact:artifact.id,digest:artifact.digest,tests:report.results[1].observation.tests.length}));
 return true;
}

async function main(){
 const [workflow,sha]=process.argv.slice(2);
 if(!workflow||!sha)throw Error('usage: node scripts/wait-exact-ci.mjs <workflow.yml> <sha>');
 const run=await waitExactCi({
  repository:process.env.GITHUB_REPOSITORY||'',
  workflow,
  sha,
  attempts:process.env.CI_WAIT_ATTEMPTS||30,
  intervalMs:process.env.CI_WAIT_INTERVAL_MS||10000
 });
 if(process.argv[4]==='--m0'&&recoverM0(run))appendFileSync(process.env.GITHUB_OUTPUT,'reuse_tests=true\n');
}

if(import.meta.url===`file://${process.argv[1]}`)main().catch(error=>{console.error(error.message);process.exitCode=1;});
