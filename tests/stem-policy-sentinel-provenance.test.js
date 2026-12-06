import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const detector=fileURLToPath(new URL('../scripts/policy_sentinel.py',import.meta.url));
test('STEM-05/07: reused native detector reports committed and changed source without granting PASS',()=>{
 const cwd=mkdtempSync(join(tmpdir(),'sim-stem-policy-'));
 try{
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
  const scan=()=>JSON.parse(execFileSync('python3',[detector,'--root',cwd],{encoding:'utf8'}));
  git('init','-q');git('config','user.email','fixture@example.invalid');git('config','user.name','fixture');
  mkdirSync(join(cwd,'scripts'));const source=join(cwd,'scripts','probe.js');
  writeFileSync(source,'const count = 1;\n');git('add','.');git('commit','-qm','base');
  const clean=scan();assert.equal(clean.checkout_matches_head,true);assert.equal(clean.scope_complete,true);
  assert.equal(clean.authority,'ADVISORY_NO_PASS_NO_GATE_REMOVAL');assert.deepEqual(clean.source_changes,[]);
  writeFileSync(source,'const count = 2;\n');const dirty=scan();
  assert.equal(dirty.head,clean.head);assert.equal(dirty.checkout_matches_head,false);
  assert.deepEqual(dirty.source_changes,['scripts/probe.js']);assert.notEqual(dirty.source_digest,clean.source_digest);
  git('add','.');assert.equal(scan().checkout_matches_head,false);
  // Staged changes hidden by restoring only working-tree bytes must not match HEAD.
  writeFileSync(source,'const count = 1;\n');const stagedOnly=scan();
  assert.equal(stagedOnly.source_digest,clean.source_digest);
  assert.equal(stagedOnly.checkout_matches_head,false);
  assert.deepEqual(stagedOnly.source_changes,['scripts/probe.js']);
  git('reset','--hard','HEAD');assert.equal(scan().checkout_matches_head,true);
  writeFileSync(join(cwd,'scripts','new.js'),'const count = 3;\n');git('add','.');
  assert.deepEqual(scan().source_changes,['scripts/new.js']);
  git('reset','--hard','HEAD');git('rm','scripts/probe.js');const removed=scan();
  assert.equal(removed.checkout_matches_head,false);assert.equal(removed.scope_complete,false);
  assert.deepEqual(removed.source_changes,['scripts/probe.js']);
 }finally{rmSync(cwd,{recursive:true,force:true})}
});
