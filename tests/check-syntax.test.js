import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {trackedJavaScript,checkSyntax,checkSyntaxBounded} from '../scripts/check-syntax.mjs';
test('syntax covers tracked application, data, QA, scripts and tests without executing modules',async()=>{
 const cwd=mkdtempSync(join(tmpdir(),'adm-syntax-'));
 try{
  execFileSync('git',['init','-q'],{cwd});
  const paths=['src/main.js','data/bank.js','qa/oracle.mjs','scripts/check.cjs','tests/new file.test.js'];
  for(const path of paths){
   mkdirSync(join(cwd,path.split('/')[0]),{recursive:true});
   writeFileSync(join(cwd,path),path.startsWith('qa/')?'const = ;':'throw new Error("never execute");');
  }
  writeFileSync(join(cwd,'untracked.js'),'const = ;');
  execFileSync('git',['add','--',...paths],{cwd});
  assert.deepEqual(trackedJavaScript(cwd),[...paths].sort());
  const report=checkSyntax({cwd});
  assert.equal(report.checked,5);
  assert.equal(report.ok,false);
  assert.deepEqual(report.failures.map(x=>x.path),['qa/oracle.mjs']);
  const parallel=await checkSyntaxBounded({cwd,workers:2});
  assert.deepEqual(parallel.failures,report.failures);
  assert.equal(parallel.checked,report.checked);assert.equal(parallel.ok,false);
  writeFileSync(join(cwd,'qa/oracle.mjs'),'export const fixed=1;');
  assert.equal(checkSyntax({cwd}).ok,true);
  assert.equal((await checkSyntaxBounded({cwd,workers:2})).ok,true);
 }finally{rmSync(cwd,{recursive:true,force:true});}
});
test('empty scope or failed subprocess never yields PASS',()=>{
 assert.throws(()=>checkSyntax({paths:[]}),/No tracked/);
 assert.equal(checkSyntax({paths:['x.js'],execute:()=>({status:null,error:new Error('spawn failed')})}).ok,false);
});


test('bounded syntax checks every path once, preserves deterministic failure order, and limits concurrency',async()=>{
 const paths=['a.js','b.js','c.js','d.js','e.js'],calls=[];
 let active=0,peak=0;
 const execute=async(cmd,args,options)=>{
  assert.equal(cmd,process.execPath);assert.deepEqual(args.slice(0,2),['--check','--']);assert.equal(options.timeout,15000);
  const path=args[2];calls.push(path);active++;peak=Math.max(peak,active);
  try{
   await new Promise(resolve=>setImmediate(resolve));
   if(path==='b.js')throw Error('spawn failed');
   if(path==='d.js')return {status:null,error:new Error('timed out')};
   if(path==='a.js')return {status:1,stderr:'syntax error'};
   return {status:0};
  }finally{active--;}
 };
 const result=await checkSyntaxBounded({paths,workers:2,execute});
 assert.deepEqual(calls,paths);assert.equal(peak,2);assert.equal(result.execution.peak_active,2);
 assert.equal(result.checked,5);assert.equal(result.ok,false);
 assert.deepEqual(result.failures.map(x=>x.path),['a.js','b.js','d.js']);
 assert.deepEqual(result.failures.map(x=>x.exitCode),[1,null,null]);
 const serial=await checkSyntaxBounded({paths,workers:1,execute});
 assert.deepEqual(serial.failures,result.failures);assert.equal(serial.execution.peak_active,1);
 await assert.rejects(checkSyntaxBounded({paths:[]}),/No tracked/);
 for(const workers of [0,3,1.5])await assert.rejects(checkSyntaxBounded({paths,workers}),/worker limit/);
});
