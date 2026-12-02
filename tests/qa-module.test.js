import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,run} from '../scripts/qa-module.mjs';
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
 const report=run({execute:(cmd,args)=>{calls.push([cmd,...args].join(' '));return {status:0,stdout:'',stderr:''}}});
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
