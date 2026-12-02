import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {trackedJavaScript,checkSyntax} from '../scripts/check-syntax.mjs';
test('syntax covers tracked application, data, QA, scripts and tests without executing modules',()=>{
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
  writeFileSync(join(cwd,'qa/oracle.mjs'),'export const fixed=1;');
  assert.equal(checkSyntax({cwd}).ok,true);
 }finally{rmSync(cwd,{recursive:true,force:true});}
});
test('empty scope or failed subprocess never yields PASS',()=>{
 assert.throws(()=>checkSyntax({paths:[]}),/No tracked/);
 assert.equal(checkSyntax({paths:['x.js'],execute:()=>({status:null,error:new Error('spawn failed')})}).ok,false);
});
