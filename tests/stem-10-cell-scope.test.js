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
