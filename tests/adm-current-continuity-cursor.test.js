import test from 'node:test';
import assert from 'node:assert/strict';
import {buildBatches,reconcileWork} from '../qa/certification/production-batches.mjs';
import {currentContinuityCursor,assertContinuitySnapshot} from '../qa/certification/current-continuity-cursor.mjs';
const task=(id,sub,stage,criteria)=>({id,hash:'a'.repeat(64),scope:JSON.stringify(['naturales','Biología',sub,'basico']),stage,criteria});
test('current cursor derives admission priority and independent work from actual native batches, not historical index priorities',()=>{
 const tasks=[task('z','Célula','SUBMIT_NATIVE_ADJUDICATION',[]),task('held','Célula','COMPLETE_CRITERIA',['G']),task('a','Genética','COMPLETE_CRITERIA',['H']),task('b','Tejidos','RESOLVE_BLOCKERS',['G'])];
 const plan=buildBatches(tasks),before=structuredClone(plan),cursor=currentContinuityCursor(plan);
 assert.deepEqual(cursor.ids,['z','a','b']);
 assert.equal(cursor.action,'RECOVER_NATIVE_FIRST_WAVE');
 assert.equal(cursor.initial_eligible_ids,3);assert.equal(cursor.remaining_native_ids,4);
 assert.equal(cursor.authority,'CURRENT_NATIVE_CURSOR_ONLY_NO_PASS_NO_REUSE');
 assert.deepEqual(plan,before);
 const more=[...tasks,task('c','Virus','COMPLETE_CRITERIA',['H'])];
 const prepare=(rows,limit=450)=>currentContinuityCursor(buildBatches(rows,limit),1).preparation;
 const wave=prepare(more);
 assert.deepEqual(wave.groups.map(g=>g.size),[1,2,1]);
 assert.deepEqual(wave,prepare([...more].reverse()));
 assert.equal(wave.shared_decisions,false);
 assert.notEqual(prepare(more.map(t=>t.id==='held'?{...t,hash:'b'.repeat(64)}:t)).inventory_sha256,wave.inventory_sha256);
 assert.equal(prepare(more,1).groups.length,4);
 assert.equal(prepare(more.map(t=>t.id==='c'?{...t,family:'other'}:t)).groups.length,4);
 const tasks11=Array.from({length:901},(_,i)=>({id:'op-'+i,hash:'a'.repeat(64),scope:'x',family:'op',stage:'COMPLETE_CRITERIA',criteria:['B']}));
 const plan11=buildBatches(tasks11),records=tasks11.map(t=>({id:t.id,content_sha256:t.hash,decision:t.id==='op-1'?'HOLD':'REVIEW'}));
 const run11=(p=plan11,prior=[])=>reconcileWork(tasks11,p,records,()=>['quiz','basico'],prior);
 assert.deepEqual(plan11.batches.map(b=>b.items.length),[450,450,1]);
 assert.throws(()=>buildBatches([...tasks11,tasks11[0]]),/identity/);
 assert.throws(()=>buildBatches(tasks11,451),/batch limit/);
 const full=run11(),resume=run11(plan11,full.rows.slice(0,451));
 assert.deepEqual(full.receipt.partitions.map(p=>p.size),[450,450,1]);
 assert.deepEqual(resume.rows,full.rows);
 assert.equal(resume.receipt.recovered,451);
 assert.deepEqual(resume.receipt.partitions.map(p=>p.size),[450]);
 assert.equal(full.receipt.new_pass,0);
 assert.equal(full.receipt.shared_decisions,false);
 assert.throws(()=>run11(plan11,[full.rows[0],full.rows[0]]),/duplicate/);
 assert.throws(()=>run11(plan11,[{...full.rows[0],fingerprint:'bad'}]),/stale/);
 const bad=structuredClone(plan11);
 bad.batches[0].family='other';
 assert.throws(()=>run11(bad),/incompatible/);
 assert.throws(()=>run11({...plan11,batches:plan11.batches.slice(1)}),/union/);
 const split=reconcileWork(tasks11,plan11,records,id=>['quiz',id==='op-1'?'alto':'basico']);
 assert.equal(split.receipt.partitions.filter(p=>p.level==='alto')[0].size,1);
 assert.equal(split.rows.filter((r,i)=>r.fingerprint!==full.rows[i].fingerprint).length,1);
 const many=Array.from({length:901},(_,i)=>task(String(i),'Mismo','COMPLETE_CRITERIA',['B']));
 const batches=buildBatches(many);
 assert.deepEqual(batches.batches.map(b=>b.items.length),[450,450,1]);
 assert.deepEqual(currentContinuityCursor(batches).preparation.groups.map(g=>g.size),[450]);
 assert.deepEqual(currentContinuityCursor(buildBatches([...tasks].reverse())),cursor);
});
test('initial limit never truncates native work, no promotion and invalid plans fail closed',()=>{
 const plan=buildBatches(Array.from({length:100},(_,i)=>task('id-'+String(i).padStart(3,'0'),'Célula','COMPLETE_CRITERIA',['B'])));
 const cursor=currentContinuityCursor(plan);
 assert.equal(cursor.ids.length,80);assert.equal(cursor.initial_eligible_ids,100);assert.equal(cursor.remaining_native_ids,100);
 assert.equal(plan.unique_ids,100);assert.equal(plan.new_pass,0);
 assert.deepEqual(currentContinuityCursor(buildBatches([])).ids,[]);
 assert.equal(currentContinuityCursor(buildBatches([])).action,'RECONCILE_NATIVE_CONTINUITY');
 assert.throws(()=>currentContinuityCursor({...plan,new_pass:1}),/authority/);
 assert.throws(()=>currentContinuityCursor(plan,81),/limit/);
 assert.throws(()=>currentContinuityCursor({...plan,unique_ids:99}),/inventory/);
 const wave=plan.adm_operational.first_wave;
 const forged={...plan,adm_operational:{...plan.adm_operational,first_wave:[{...wave[0],stage:'SUBMIT_NATIVE_ADJUDICATION'}]}};
 assert.throws(()=>currentContinuityCursor(forged),/not in native/);
 assert.throws(()=>currentContinuityCursor({...plan,adm_operational:{...plan.adm_operational,first_wave:[wave[0],wave[0]]}}),/overlapping/);
 assert.throws(()=>currentContinuityCursor({...plan,adm_operational:{...plan.adm_operational,first_wave:[]}}),/missing current/);
});


