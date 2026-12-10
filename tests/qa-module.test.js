import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,run,syntaxFingerprint,sharedBuildCommands} from '../scripts/qa-module.mjs';
test('etapa obligatoria ausente bloquea cierre',()=>{
 const gate=evaluate([{stage:'syntax',status:'PASS'}],['syntax','tests']);
 assert.equal(gate.ok,false);assert.deepEqual(gate.missing,['tests']);
});
test('fallo deliberado bloquea cierre',()=>{
 const report=run({stagesToRun:[['syntax','node',['-e','process.exit(7)']]],execute:()=>({status:7,stdout:'',stderr:''})});
 assert.equal(report.ok,false);assert.deepEqual(report.failed,['syntax']);
});
test('solo etapas presentes y PASS permiten cierre',()=>{
 assert.equal(evaluate([{stage:'a',status:'PASS'},{stage:'b',status:'PASS'}],['a','b']).ok,true);
 assert.equal(evaluate([{stage:'a',status:'SKIP'}],['a']).ok,false);
 assert.equal(evaluate([{stage:'a',status:'NOT_APPLICABLE'}],['a']).ok,false);
});

import {readFileSync} from 'node:fs';
test('CI usa una sola invocacion del runner nativo y conserva los siete controles',()=>{
 const calls=[];
 const report=run({fingerprint:()=>null,execute:(cmd,args)=>{calls.push([cmd,...args].join(' '));return {status:0,stdout:'',stderr:''}}});
 assert.equal(report.ok,true);
 assert.deepEqual(report.results.map(x=>x.stage),['syntax','tests','coverage','quality','games','inventory','build']);
 assert.deepEqual(calls,['npm run check:syntax','npm test','npm run audit','npm run audit:quality','npm run audit:games','node scripts/m0-reconcile.mjs','npm run build']);
 const workflow=readFileSync(new URL('../.github/workflows/deploy.yml',import.meta.url),'utf8');
 const commands=workflow.split('\n').filter(x=>x.trim().startsWith('run:')).map(x=>x.trim().slice(4).trim());
 assert.equal(commands.filter(x=>x==='npm run qa:m0').length,1);
 assert.equal(commands.filter(x=>calls.includes(x)||x==='npm run audit:m0'||x==='npm run check:m1').length,0);
 assert.ok(commands.includes('node scripts/phuma-pair-baseline.mjs'));
 const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
 assert.ok(pkg.scripts.build.includes('npm run check:m1'));
});

test('syntax failure blocks expensive downstream stages without granting PASS',()=>{
 const calls=[];
 const report=run({execute:(cmd,args)=>{calls.push([cmd,...args]);return {status:1,stdout:'',stderr:'syntax error'}}});
 assert.equal(report.ok,false);
 assert.equal(calls.length,1);
 assert.equal(report.results.length,7);
 assert.equal(report.results[0].status,'FAIL');
 assert.ok(report.results.slice(1).every(x=>x.status==='NOT_RUN'&&x.durationMs===0));
});

test('STEM-04 preserves all seven obligations with one equivalent syntax invocation',()=>{
 const calls=[],report=run({fingerprint:()=> 'a'.repeat(64),execute:(cmd,args)=>{
  calls.push([cmd,...args].join(' '));return {status:0};
 }});
 assert.equal(report.ok,true);
 assert.equal(report.results.length,7);
 assert.deepEqual(calls,['npm run check:syntax','npm test','npm run audit','npm run audit:quality','npm run audit:games','node scripts/m0-reconcile.mjs','npm run check:m1','node scripts/build-current.mjs','node scripts/publish-study-c09.mjs']);
 assert.equal(report.results.at(-1).sharedSyntaxFrom,'syntax');
 assert.deepEqual(report.results.at(-1).buildCommands,sharedBuildCommands());
});
test('changed or unavailable fingerprint restores full original build',()=>{
 for(const fingerprints of [['a','a','b'],['a','b','b'],[null,null,null]]){
  let n=0;const calls=[];
  const r=run({fingerprint:()=>{const x=fingerprints[Math.min(n++,2)];return x===null?null:x.repeat(64)},execute:(cmd,args)=>{calls.push([cmd,...args].join(' '));return {status:0}}});
  assert.equal(r.ok,true);assert.equal(calls.at(-1),'npm run build');assert.equal(r.results.at(-1).sharedSyntaxFrom,null);
 }
});
test('shared build fails closed on M1 or build failure',()=>{
 for(const fail of ['npm run check:m1','node scripts/build-current.mjs','node scripts/publish-study-c09.mjs']){
  const calls=[],r=run({fingerprint:()=> 'a'.repeat(64),execute:(cmd,args)=>{const c=[cmd,...args].join(' ');calls.push(c);return {status:c===fail?7:0}}});
  assert.equal(r.ok,false);assert.equal(r.results.at(-1).status,'FAIL');
  assert.equal(calls.at(-1),fail);
 }
});
import {mkdtempSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
test('real tracked bytes and package semantics invalidate consolidation',()=>{
 const cwd=mkdtempSync(join(tmpdir(),'sim-stem04-'));
 try{
  execFileSync('git',['init','-q'],{cwd});
  // The positive witness is the supported optimization contract, not the evolving app build.
  const pkg={type:'module',scripts:{'check:syntax':'node scripts/check-syntax.mjs',build:'npm run check:syntax && npm run check:m1 && node scripts/build-current.mjs'}};
  const write=()=>writeFileSync(join(cwd,'package.json'),JSON.stringify(pkg));
  write();mkdirSync(join(cwd,'src'));writeFileSync(join(cwd,'src/a.js'),'export const x=1;');
  execFileSync('git',['add','package.json','src/a.js'],{cwd});
  const a=syntaxFingerprint(cwd);assert.match(a,/^[a-f0-9]{64}$/);
  writeFileSync(join(cwd,'src/a.js'),'export const x=2;');assert.notEqual(syntaxFingerprint(cwd),a);
  writeFileSync(join(cwd,'src/a.js'),'export const x=1;');assert.equal(syntaxFingerprint(cwd),a);
  writeFileSync(join(cwd,'src/package.json'),'{"type":"commonjs"}');assert.notEqual(syntaxFingerprint(cwd),a);
  pkg.scripts.build+=' && node scripts/publish-study-c09.mjs';write();
  assert.match(syntaxFingerprint(cwd),/^[a-f0-9]{64}$/);
  assert.notEqual(syntaxFingerprint(cwd),a);
  assert.deepEqual(sharedBuildCommands(cwd).at(-1),['node',['scripts/publish-study-c09.mjs']]);
  pkg.scripts.build+=' && node scripts/unknown.mjs';write();assert.equal(syntaxFingerprint(cwd),null);
  assert.equal(sharedBuildCommands(cwd),null);
  pkg.scripts.build='npm run check:syntax && npm run check:m1 && node scripts/build-current.mjs';write();
  pkg.scripts.prebuild='echo extra';write();assert.equal(syntaxFingerprint(cwd),null);
 }finally{rmSync(cwd,{recursive:true,force:true})}
});
