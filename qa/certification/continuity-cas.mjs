// STEM-06: cross-process writer exclusion for the native continuity attempt.
// The shared state is the attempt stored in a JSON file of a Git branch. A claim
// is published only as a non-force push whose parent is the observed branch tip,
// so two independent processes (or runners) that observed the same tip cannot
// both succeed: the loser receives CAS_REJECTED and must re-read before retrying.
// It never force-pushes, never rewrites history and grants no PASS or admission.
import {execFileSync, spawnSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
import {createHash} from 'node:crypto';
import {mkdtempSync, rmSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {currentContinuityCursor} from './current-continuity-cursor.mjs';
import {validAttempt, claimWriter} from './production-batches.mjs';

const need=(v,m)=>{if(!v)throw Error(m)};
const SHA40=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const safePath=p=>typeof p==='string'&&p&&!p.startsWith('/')&&!p.includes('\\')&&p.split('/').every(x=>x&&x!=='.'&&x!=='..');
const safeRef=b=>typeof b==='string'&&/^[A-Za-z0-9._\/-]+$/.test(b)&&!b.includes('..')&&!b.startsWith('-')&&!b.endsWith('/');
const identity={
 GIT_AUTHOR_NAME:process.env.GIT_AUTHOR_NAME||'stem-continuity-cas',GIT_AUTHOR_EMAIL:process.env.GIT_AUTHOR_EMAIL||'stem-continuity-cas@invalid',
 GIT_COMMITTER_NAME:process.env.GIT_COMMITTER_NAME||'stem-continuity-cas',GIT_COMMITTER_EMAIL:process.env.GIT_COMMITTER_EMAIL||'stem-continuity-cas@invalid'};
const git=(cwd,args,{input,env,maxBuffer}={})=>execFileSync('git',args,{cwd,input,maxBuffer,encoding:'utf8',stdio:['pipe','pipe','pipe'],env:{...process.env,...identity,...env}}).replace(/\n$/,'');

// Reads the attempt exactly as published on the remote branch tip.
export function readSharedAttempt({cwd='.',remote='origin',branch,path,field='continuity_attempt'}={}){
 need(safeRef(branch)&&safePath(path)&&typeof field==='string'&&field,'invalid shared continuity location');
 git(cwd,['fetch','--quiet','--no-tags',remote,`+refs/heads/${branch}:refs/stem-cas/observed`]);
 const head=git(cwd,['rev-parse','--verify','refs/stem-cas/observed^{commit}']);
 const blob=git(cwd,['rev-parse','--verify',`${head}:${path}`]);
 // Native M0 continuity exceeds the default 1 MiB child-process limit.
 const maxBuffer=32*1024*1024;
 need(Number(git(cwd,['cat-file','-s',blob]))<=maxBuffer,'shared continuity exceeds read budget');
 const text=git(cwd,['cat-file','blob',blob],{maxBuffer});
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

// Explicit writer only. CI readers never invoke this operation. Bind each
// requested ID to the native cursor and the exact observed branch parent.
export function claimCurrentBatch({cwd='.',remote='origin',branch,expectHead,checkout,writer,ids,files=[]}={}){
 need(SHA40(expectHead)&&SHA40(checkout)&&Array.isArray(ids)&&ids.length>0&&new Set(ids).size===ids.length,'invalid batch identity');
 const path='qa/certification/stem-adm-matrix-2026-12-16.json';
 const location={cwd,remote,branch,path};
 const {head,document,attempt}=readSharedAttempt(location);
 if(head!==expectHead)return {status:'CAS_REJECTED',head,expectHead};
 // Keep full evidence local. The shared matrix carries the attempt and a reviewed batch digest only.
 const report=JSON.parse(readFileSync(join(cwd,'reports/phuma-certification-continuity.json')));
 const source=document.checkpoint?.writer_source;
 need(source?.checkout===attempt.checkout&&report.checkout===checkout&&attempt.scope==='ADM-PAA-BANK'&&
  attempt.moments.length<2,'foreign or completed native attempt');
 const plan=report.production_batches,cursor=currentContinuityCursor(plan);
 need(createHash('sha256').update(JSON.stringify(plan)).digest('hex')===source.production_batches_sha256,'unreviewed batch plan');
 // Observations can advance the local checkout while other writers claim
 // independent lanes. Neither side can invent or discard a logical moment.
 const observed=report.continuity_attempt;
 need(validAttempt(observed)&&observed.scope===attempt.scope&&observed.attempt===attempt.attempt&&
  observed.checkout===checkout,'foreign batch receipt');
 let common=0;
 while(common<Math.min(observed.history.length,attempt.history.length)&&
  isDeepStrictEqual(observed.history[common],attempt.history[common]))common++;
 need(observed.history.slice(common).every(e=>e.event==='OBSERVED')&&
  attempt.history.slice(common).every(e=>e.event==='WRITER_CLAIMED'),'foreign batch receipt');
 // Never trust a truncated checklist, even with a valid frozen plan.
 // The producer appends a SAC observation after computing the cursor.
 const {sac,...reported}=report.next??{};
 need(isDeepStrictEqual(reported,cursor)&&
  (sac===undefined||isDeepStrictEqual(sac,report.productivity?.cell_sim)),'native cursor drift');
 need(ids.every(id=>cursor.ids.includes(id)),'outside current cursor');
 const batch=plan.adm_operational.first_wave.find(b=>ids.every(id=>b.items.some(item=>item.id===id)));
 need(batch,'cross-batch writer claim');
 return casClaimWriter({...location,expectHead,claim:{scope:batch.scope,writer,ids,files}});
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
  need(['claim','claim-batch'].includes(command),'expected claim or claim-batch');
  const a=cli(rest);
  const r=command==='claim-batch'?claimCurrentBatch({remote:a.remote||'origin',branch:a.branch,
   expectHead:a['expect-head'],checkout:a.checkout,writer:a.writer,ids:a.ids,files:a.files}):casClaimWriter({remote:a.remote||'origin',branch:a.branch,path:a.path,expectHead:a['expect-head'],
   claim:{scope:a.scope,writer:a.writer,ids:a.ids,files:a.files}});
  console.log(JSON.stringify({status:r.status,head:r.head,version:r.version,reason:r.reason}));
  process.exit(r.status==='CAS_REJECTED'?3:0);
 }catch(e){console.log(JSON.stringify({status:'ERROR',error:e.message}));process.exit(1)}
}