test('STEM-06/08 integrated writer lanes and active cursor preserve deferred same-front batches',()=>{
 const tasks=[task('a','Célula','SUBMIT_NATIVE_ADJUDICATION',[]),task('b','Célula','SUBMIT_NATIVE_ADJUDICATION',[]),task('c','Célula','COMPLETE_CRITERIA',['G']),task('d','Genética','REPAIR',['B']),task('e','Tejidos','REVALIDATE',['H'])];
 const plan=buildBatches(tasks,1),cursor=currentContinuityCursor(plan);
 assert.equal(plan.adm_operational.writer_lanes.length,3);
 assert.deepEqual(cursor.ids,['a','d','e']);
 assert.equal(cursor.initial_eligible_ids,3);assert.equal(cursor.remaining_native_ids,5);
 assert.deepEqual(plan.batches.flatMap(b=>b.items.map(x=>x.id)).sort(),tasks.map(t=>t.id).sort());
 const next=currentContinuityCursor(buildBatches(tasks.filter(t=>t.id!=='a'),1));
 assert.deepEqual(next.ids,['b','d','e']);
 assert.equal(next.remaining_native_ids,4);
});

test('STEM-06: cursor rejects omitted fronts, later same-writer batches and forged lane partitions',()=>{
 const tasks=[task('a','Célula','SUBMIT_NATIVE_ADJUDICATION',[]),
  task('b','Célula','COMPLETE_CRITERIA',['G']),
  task('c','Genética','REPAIR',['B']),task('d','Tejidos','REVALIDATE',['H'])];
 const plan=buildBatches(tasks,1),wave=plan.adm_operational.first_wave;
 const withWave=first_wave=>({...plan,adm_operational:{...plan.adm_operational,first_wave}});
 assert.deepEqual(currentContinuityCursor(plan).ids,['a','c','d']);
 assert.throws(()=>currentContinuityCursor(withWave(wave.slice(0,2))),/native writer heads/);
 const later=plan.batches.find(b=>b.items[0].id==='b');
 assert.throws(()=>currentContinuityCursor(withWave([later,...wave.slice(1)])),/native writer heads/);
 assert.throws(()=>currentContinuityCursor(withWave([...wave,later])),/native writer heads/);
 assert.throws(()=>currentContinuityCursor(withWave([...wave].reverse())),/native writer heads/);
 for(const mutate of [
  lanes=>lanes.pop(),lanes=>lanes[0].serial_batch_indices.pop(),
  lanes=>lanes[0].serial_batch_indices.reverse(),
  lanes=>lanes[0].serial_batch_indices.push(lanes[1].serial_batch_indices[0]),
  lanes=>lanes[0].writer_scope=lanes[1].writer_scope
 ]){
  const copy=structuredClone(plan);mutate(copy.adm_operational.writer_lanes);
  assert.throws(()=>currentContinuityCursor(copy),/invalid native writer lanes/);
 }
 assert.deepEqual(currentContinuityCursor(plan).ids,['a','c','d']);
});

