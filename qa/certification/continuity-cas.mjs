// STEM-06: cross-process writer exclusion for the native continuity attempt.
// The shared state is the attempt stored in a JSON file of a Git branch. A claim
// is published only as a non-force push whose parent is the observed branch tip,
// so two independent processes (or runners) that observed the same tip cannot
// both succeed: the loser receives CAS_REJECTED and must re-read before retrying.
// It never force-pushes, never rewrites history and grants no PASS or admission.
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {validAttempt, claimWriter} from './production-batches.mjs';

const need=(v,m)=>{if(!v)throw Error(m)};
const SHA40=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const safePath=p=>typeof p==='string'&&p&&!p.startsWith('/')&&!p.includes('\\')&&p.split('/').every(x=>x&&x!=='.'&&x!=='..');
const safeRef=b=>typeof b==='string'&&/^[A-Za-z0-9._\/-]+$/.test(b)&&!b.includes('..')&&!b.startsWith('-')&&!b.endsWith('/');
const identity={
 GIT_AUTHOR_NAME:process.env.GIT_AUTHOR_NAME||'stem-continuity-cas',GIT_AUTHOR_EMAIL:process.env.GIT_AUTHOR_EMAIL||'stem-continuity-cas@invalid',
 GIT_COMMITTER_NAME:process.env.GIT_COMMITTER_NAME||'stem-continuity-cas',GIT_COMMITTER_EMAIL:process.env.GIT_COMMITTER_EMAIL||'stem-continuity-cas@invalid'};
const git=(cwd,args,{input,env}={})=>execFileSync('git',args,{cwd,input,encoding:'utf8',stdio:['pipe','pipe','pipe'],env:{...process.env,...identity,...env}}).replace(/\n$/,'');

// Reads the attempt exactly as published on the remote branch tip.
export function readSharedAttempt({cwd='.',remote='origin',branch,path,field='continuity_attempt'}={}){
 need(safeRef(branch)&&safePath(path)&&typeof field==='string'&&field,'invalid shared continuity location');
 git(cwd,['fetch','--quiet','--no-tags',remote,`+refs/heads/${branch}:refs/stem-cas/observed`]);
 const head=git(cwd,['rev-parse','--verify','refs/stem-cas/observed^{commit}']);
 const blob=git(cwd,['rev-parse','--verify',`${head}:${path}`]);
 const text=git(cwd,['cat-file','blob',blob]);
 const document=JSON.parse(text);
 need(document&&typeof document==='object'&&!Array.isArray(document),'invalid shared continuity document');
 need(Object.hasOwn(document,field),'shared continuity attempt missing');
 need(validAttempt(document[field]),'invalid shared continuity attempt');
 return {remote,branch,path,field,head,blob,text,document,attempt:document[field]};
}

const indentOf=text=>(/^\{\r?\n([ \t]+)"/.exec(text)||[])[1]||'  ';

// Publishes `text` at `path` as a single commit on top of `parent`; non-force push only.
export function publishCas({cwd='.',remote='origin',branch,path,parent,text,message}={}){
 need(safeRef(branch)&&safePath(path)&&SHA40(parent)&&typeof text==='string'&&typeof message==='string'&&message.trim(),'invalid CAS publication');
 const blob=git(cwd,['hash-object','-w','--stdin'],{input:text});
 const dir=mkdtempSync(join(tmpdir(),'stem-cas-'));
 try{
  const env={GIT_INDEX_FILE:join(dir,'index')};
  git(cwd,['read-tree',parent],{env});
  git(cwd,['update-index','--add','--cacheinfo',`100644,${blob},${path}`],{env});
  const tree=git(cwd,['write-tree'],{env});
  const commit=git(cwd,['commit-tree',tree,'-p',parent,'-m',message]);
  const push=spawnSync('git',['push','--porcelain',remote,`${commit}:refs/heads/${branch}`],{cwd,encoding:'utf8',env:{...process.env,...identity}});
  if(push.status===0)return {status:'PUBLISHED',head:commit,parent,blob};
  const out=(push.stdout||'')+(push.stderr||'');
  if(/\[rejected\]|non-fast-forward|fetch first|stale info|failed to update ref|cannot lock ref/i.test(out))
   return {status:'CAS_REJECTED',reason:'branch tip moved after observation',parent};
  throw Error('CAS push failed without a rejection verdict: '+out.trim().split('\n').slice(-3).join(' | '));
 }finally{rmSync(dir,{recursive:true,force:true})}
}

// Observe -> claim -> publish. `expectHead` pins the tip the writer actually worked on.
export function casClaimWriter({cwd='.',remote='origin',branch,path,field='continuity_attempt',expectHead,claim,message}={}){
 const observed=readSharedAttempt({cwd,remote,branch,path,field});
 if(expectHead!==undefined){
  need(SHA40(expectHead),'invalid expected head');
  if(observed.head!==expectHead)return {status:'CAS_REJECTED',reason:'branch tip differs from expected head',head:observed.head,expectHead};
 }
 const next=claimWriter(observed.attempt,{...claim,expectedVersion:observed.attempt.version});
 if(next===observed.attempt)return {status:'UNCHANGED',head:observed.head,version:next.version};
 const text=JSON.stringify({...observed.document,[field]:next},null,indentOf(observed.text))+'\n';
 const result=publishCas({cwd,remote,branch,path,parent:observed.head,text,
  message:message||`STEM-06 continuity: ${claim.writer} claims ${claim.scope} (v${observed.attempt.version}->v${next.version})`});
 return result.status==='PUBLISHED'?{...result,status:'CLAIMED',version:next.version,attempt:next}:{...result,head:observed.head};
}

function cli(argv){
 const args={ids:[],files:[]};
 for(let i=0;i<argv.length;i++){
  const k=argv[i],v=argv[i+1];
  need(k.startsWith('--')&&v!==undefined,'usage: claim --branch B --path P --scope S --writer W [--id X] [--file F] [--remote R] [--expect-head SHA]');
  i++;
  if(k==='--id')args.ids.push(v);else if(k==='--file')args.files.push(v);else args[k.slice(2)]=v;
 }
 return args;
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 const [command,...rest]=process.argv.slice(2);
 try{
  need(command==='claim','usage: node continuity-cas.mjs claim ...');
  const a=cli(rest);
  const r=casClaimWriter({remote:a.remote||'origin',branch:a.branch,path:a.path,expectHead:a['expect-head'],
   claim:{scope:a.scope,writer:a.writer,ids:a.ids,files:a.files}});
  console.log(JSON.stringify({status:r.status,head:r.head,version:r.version,reason:r.reason}));
  process.exit(r.status==='CAS_REJECTED'?3:0);
 }catch(e){console.log(JSON.stringify({status:'ERROR',error:e.message}));process.exit(1)}
}
