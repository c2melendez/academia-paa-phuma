import test from 'node:test';
import assert from 'node:assert/strict';
import {cellCandidateScope,resolveCellCandidateScope} from '../scripts/qa-module.mjs';

const base='a'.repeat(40),head='b'.repeat(40);
const common={event:'pull_request',baseSha:base,headSha:head,githubSha:head,firstParentSha:base};

test('STEM-10 PAA: only exact editorial README-only PR may omit the two Cell-specific browser controls',()=>{
 const editorial=cellCandidateScope({...common,changedPaths:['README.md'],readmeOnlyDiffWhitespace:true});
 assert.deepEqual(editorial,{required:false,reason:'README_EDITORIAL_ONLY'});
 for(const change of [
  {changedPaths:['README.md'],readmeOnlyDiffWhitespace:false},
  {changedPaths:['src/catalog.js'],readmeOnlyDiffWhitespace:false},
  {changedPaths:['README.md','src/catalog.js'],readmeOnlyDiffWhitespace:true},
  {changedPaths:['README.md','qa/certification/criterion-impact.mjs'],readmeOnlyDiffWhitespace:true},
  {changedPaths:[],readmeOnlyDiffWhitespace:false}
 ])assert.equal(cellCandidateScope({...common,...change}).required,true);
});

test('STEM-10 PAA: unknown base, wrong checkout lineage and incomplete diff keep controls required',()=>{
 for(const change of [
  {baseSha:''},
  {githubSha:'c'.repeat(40)},
  {firstParentSha:'d'.repeat(40)},
  {diffComplete:false},
  {changedPaths:null}
 ])assert.equal(cellCandidateScope({...common,changedPaths:['README.md'],readmeOnlyDiffWhitespace:true,...change}).required,true);
 assert.equal(cellCandidateScope({...common,event:'push',changedPaths:['README.md'],readmeOnlyDiffWhitespace:true}).required,true);
});

test('STEM-10 PAA: workflow resolver derives the editorial exception from the exact Git diff',()=>{
 const fakeGit=(changed,otherClean=true,readmeClean=true,lineage=true)=>(command,args)=>{
  if(args[0]==='rev-parse'&&args[1]==='HEAD')return {status:0,stdout:head+'\n'};
  if(args[0]==='rev-parse'&&args[1]==='HEAD^1')return {status:0,stdout:(lineage?base:'c'.repeat(40))+'\n'};
  if(args[0]==='diff'&&args.includes('--name-only'))return {status:0,stdout:changed.join('\0')+'\0'};
  if(args[0]==='diff'&&args.includes(':(exclude)README.md'))return {status:otherClean?0:1,stdout:''};
  if(args[0]==='diff'&&args.includes('--ignore-space-at-eol'))return {status:readmeClean?0:1,stdout:''};
  return {status:1,stdout:''};
 };
 const env={GITHUB_EVENT_NAME:'pull_request',BASE_SHA:base,GITHUB_SHA:head};
 assert.equal(resolveCellCandidateScope({env,run:fakeGit(['README.md'])}).required,false);
 assert.equal(resolveCellCandidateScope({env,run:fakeGit(['README.md'],true,false)}).required,true);
 assert.equal(resolveCellCandidateScope({env,run:fakeGit(['README.md','src/catalog.js'])}).required,true);
 assert.equal(resolveCellCandidateScope({env,run:fakeGit(['README.md'],true,true,false)}).required,true);
});

import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,renameSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

test('STEM-10 real checkout: CLI and workflow output retain both controls on impact',t=>{
 const cwd=mkdtempSync(join(tmpdir(),'cell-scope-'));
 t.after(()=>rmSync(cwd,{recursive:true,force:true}));
 const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
 const write=(name,text)=>writeFileSync(join(cwd,name),text);
 const cli=fileURLToPath(new URL('../scripts/qa-module.mjs',import.meta.url));
 git('init','-q');
 git('config','user.email','qa@example.invalid');
 git('config','user.name','QA');
 const commit=()=>{git('add','-A');git('commit','-qm','fixture');return git('rev-parse','HEAD')};
 write('README.md','original\n');
 write('shared.js','export const key=1;\n');
 let previous=commit();
 function check(required,wrongBase=false){
  const sha=commit(),output=join(cwd,'.git','scope');
  writeFileSync(output,'');
  const env={...process.env,GITHUB_EVENT_NAME:'pull_request',GITHUB_SHA:sha,
   BASE_SHA:wrongBase?'0'.repeat(40):previous,GITHUB_OUTPUT:output};
  const line=execFileSync(process.execPath,[cli,'--cell-scope'],{cwd,env,encoding:'utf8'});
  assert.equal(JSON.parse(line.replace(/^STEM10_CELL_SCOPE /,'')).required,required);
  assert.equal(readFileSync(output,'utf8').trim(),'required='+required);
  previous=sha;
 }
 write('README.md','original\r\n');check(false);
 write('README.md','contract changed\n');check(true);
 write('README.md','contract changed\r\n');
 write('shared.js','export const key=2;\n');check(true);
 renameSync(join(cwd,'shared.js'),join(cwd,'oracle.js'));check(true);
 rmSync(join(cwd,'oracle.js'));check(true);
 write('README.md','contract changed\n');check(true,true);
});
