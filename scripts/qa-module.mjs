import { spawnSync,execFileSync } from 'node:child_process';
import { mkdirSync,writeFileSync,readFileSync,existsSync,lstatSync,realpathSync } from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,dirname} from 'node:path';
import {trackedJavaScript} from './check-syntax.mjs';
const stages=[
 ['syntax','npm',['run','check:syntax']],
 ['tests','npm',['test']],
 ['coverage','npm',['run','audit']],
 ['quality','npm',['run','audit:quality']],
 ['games','npm',['run','audit:games']],
 ['inventory','node',['scripts/m0-reconcile.mjs']],
 ['build','npm',['run','build']]
];
// Recognize complete, explicitly reviewed chains only. Preserve every tail
// command (including the current post-build Study projection) and order.
export function sharedBuildCommands(cwd=process.cwd()){
 try{
  const s=JSON.parse(readFileSync(resolve(cwd,'package.json'),'utf8')).scripts;
  const base='npm run check:syntax && npm run check:m1 && node scripts/build-current.mjs';
  if(s['check:syntax']!=='node scripts/check-syntax.mjs'||
     ['prebuild','postbuild','precheck:syntax','postcheck:syntax'].some(k=>Object.hasOwn(s,k)))return null;
  const calls=[['npm',['run','check:m1']],['node',['scripts/build-current.mjs']]];
  if(s.build===base)return calls;
  if(s.build===base+' && node scripts/publish-study-c09.mjs')return [...calls,['node',['scripts/publish-study-c09.mjs']]];
  return null;
 }catch{return null;}
}
// Only consolidate the exact known npm chain in this in-process M0 runner.
// Any uncertainty or changed source/configuration restores the original build.
export function syntaxFingerprint(cwd=process.cwd()){
 try{
  if(!sharedBuildCommands(cwd))return null;
  const paths=trackedJavaScript(cwd);
  if(!paths.length)return null;
  const configs=new Set(['package.json','.npmrc']);
  for(const p of paths){
   let dir=dirname(p);
   while(dir!=='.'&&dir!==dirname(dir)){
    configs.add(dir+'/package.json');dir=dirname(dir);
   }
  }
  // Include package type, npm configuration, executable, and inherited environment.
  // Hash only in memory; never publish environment values or source content.
  const files=[...new Set([...paths,...configs])].sort().map(p=>{
   const abs=resolve(cwd,p);
   if(!existsSync(abs)){
    if(paths.includes(p))throw Error('tracked file absent');
    return [p,null];
   }
   if(lstatSync(abs).isSymbolicLink()||realpathSync(abs)!==abs)throw Error('ambiguous path');
   return [p,createHash('sha256').update(readFileSync(abs)).digest('hex')];
  });
  return createHash('sha256').update(JSON.stringify({cwd:realpathSync(cwd),node:process.execPath,
    version:process.version,env:Object.entries(process.env).sort(),files})).digest('hex');
 }catch{return null;}
}

// STEM-09: compare only the exact native npm test obligation. The checkout
// tree includes test code, fixtures, oracles and both workflow definitions.
export function testRuntime(){
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
 if(!process.env.ImageOS||!process.env.ImageVersion||process.env.NODE_OPTIONS||
    process.env.NODE_PATH||git('status','--porcelain','--untracked-files=normal'))return null;
 return {checkout:git('rev-parse','HEAD'),tree:git('rev-parse','HEAD^{tree}'),
  platform:process.platform,arch:process.arch,image:process.env.ImageOS,version:process.env.ImageVersion,
  node:process.version,npm:execFileSync('npm',['--version'],{encoding:'utf8'}).trim()};
}
export function testObservation(runtime,stdout,env=process.env){
 if(!runtime||env.GITHUB_EVENT_NAME!=='push'||env.GITHUB_REF!=='refs/heads/main'||
    runtime.checkout!==env.GITHUB_SHA||env.GITHUB_JOB!=='validate')return null;
 const text=String(stdout),rows=[...text.matchAll(/^ok (\d+) - (.+)$/gm)];
 const count=key=>{const hits=text.split('\n').filter(s=>s.startsWith('# '+key+' '));
  return hits.length===1?Number(hits[0].split(' ')[2]):NaN;};
 if(!rows.length||count('tests')!==rows.length||count('pass')+count('skipped')!==rows.length||
    ['fail','todo','cancelled'].some(k=>count(k)!==0)||rows.some((r,i)=>Number(r[1])!==i+1))return null;
 const tests=rows.map(r=>r[2]);
 const omitted=tests.filter(s=>s.endsWith(' # SKIP')).map(s=>s.slice(0,-7)).sort();
 if(omitted.length!==count('skipped'))return null;
 return {runtime,repo:env.GITHUB_REPOSITORY,run:env.GITHUB_RUN_ID,attempt:env.GITHUB_RUN_ATTEMPT,
  job:env.GITHUB_JOB,command:'npm test',tests,omitted};
}

