import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join,delimiter} from 'node:path';
import {spawnSync} from 'node:child_process';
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

// Reuse the actual Play post-deploy shell step in PAA. These tests exercise
// the workflow's real script with an isolated transport, never a live deploy.
function servedShaScript(){
 const workflow=readFileSync(new URL('../.github/workflows/pages-docente.yml',import.meta.url),'utf8');
 const deploy=workflow.split('\n  deploy:\n')[1];
 const name='      - name: Verificar SHA servido por GitHub Pages\n';
 assert.ok(deploy.indexOf(name)>deploy.indexOf('uses: actions/deploy-pages@v4'));
 const step=deploy.split(name)[1].split(/\n      - (?:name|id|uses): /)[0];
 assert.match(step,/timeout-minutes: 4/);
 assert.match(step,/PAGES_URL: \$\{\{ steps\.deployment\.outputs\.page_url \}\}/);
 const shell=step.split('        run: |\n')[1];
 assert.ok(shell);
 return shell.trimEnd().split('\n').map(line=>line.slice(10)).join('\n');
}

function executeServedSha({mode='exact',sha=SHA,url='https://example.test/paa'}={}){
 const dir=mkdtempSync(join(tmpdir(),'paa-pages-marker-'));
 const markerLog=join(dir,'calls');
 try {
  const curl=[
   '#!/bin/sh',
   'set -eu',
   'for arg; do last="$arg"; done',
   'printf "%s\\n" "$last" >> "$MARKER_LOG"',
   '[ "$last" = "$EXPECTED_URL" ] || exit 97',
   'case "$MARKER_MODE" in',
   '  exact) printf "%s\\n" "$RELEASE_SHA";;',
   '  stale) printf "%s\\n" "$OTHER_SHA";;',
   '  unavailable) exit 22;;',
   '  eventual) if [ "$(wc -l < "$MARKER_LOG")" -lt 2 ]; then printf "%s\\n" "$OTHER_SHA"; else printf "%s\\n" "$RELEASE_SHA"; fi;;',
   '  *) exit 99;;',
   'esac',
  ].join('\n')+'\n';
  writeFileSync(join(dir,'curl'),curl,{mode:0o755});
  writeFileSync(join(dir,'sleep'),'#!/bin/sh\nexit 0\n',{mode:0o755});
  writeFileSync(markerLog,'');
  const result=spawnSync('bash',['-c',servedShaScript()],{
   env:{...process.env,PATH:dir+delimiter+process.env.PATH,RELEASE_SHA:sha,PAGES_URL:url,
    MARKER_LOG:markerLog,MARKER_MODE:mode,OTHER_SHA:OTHER,EXPECTED_URL:url+'/revision-docente.txt?sha='+sha},
   encoding:'utf8',timeout:10000,
  });
  assert.ifError(result.error);
  const calls=readFileSync(markerLog,'utf8').split('\n').filter(Boolean);
  return {code:result.status,stdout:result.stdout,calls};
 } finally {rmSync(dir,{recursive:true,force:true});}
}

const bashOnly={skip:process.platform==='win32'?'GitHub Pages deploy runs on Ubuntu Bash':false};
test('served SHA verifies the exact public marker and retries a stale marker',bashOnly,()=>{
 const first=executeServedSha();
 assert.equal(first.code,0);
 assert.equal(first.calls.length,1);
 assert.match(first.stdout,/PAGES_SHA_VERIFICADO .* intento=1/);
 const eventual=executeServedSha({mode:'eventual'});
 assert.equal(eventual.code,0);
 assert.equal(eventual.calls.length,2);
 assert.match(eventual.stdout,/PAGES_SHA_VERIFICADO .* intento=2/);
});
test('served SHA rejects stale or unavailable publication after bounded retries',bashOnly,()=>{
 for(const mode of ['stale','unavailable']){
  const result=executeServedSha({mode});
  assert.equal(result.code,1);
  assert.equal(result.calls.length,12);
  assert.doesNotMatch(result.stdout,/PAGES_SHA_VERIFICADO/);
 }
});
test('served SHA rejects invalid expected identity or insecure URL before any request',bashOnly,()=>{
 for(const opts of [{sha:'not-a-sha'},{url:'http://example.test/paa'}]){
  const result=executeServedSha(opts);
  assert.equal(result.code,1);
  assert.equal(result.calls.length,0);
 }
});