test('STEM-08: a large admission batch cannot hide independent first-wave writer heads',()=>{
 const large=Array.from({length:150},(_,i)=>task('cell-'+String(i).padStart(3,'0'),'Célula','SUBMIT_NATIVE_ADJUDICATION',[]));
 const tasks=[...large,task('gen','Genética','REPAIR',['B']),task('tej','Tejidos','REVALIDATE',['H']),task('later','Célula','COMPLETE_CRITERIA',['G'])];
 const plan=buildBatches(tasks),before=structuredClone(plan),cursor=currentContinuityCursor(plan);
 const old=plan.adm_operational.first_wave.flatMap(b=>b.items.map(x=>x.id)).slice(0,80);
 assert.equal(old.filter(x=>x==='gen'||x==='tej').length,0);
 assert.deepEqual(cursor.ids,[...large.slice(0,78).map(x=>x.id),'gen','tej']);
 assert.equal(cursor.initial_fronts,3);assert.equal(cursor.eligible_writer_fronts,3);
 assert.equal(cursor.deferred_writer_fronts,0);assert.equal(cursor.initial_eligible_ids,152);
 assert.equal(cursor.remaining_native_ids,153);assert.ok(!cursor.ids.includes('later'));
 assert.deepEqual(currentContinuityCursor(buildBatches([...tasks].reverse())),cursor);
 assert.deepEqual(plan,before);assert.equal(plan.new_pass,0);
});
test('STEM-08: cursor capacity reports deferred writer fronts explicitly without discarding native work',()=>{
 const tasks=Array.from({length:90},(_,i)=>task('id-'+String(i).padStart(3,'0'),'scope-'+String(i).padStart(3,'0'),'COMPLETE_CRITERIA',['G']));
 const plan=buildBatches(tasks),cursor=currentContinuityCursor(plan);
 assert.equal(cursor.initial_fronts,80);assert.equal(cursor.eligible_writer_fronts,90);assert.equal(cursor.deferred_writer_fronts,10);
 assert.equal(cursor.remaining_native_ids,90);assert.equal(cursor.initial_eligible_ids,90);
 assert.deepEqual(cursor.ids,tasks.slice(0,80).map(t=>t.id));
 assert.equal(currentContinuityCursor(plan,1).deferred_writer_fronts,89);
 assert.equal(currentContinuityCursor(buildBatches([])).eligible_writer_fronts,0);
 const smaller=currentContinuityCursor(buildBatches(tasks.slice(0,3)));
 assert.deepEqual(smaller.ids,tasks.slice(0,3).map(t=>t.id));assert.equal(smaller.deferred_writer_fronts,0);
});

test('STEM-05/06: native cursor rejects coercible non-string hashes even when first wave agrees',()=>{
 const plan=buildBatches([task('a','Célula','COMPLETE_CRITERIA',['B'])]);
 assert.deepEqual(currentContinuityCursor(plan).ids,['a']);
 for(const bad of [['a'.repeat(64)],null,{},64,'A'.repeat(64)]){
  const forged=structuredClone(plan);
  forged.batches[0].items[0].content_sha256=bad;
  forged.adm_operational.first_wave[0].items[0].content_sha256=bad;
  assert.throws(()=>currentContinuityCursor(forged),/invalid native cursor identity/);
 }
 assert.deepEqual(currentContinuityCursor(plan).ids,['a']);
});