export function evaluate(results,required=stages.map(s=>s[0])){
 const by=new Map(results.map(x=>[x.stage,x]));
 return {ok:required.every(name=>by.get(name)?.status==='PASS'),missing:required.filter(name=>!by.has(name)),failed:required.filter(name=>by.has(name)&&by.get(name).status!=='PASS')};
}
export function run({module='M0',stagesToRun=stages,execute=(cmd,args)=>spawnSync(cmd,args,{encoding:'utf8',maxBuffer:20*1024*1024}),fingerprint=syntaxFingerprint}={}){
 const results=[];
 let syntaxBlocked=false,syntaxReceipt=null;
 const standard=module==='M0'&&stagesToRun===stages;
 const snapshot=()=>{try{const x=fingerprint();return typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)?x:null}catch{return null}};
 for(const [name,cmd,args] of stagesToRun){
  if(syntaxBlocked){results.push({stage:name,status:'NOT_RUN',exitCode:null,durationMs:0,error:'Blocked by failed syntax prerequisite'});continue;}
  const start=Date.now(),before=standard&&name==='syntax'?snapshot():null;
  const sharedPlan=standard&&name==='build'&&syntaxReceipt!==null&&snapshot()===syntaxReceipt?sharedBuildCommands():null;
  const shared=sharedPlan!==null;
  const calls=shared?sharedPlan:[[cmd,args]];
  let runtime=null;
  if(standard&&name==='tests'){try{runtime=testRuntime();}catch{/* fresh Pages tests */}}
  let r;
  for(const [command,argv] of calls){
   r=execute(command,argv);
   if(r.stdout)process.stdout.write(r.stdout);
   if(r.stderr)process.stderr.write(r.stderr);
   if(r.error||r.status!==0)break;
  }
  const status=r.error||r.status!==0?'FAIL':'PASS';
  results.push({stage:name,status,...(runtime&&status==='PASS'?{observation:testObservation(runtime,r.stdout)}:{}),exitCode:r.status??null,durationMs:Date.now()-start,error:r.error?.message||null,
   ...(shared?{sharedSyntaxFrom:'syntax',syntaxExecutions:1,buildCommands:calls}:name==='build'?{sharedSyntaxFrom:null}: {})});
  console.log('['+status+']',name,r.status??'spawn error');
  if(standard&&name==='syntax'&&status==='PASS'&&before!==null&&snapshot()===before)syntaxReceipt=before;
  if(name==='syntax'&&status==='FAIL')syntaxBlocked=true;
 }
 const gate=evaluate(results);
 return {module,generatedAt:new Date().toISOString(),gitSha:process.env.GITHUB_SHA||null,results,...gate};
}
if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href){
 const report=run({module:process.argv[2]||'M0'});
 mkdirSync('reports',{recursive:true});
 writeFileSync('reports/qa-'+report.module.toLowerCase()+'.json',JSON.stringify(report,null,2)+'\n');
 if(!report.ok)process.exitCode=1;
}