import {compatibleM0,verifiedProducer,readM0Zip} from '../scripts/wait-exact-ci.mjs';
import {testObservation} from '../scripts/qa-module.mjs';
test('STEM-09: require exact CI attempt, reviewed TAP inventory and runtime',()=>{
 const zip=body=>{
  const fixture=spawnSync('python3',['-c',`import io,sys,zipfile
out=io.BytesIO()
with zipfile.ZipFile(out,'w') as z:
 z.writestr('qa-m0.json',sys.stdin.buffer.read())
sys.stdout.buffer.write(out.getvalue())`],{input:body});
  assert.equal(fixture.status,0);
  return fixture.stdout;
 };
 const hash=body=>'sha256:'+createHash('sha256').update(body).digest('hex');
 const valid=zip('{"tests":{"ok":true}}');
 assert.deepEqual(readM0Zip(valid,hash(valid)),{tests:{ok:true}});
 assert.throws(()=>readM0Zip(valid,'sha256:'+'0'.repeat(64)),/integrity/);
 for(const invalid of ['{"tests":{"ok":false,"ok":true}}','{"ms":1e999}','{"ok":NaN}']){
  const bad=zip(invalid);
  assert.throws(()=>readM0Zip(bad,hash(bad)),/ambiguous M0|non-finite M0/);
 }
 const runtime={checkout:SHA};
 const env={GITHUB_EVENT_NAME:'push',GITHUB_SHA:SHA,GITHUB_REF:'refs/heads/main',GITHUB_JOB:'validate',
  GITHUB_REPOSITORY:'c2melendez/academia-paa-phuma',GITHUB_RUN_ID:'1',GITHUB_RUN_ATTEMPT:'2'};
 const tap='ok 1 - alpha\nok 2 - old # SKIP\n# tests 2\n# pass 1\n# skipped 1\n# fail 0\n# cancelled 0\n# todo 0\n';
 const observation=testObservation(runtime,tap,env);
 assert.deepEqual(observation.omitted,['old']);
 assert.equal(testObservation(runtime,tap.replace('# fail 0','# fail 1'),env),null);
 assert.equal(testObservation(runtime,tap.replace('ok 2','ok 1'),env),null);
 assert.equal(testObservation(runtime,tap,{...env,GITHUB_EVENT_NAME:'pull_request'}),null);
 const run={id:1,run_attempt:2,head_sha:SHA,head_repository:{full_name:env.GITHUB_REPOSITORY},
  status:'completed',conclusion:'success',event:'push',head_branch:'main',path:'.github/workflows/deploy.yml'};
 const job={id:3,name:'validate',run_id:1,run_attempt:2,head_sha:SHA,status:'completed',conclusion:'success'};
 const page={total_count:1,jobs:[job]};
 assert.equal(verifiedProducer(page,run),true);
 for(const change of [{run_id:2},{run_attempt:1},{head_sha:OTHER},{conclusion:'failure'},{name:'browser-adm'}])
  assert.equal(verifiedProducer({...page,jobs:[{...job,...change}]},run),false);
 assert.equal(verifiedProducer({total_count:2,jobs:[job,job]},run),false);
 assert.equal(verifiedProducer({total_count:2,jobs:[job]},run),false);
 const report={ok:true,module:'M0',gitSha:SHA,results:['syntax','tests','coverage','quality','games','inventory','build']
  .map(stage=>({stage,status:'PASS',exitCode:0,observation}))};
 assert.equal(compatibleM0(report,run,runtime),false);
 assert.equal(compatibleM0(report,{...run,run_attempt:1},runtime),false);
 assert.equal(compatibleM0(report,run,{checkout:OTHER}),false);
 const current=createHash('sha256').update(JSON.stringify([...observation.tests].sort())).digest('hex');
 assert.equal(compatibleM0(report,run,runtime,{inventories:[current]}),true);
 for(const tests of [['alpha','alpha'],['alpha # SKIP','old # SKIP'],['alpha','old # SKIP','alpha']]){
  const changed=structuredClone(report);
  changed.results[1].observation.tests=tests;
  assert.equal(compatibleM0(changed,run,runtime,{inventories:[current]}),false);
 }
 assert.equal(testObservation(runtime,tap+'not ok 3 - mismatch\n',env),null);
 assert.equal(compatibleM0(report,run,{...runtime,tree:OTHER},{inventories:[current]}),false);
 assert.equal(compatibleM0(report,run,runtime,{inventories:['0'.repeat(64)]}),false);
 const source=readFileSync(new URL('../scripts/wait-exact-ci.mjs',import.meta.url),'utf8');
 assert.ok(source.includes('"beabc912e83328a6158e0aedb1eb664e52333582ae99fb81d3b01dd42f0c4da5"'));
 assert.ok(source.includes('"7e87ca781873ce6e52f5b573f0672bb81700a47f5b8781d7c764bf38d4edf956"'));
 assert.ok(source.includes('"99f69893a1ea4a2dfd025d73a82c2a1e777aa7a2aeec475ae0d5806758afbc77"'));
 assert.ok(source.includes('"e9000feb0e8e4b1ea447c3a28f2e7a30b08406a2a4418a826f6b120b41bf0332"'));
 assert.ok(source.includes('"d3ecc7b44be70f3b071b63c7da6fe7be56fbd866e351f3e0fa548889fd6fb4d6"'));
 assert.ok(source.includes('"78d862f529c7041aae9bba0ce4b458dc2199894513257355e99784fe26aff625"'));
});

test('Pages §9.2 rechaza un artefacto de interfaz o inventario ajeno a la revisión',async()=>{
 const {reviewedSurface,proportionsIndex}=await import('../scripts/adm92-pages.mjs');
 assert.throws(()=>reviewedSurface('function shell(content){}'));
 assert.throws(()=>proportionsIndex([]));
 const workflow=readFileSync(new URL('../.github/workflows/pages-docente.yml',import.meta.url),'utf8');
 assert.match(workflow,/^name: Revisión docente - GitHub Pages$/m);
});
