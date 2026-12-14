import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {queryExactCi,waitExactCi} from '../scripts/wait-exact-ci.mjs';

const SHA='a'.repeat(40);
const OTHER='b'.repeat(40);
const base={repository:'owner/repo',workflow:'deploy.yml',sha:SHA,intervalMs:0,log:()=>{}};

test('Pages waits through the bounded race and accepts only exact successful CI',async()=>{
 const states=[null,{id:11,head_sha:SHA,status:'queued',conclusion:null},{id:11,head_sha:SHA,status:'completed',conclusion:'success'}];
 let calls=0,pauses=0;
 const run=await waitExactCi({...base,attempts:4,query:async()=>states[calls++],pause:async()=>{pauses++;}});
 assert.equal(run.id,11);
 assert.equal(calls,3);
 assert.equal(pauses,2);
});

test('Pages fails closed as soon as exact CI completes red',async()=>{
 let pauses=0;
 await assert.rejects(waitExactCi({...base,attempts:4,query:async()=>({id:12,head_sha:SHA,status:'completed',conclusion:'failure'}),pause:async()=>{pauses++;}}),/completed with failure/);
 assert.equal(pauses,0);
});

test('Pages fails closed after the bounded wait expires',async()=>{
 let calls=0,pauses=0;
 await assert.rejects(waitExactCi({...base,attempts:3,query:async()=>{calls++;return null;},pause:async()=>{pauses++;}}),/Timed out waiting for exact CI/);
 assert.equal(calls,3);
 assert.equal(pauses,2);
});

test('Pages rejects a successful run from a different SHA',async()=>{
 await assert.rejects(waitExactCi({...base,attempts:2,query:async()=>({id:13,head_sha:OTHER,status:'completed',conclusion:'success'}),pause:async()=>{throw Error('must not wait');}}),/unexpected SHA/);
});

test('Pages workflow uses the same exact-CI contract before build and deploy without widening its timeout',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/pages-docente.yml',import.meta.url),'utf8');
 assert.equal((workflow.match(/node scripts\/wait-exact-ci\.mjs deploy\.yml "\$RELEASE_SHA"/g)||[]).length,2);
 assert.match(workflow,/timeout-minutes: 45/);
});

test('deployment job retrieves the exact script checkout before executing the wait',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/pages-docente.yml',import.meta.url),'utf8');
 const deploy=workflow.split('\n  deploy:\n')[1];
 assert.ok(deploy);
 const checkout=deploy.indexOf('uses: actions/checkout@v4');
 const wait=deploy.indexOf('node scripts/wait-exact-ci.mjs');
 assert.ok(checkout>=0&&wait>checkout);
 assert.ok(deploy.slice(checkout,wait).includes('ref: ${{ env.RELEASE_SHA }}'));
 assert.ok(deploy.slice(checkout,wait).includes('persist-credentials: false'));
 assert.ok(deploy.slice(checkout,wait).includes('test "$(git rev-parse HEAD)" = "$RELEASE_SHA"'));
 assert.ok(deploy.slice(wait).includes('git/ref/heads/main'));
});


test('live query explicitly binds native main push producer and rejects other repository or event',()=>{
 const run={id:11,head_sha:SHA,status:'completed',conclusion:'success',event:'push',head_branch:'main',head_repository:{full_name:'owner/repo'}};
 const query=(value)=>queryExactCi({...base,execute:(command,args)=>{
  assert.equal(command,'gh');
  assert.match(args[1],/event=push&branch=main&head_sha=/);
  return JSON.stringify(value);
 }});
 assert.deepEqual(query(run),run);
 assert.equal(query(null),null);
 for(const bad of [{...run,event:'pull_request'},{...run,head_branch:'feature'},{...run,head_repository:{full_name:'other/repo'}},{...run,id:0}])assert.throws(()=>query(bad),/unexpected CI producer identity/);
});

test('Pages fails closed on provider errors or unsupported states',async()=>{
 await assert.rejects(waitExactCi({...base,query:()=>{throw Error('provider unavailable');}}),/query failed closed/);
 await assert.rejects(waitExactCi({...base,query:()=>({head_sha:SHA,status:'unknown'})}),/unsupported status/);
});

test('both real publication consumers recheck main after waiting, with C09 projection preserved',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/pages-docente.yml',import.meta.url),'utf8');
 for(const part of [workflow.split('  deploy:')[0],workflow.split('  deploy:')[1]]){
  const position=part.indexOf('node scripts/wait-exact-ci.mjs deploy.yml');
  assert.ok(position>0);
  assert.match(part.slice(position),/git\/ref\/heads\/main/);
  assert.match(part.slice(0,position),/git rev-parse HEAD/);
 }
 assert.match(workflow,/node scripts\/publish-cell-c09-pages.mjs play-cell-reference/);
 assert.match(workflow,/Verificar acceso docente directo e inspección por ID en Chromium/);
});