test('STEM-06: mutually consistent forged batches and wave cannot bypass native stage and criterion contracts',()=>{
 const plan=buildBatches([task('a','Célula','COMPLETE_CRITERIA',['B','G'])]);
 assert.deepEqual(currentContinuityCursor(plan).ids,['a']);
 for(const mutate of [
  b=>b.stage='UNKNOWN',
  b=>b.stage='SUBMIT_NATIVE_ADJUDICATION',
  b=>b.criteria=[],
  b=>b.criteria=['B','B'],
  b=>b.criteria=['X'],
  b=>b.criteria=['G','B'],
  b=>b.family=[],
  b=>b.family=' '
 ]){
  const x=structuredClone(plan);
  mutate(x.batches[0]);x.adm_operational.first_wave=[structuredClone(x.batches[0])];
  assert.throws(()=>currentContinuityCursor(x),/invalid native batch/);
 }
 for(const limit of [0,451,1.5,'450']){
  assert.throws(()=>currentContinuityCursor({...plan,batch_limit:limit}),/invalid native batch limit/);
 }
 const x=structuredClone(plan);x.adm_operational.admission_candidates=1;
 assert.throws(()=>currentContinuityCursor(x),/inconsistent native admission priority/);
 const y=structuredClone(plan);y.adm_operational.proposal_allowed_in_observed_scope=false;
 assert.throws(()=>currentContinuityCursor(y),/inconsistent native admission priority/);
 const ready=buildBatches([task('r','Célula','SUBMIT_NATIVE_ADJUDICATION',[])]);
 assert.deepEqual(currentContinuityCursor(ready).ids,['r']);
});

test('STEM-06 DC: cursor rejects a coherent reordered lane that conceals admission',()=>{
 const plan=buildBatches([task('admit','Célula','SUBMIT_NATIVE_ADJUDICATION',[]),
  task('repair','Célula','REPAIR',['G']),task('other','Genética','COMPLETE_CRITERIA',['B'])],1);
 assert.deepEqual(currentContinuityCursor(plan).ids,['admit','other']);
 const forged=structuredClone(plan);
 forged.batches=[forged.batches[2],forged.batches[1],forged.batches[0]];
 forged.adm_operational.writer_lanes=[
  {writer_scope:JSON.stringify(['naturales','Biología','Célula']),serial_batch_indices:[0,2]},
  {writer_scope:JSON.stringify(['naturales','Biología','Genética']),serial_batch_indices:[1]}];
 forged.adm_operational.first_wave=[forged.batches[0],forged.batches[1]];
 assert.throws(()=>currentContinuityCursor(forged),/invalid native batch priority order/);
 assert.deepEqual(currentContinuityCursor(plan).ids,['admit','other']);
});

test('STEM-06 DC: serial splits and item order preserve native priority',()=>{
 const tasks=['a','b','c'].map(id=>task(id,'Célula','COMPLETE_CRITERIA',['B']));
 const plan=buildBatches(tasks,2);
 assert.deepEqual(currentContinuityCursor(plan).ids,['a','b']);
 const reorder=structuredClone(plan);
 reorder.batches[0].items.reverse();
 reorder.adm_operational.first_wave=[structuredClone(reorder.batches[0])];
 assert.throws(()=>currentContinuityCursor(reorder),/invalid native item order/);
 const split=structuredClone(plan);
 split.batches[1].items.unshift(split.batches[0].items.pop());
 split.adm_operational.first_wave=[structuredClone(split.batches[0])];
 assert.throws(()=>currentContinuityCursor(split),/invalid native batch partition/);
 const cross=structuredClone(plan);
 [cross.batches[0].items[0],cross.batches[1].items[0]]=[cross.batches[1].items[0],cross.batches[0].items[0]];
 cross.batches[0].items.reverse();
 cross.adm_operational.first_wave=[structuredClone(cross.batches[0])];
 assert.throws(()=>currentContinuityCursor(cross),/invalid native item order/);
 assert.deepEqual(currentContinuityCursor(buildBatches(tasks.slice(2),2)).ids,['c']);
});

test('STEM-06 DC: distinct native groups with equal collation remain valid',()=>{
 const tasks=[task('a','Célula','COMPLETE_CRITERIA',['B']),
  {...task('b','Célula','COMPLETE_CRITERIA',['B']),family:'null'}];
 const plan=buildBatches(tasks,2);
 assert.equal(plan.batches.length,2);
 assert.deepEqual(currentContinuityCursor(plan).ids,['a']);
 assert.equal(currentContinuityCursor(plan).remaining_native_ids,2);
});

test('STEM-06 DC: collation-equivalent groups cannot reorder native serial work by input permutation',()=>{
 const tasks=[{...task('a','Célula','COMPLETE_CRITERIA',['B']),family:null},
  {...task('b','Célula','COMPLETE_CRITERIA',['B']),family:'null'},
  {...task('c','Célula','COMPLETE_CRITERIA',['B']),family:null}];
 const plan=buildBatches(tasks,1);
 assert.deepEqual(plan,buildBatches([...tasks].reverse(),1));
 assert.deepEqual(currentContinuityCursor(plan).ids,['a']);
 const forged=structuredClone(plan);
 forged.batches=[forged.batches[1],forged.batches[2],forged.batches[0]];
 forged.adm_operational.first_wave=[structuredClone(forged.batches[0])];
 assert.throws(()=>currentContinuityCursor(forged),/invalid native (batch priority|item) order/);
});
test('STEM-06 DC: equivalent Unicode collation does not make distinct IDs depend on input order',()=>{
 const ids=['e\u0301','é'];
 assert.equal(ids[0].localeCompare(ids[1]),0);
 const tasks=ids.map(id=>task(id,'Célula','COMPLETE_CRITERIA',['B']));
 const plan=buildBatches(tasks,1);
 assert.deepEqual(plan,buildBatches([...tasks].reverse(),1));
 assert.deepEqual(currentContinuityCursor(plan).ids,[ids[0]]);
 const forged=structuredClone(plan);
 forged.batches.reverse();forged.adm_operational.first_wave=[structuredClone(forged.batches[0])];
 assert.throws(()=>currentContinuityCursor(forged),/invalid native item order/);
});
test('STEM-06 DC: native productive capacity excludes resolution-only writers and rejects inconsistent counters',()=>{
 const plan=buildBatches([task('a','Célula','COMPLETE_CRITERIA',['B']),task('b','Tejidos','RESOLVE_BLOCKERS',['G']),task('c','Genética','REVALIDATE',['H'])]);
 const cursor=currentContinuityCursor(plan);
 assert.equal(cursor.eligible_writer_fronts,3);
 assert.equal(cursor.native_productive_fronts,1);assert.equal(cursor.native_front_gap,4);
 assert.deepEqual(cursor.ids,['a','b','c']);
 for(const [field,bad] of [['eligible_fronts',3],['front_gap',0],['front_target',6],['revision','unknown'],['ordinary_moments',1]]){
  const forged=structuredClone(plan);forged.adm_operational[field]=bad;
  assert.throws(()=>currentContinuityCursor(forged),/inconsistent native front capacity/);
 }
 assert.equal(currentContinuityCursor(buildBatches([])).native_productive_fronts,0);
});

test('STEM-06 DC: native continuity snapshot rejects changed HEAD, dependencies or ledger before receipt',()=>{
 const snapshot={checkout:'a'.repeat(40),dependencies:'b'.repeat(64),ledger:'c'.repeat(64)};
 assert.doesNotThrow(()=>assertContinuitySnapshot(snapshot,{...snapshot}));
 for(const field of Object.keys(snapshot)){
  const changed={...snapshot,[field]:'d'.repeat(snapshot[field].length)};
  assert.throws(()=>assertContinuitySnapshot(snapshot,changed),new RegExp('snapshot changed: '+field));
 }
 assert.throws(()=>assertContinuitySnapshot(snapshot,{...snapshot,ledger:['c'.repeat(64)]}),/invalid native continuity snapshot/);
});

test('STEM-06: a large native report binds the writer to one current batch and one branch tip',async()=>{
 const {execFileSync}=await import('node:child_process');
 const {mkdtempSync,mkdirSync,writeFileSync,rmSync}=await import('node:fs');
 const {join}=await import('node:path');
 const {tmpdir}=await import('node:os');
 const {createContinuityAttempt,recordMoment}=await import('../qa/certification/production-batches.mjs');
 const {claimCurrentBatch,readSharedAttempt}=await import('../qa/certification/continuity-cas.mjs');
 const root=mkdtempSync(join(tmpdir(),'paa-cursor-'));
 try{
  const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
  const branch='review',checkout='1'.repeat(40),path='qa/certification/stem-adm-matrix-2026-12-16.json';
  const plan=buildBatches([task('x','Célula','COMPLETE_CRITERIA',['B']),task('y','Genética','COMPLETE_CRITERIA',['A'])]);
  const attempt=createContinuityAttempt({scope:'ADM-PAA-BANK',checkout,branch});
  const first=recordMoment(attempt,{checkout,branch,kind:'M1'});
  git('init','-q','-b',branch);
  mkdirSync(join(root,'reports'));
  mkdirSync(join(root,'qa/certification'),{recursive:true});
  const {createHash}=await import('node:crypto');
  const production_batches_sha256=createHash('sha256').update(JSON.stringify(plan)).digest('hex');
  const report='reports/phuma-certification-continuity.json';
  const receipt={checkout,production_batches:plan,continuity_attempt:first,next:currentContinuityCursor(plan),padding:'a'.repeat(1100000)};
  receipt.productivity={cell_sim:{action:"REVIEW_CURRENT_PAGES",new_pass:0}};
  receipt.next.sac=structuredClone(receipt.productivity.cell_sim);
  const save=value=>writeFileSync(join(root,report),JSON.stringify(value));
  save(receipt);
  writeFileSync(join(root,path),JSON.stringify({checkpoint:{writer_source:{checkout,production_batches_sha256}},continuity_attempt:first,padding:'b'.repeat(1100000)}));
  git('add',path);git('-c','user.name=Test','-c','user.email=qa@example.invalid','commit','-qm','seed');
  git('clone','-q','--bare','.','remote.git');
  const args={cwd:root,remote:join(root,'remote.git'),branch,checkout,writer:'A',ids:['x'],expectHead:git('rev-parse','HEAD')};
  assert.throws(()=>claimCurrentBatch({...args,checkout:'2'.repeat(40)}),/foreign/);
  assert.throws(()=>claimCurrentBatch({...args,ids:['z']}),/outside/);
  assert.throws(()=>claimCurrentBatch({...args,ids:['x','y']}),/cross-batch/);
  for(const mutate of [r=>delete r.next,r=>r.next.sac.new_pass=1,r=>r.next.preparation.inventory_sha256='f'.repeat(64),
   r=>r.next.preparation.groups.pop(),r=>r.next.ids.reverse(),r=>r.continuity_attempt.scope='foreign',
   r=>r.continuity_attempt=createContinuityAttempt({scope:first.scope,checkout,branch})]){
   const stale=structuredClone(receipt);mutate(stale);save(stale);
   assert.throws(()=>claimCurrentBatch(args),/foreign batch receipt|cursor drift/);
   assert.equal(git('ls-remote','remote.git','refs/heads/review').split('\t')[0],args.expectHead);
  }
  save(receipt);
  const won=claimCurrentBatch(args);
  assert.equal(won.status,'CLAIMED');
  assert.equal(claimCurrentBatch({...args,writer:'B'}).status,'CAS_REJECTED');
  assert.throws(()=>claimCurrentBatch({...args,expectHead:won.head,writer:'B'}),/owned/);
  const current=readSharedAttempt({...args,path});
  assert.deepEqual(current.attempt.moments,first.moments);
  assert.equal(current.document.production_batches,undefined);
  assert.equal(current.document.checkpoint.writer_source.production_batches_sha256,production_batches_sha256);
 }finally{rmSync(root,{recursive:true,force:true});}
});
