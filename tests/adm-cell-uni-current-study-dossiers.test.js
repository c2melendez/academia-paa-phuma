import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewCurrentCellStudy,recoverCurrentStudyH,recoverCurrentStudyHContinuation,recoverCurrentStudyGScreen,recoverCurrentStudyV111} from '../qa/certification/cell-uni-current-study-dossiers.mjs';
import {projectCellUniCoverageRepairs} from '../qa/certification/cell-uni-coverage-repairs.mjs';
test('six current Study dossiers separate F/H and recover five submissions using v1.11 source contrasts',()=>{
 const r=reviewCurrentCellStudy();assert.deepEqual(r.summary,{ids:6,complete_A_F:6,partial_A_F:0,full_G_pending:0,submission_ready:5,current_H_pending:1,current_H_compatible:5,browser_H_compatible:6,current_PC_candidate_support:6,current_PF_analogue:3,current_PF_depth_review:3,new_pass:0});
 for(const x of r.records){assert.equal(x.semantic_status,'REVIEW');assert.equal(x.criteria.A.status,'ASSESSED_SUFFICIENT');assert.equal(x.criteria.G.status,'ASSESSED_SUFFICIENT');assert.equal(x.new_pass,0);assert.equal(x.decision,x.pending.length?'COMPLETE_CRITERIA':'SUBMIT_NATIVE_ADJUDICATION');}
 assert.equal(recoverCurrentStudyH().filter(x=>x.current).length,5);
 assert.equal(recoverCurrentStudyHContinuation().filter(x=>x.current).length,6);
 assert.deepEqual(r.records.find(q=>q.id.endsWith('intermedio-002')).pending,[]);
 assert.equal(r.records.filter(q=>q.pending.length===0).length,5);
 const advanced=r.records.find(q=>q.id.endsWith('avanzado-026'));
 assert.deepEqual(advanced.pending,['H']);assert.equal(advanced.criteria.F.status,'ASSESSED_SUFFICIENT');
 assert.match(advanced.criteria.H.reason,/demanda compuesta/);
 for(const [suffix,pages] of [['intermedio-034',[27,28,71]],['intermedio-048',[28,73,74]],['avanzado-026',[72,74]]]){
  const q=r.records.find(x=>x.id.endsWith(suffix));
  for(const k of ['F','H']){
   const e=q.criteria[k].evidence.find(x=>x.authority==='ASSISTED_PHUMA_FORM_DEPTH_CONTRAST_NO_PASS');
   assert.equal(e.content_hash,q.content_hash);assert.equal(e.source_sha256,'cd248afe2a90605b1037f3b2fa6d32f070a6a457a6c4830d24b6c6784eaeabf0');assert.equal(e.qualitative_only,true);
   assert.deepEqual(e.anchors.map(a=>a.printed_page),pages);assert.ok(e.anchors.every(a=>a.physical_page===a.printed_page+1&&a.operation));
  }
 }
 assert.ok(r.records.every(q=>q.criteria.H.evidence.some(e=>e.fixture_only===true)&&q.criteria.H.evidence.some(e=>e.pf)));
 const renewed=recoverCurrentStudyHContinuation();assert.equal(renewed.find(x=>x.id.endsWith('intermedio-002')).criterion.evidence[0].artifact,16019978149);assert.ok(renewed.filter(x=>!x.id.endsWith('intermedio-002')).every(x=>x.criterion.evidence[0].artifact===16018213471));
 const muscle=projectCellUniCoverageRepairs().rows.find(q=>q.id.endsWith('intermedio-002')&&q.bankRole==='estudio');
 assert.ok(!muscle.options[muscle.correct].includes('coordinada'));
 const stale=structuredClone(projectCellUniCoverageRepairs());stale.rows[0].prompt+=' alterado';
 assert.throws(()=>reviewCurrentCellStudy({projection:stale}),/stale current study dossier/);
 console.log('ADM_CELL_UNI_CURRENT_STUDY_DOSSIERS '+JSON.stringify(r.summary));
});

test('reuses exact observed G screen without converting zero signals into material PASS',()=>{
 const r=recoverCurrentStudyGScreen();assert.equal(r.length,6);
 for(const x of r){assert.equal(x.criterion.status,'PARTIAL');assert.equal(x.criterion.score,null);assert.equal(x.criterion.evidence[0].compared,697);assert.equal(x.criterion.evidence[0].artifact,16030843346);}
 const dossiers=reviewCurrentCellStudy();for(const x of dossiers.records){const old=r.find(q=>q.id===x.id).criterion;assert.deepEqual(x.criteria.G.evidence.slice(0,old.evidence.length),old.evidence);assert.equal(x.criteria.G.status,'ASSESSED_SUFFICIENT');assert.ok(!x.pending.includes('G'));assert.equal(x.new_pass,0);}
});
test('rejects altered G screen identity, stale focal payload and fabricated counts',async()=>{
 const {readFileSync}=await import('node:fs');
 const receipt=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-cell-uni-current-study-g-screen.json',import.meta.url),'utf8'));
 for(const mutate of [r=>r.records[0].hash='a'.repeat(64),r=>r.records[0].compared=698,r=>r.records[0].signals=[{}],r=>r.records[0].new_pass=1,r=>r.records[1]=r.records[0],r=>r.artifact=1]){
  const bad=structuredClone(receipt);mutate(bad);assert.throws(()=>recoverCurrentStudyGScreen({receipt:bad}));
 }
 const projection=structuredClone(projectCellUniCoverageRepairs());projection.rows[0].prompt+=' alterado';assert.throws(()=>recoverCurrentStudyGScreen({projection}),/stale current Study G scope/);
});

test('current parity evidence is exact, never treated as admission, and rejects mutation',async()=>{
 const {readFileSync}=await import('node:fs');
 const receipt=JSON.parse(readFileSync(new URL('../qa/certification/evidence/ADM-cell-uni-current-study-v111-pc-pf-observed.json',import.meta.url),'utf8'));
 const rows=recoverCurrentStudyV111();assert.equal(rows.length,6);
 assert.equal(rows.filter(x=>x.pf.status==='FORM_DEPTH_REVIEW').length,3);
 for(const x of rows){assert.equal(x.pc.status,'CANDIDATE_SUPPORT_REVIEW');assert.equal(x.new_pass,0);assert.equal(x.evidence.artifact,16116361140);}
 for(const mutate of [r=>r.records[0].content_hash='a'.repeat(64),r=>r.records[0].pc.bridge_hash='b'.repeat(64),r=>r.records[3].pf.status='FORM_ANALOGUE_REVIEW',r=>r.records.pop(),r=>r.new_pass=1]){
  const bad=structuredClone(receipt);mutate(bad);assert.throws(()=>recoverCurrentStudyV111({receipt:bad}),/altered v1.11 parity receipt/);
 }
 const projection=structuredClone(projectCellUniCoverageRepairs());projection.rows[0].prompt+=' alterado';assert.throws(()=>recoverCurrentStudyV111({projection}),/stale v1.11 parity identity/);
});

test('v1.11 repairs the single remaining compound question without modifying 167 other identities',async()=>{
 const {projectCellUniSingleDecisionRepair}=await import('../qa/certification/cell-uni-coverage-repairs.mjs');
 const {digest}=await import('../qa/certification/incremental-index.mjs');
 const before=projectCellUniCoverageRepairs(),after=projectCellUniSingleDecisionRepair();
 const old=new Map(before.rows.map(q=>[q.id,q])),changed=after.rows.filter(q=>digest(q)!==digest(old.get(q.id)));
 assert.equal(changed.length,1);
 const q=changed[0];assert.equal(q.id,'adm-estudio-celula-avanzado-026');assert.equal(q.bankRole,'estudio');assert.equal(q.level,'avanzado');assert.equal(q.objective,'CE-03');
 assert.equal(q.bankVersion,old.get(q.id).bankVersion+1);
 assert.equal(q.candidateOnly,true);assert.equal(q.semantic_status,'REVIEW');assert.equal(after.publication_authorized,false);assert.equal(after.new_pass,0);
 // Independently recover the numbers from the visible stimulus, not the key
 // or generator data. The one question asks for the residual contribution.
 const m=/A produce (\d+) unidades en total, (\d+) de otras vías; B produce (\d+) unidades en total\. Una medición independiente confirma igual aporte mitocondrial en ambos\. ¿Cuántas unidades de ATP aportan las otras vías en el cultivo B\?$/.exec(q.prompt);
 assert.ok(m);const [a,otherA,b]=m.slice(1).map(Number),mito=a-otherA,otherB=b-mito;
 assert.ok(mito>0&&otherB>0);assert.equal(otherB,12);
 const values=q.options.map(x=>{const n=/^(\d+) unidades$/.exec(x);assert.ok(n);return Number(n[1]);});
 assert.equal(new Set(values).size,4);assert.equal(values.filter(x=>x===otherB).length,1);assert.equal(values[q.correct],otherB);
 assert.deepEqual(values.filter((_,i)=>i!==q.correct).sort((a,b)=>a-b),[otherA,b-otherA,mito].sort((a,b)=>a-b));
 assert.equal(Object.keys(q.optionExplanations).length,4);
 for(let i=0;i<4;i++)assert.ok(q.optionExplanations[i].trim());
 assert.deepEqual(after.single_decision_changes,[{...after.single_decision_changes[0],id:q.id,predecessor_hash:digest(old.get(q.id)),content_hash:digest(q),invalidated:[...'ABCDEFGH'],decision:'REVIEW',new_pass:0}]);
 // Old receipts may not silently certify a changed stimulus. The five
 // earlier complete dossiers retain their exact original payloads.
 const historical=reviewCurrentCellStudy();
 assert.equal(historical.summary.submission_ready,5);
 for(const d of historical.records.filter(x=>x.pending.length===0))assert.equal(d.content_hash,digest(after.rows.find(x=>x.id===d.id)));
 assert.throws(()=>reviewCurrentCellStudy({projection:after}),/stale current study dossier/);
 const stale=structuredClone(before);stale.rows[0].prompt+=' alterado';
 assert.throws(()=>projectCellUniSingleDecisionRepair({projection:stale}),/stale single-decision repair scope/);
 console.log('ADM_CELL_V111_SINGLE_DECISION_REPAIR '+JSON.stringify({changed:1,unchanged:167,study:150,exam:18,previous_submission_ready:5,successor_hash:digest(q),new_pass:0}));
});

test('v1.11 consumes executed H/G of the single corrected hash and preserves five submissions',async()=>{
 const {reviewSingleDecisionCellStudy}=await import('../qa/certification/cell-uni-current-study-dossiers.mjs');
 const {projectCellUniSingleDecisionRepair}=await import('../qa/certification/cell-uni-coverage-repairs.mjs');
 const r=reviewSingleDecisionCellStudy(),old=reviewCurrentCellStudy();
 assert.deepEqual(r.summary,{ids:6,submission_ready:6,unchanged_payloads:5,changed_payloads:1,renewed_peer_G:1,new_pass:0});
 assert.equal(r.publication_authorized,false);
 for(const d of r.records){assert.equal(d.semantic_status,'REVIEW');assert.equal(d.new_pass,0);assert.deepEqual(d.pending,[]);assert.equal(d.criteria.B.oracle_status,'VERIFIED');}
 const advanced=r.records.find(x=>x.id.endsWith('avanzado-026'));
 assert.equal(advanced.content_hash,'805538dac5dea1f42d7ad5121fe32c2e0cdd51cbbea86b70678773cc659b06a9');
 assert.equal(advanced.criteria.H.evidence.find(e=>e.fixture_only).artifact,16138648185);
 assert.equal(advanced.criteria.G.evidence.find(e=>e.authority==='SCREEN_ONLY_NO_PASS').compared,698);
 assert.equal(advanced.criteria.G.evidence.find(e=>e.authority==='SCREEN_ONLY_NO_PASS').artifact,16138736745);
 assert.equal(advanced.criteria.B.oracle_kind,'INDEPENDENT_VISIBLE_INTEGER_RECONSTRUCTION');
 for(const q of r.records.filter(x=>!x.id.endsWith('avanzado-026'))){
  const p=old.records.find(x=>x.id===q.id);assert.equal(q.content_hash,p.content_hash);
  if(q.id.endsWith('intermedio-048')){for(const k of 'ABCDEFH')assert.deepEqual(q.criteria[k],p.criteria[k]);assert.equal(q.criteria.G.evidence.at(-1).peer_content_hash,advanced.content_hash);}
  else assert.deepEqual(q,p);
 }
 const stale=structuredClone(projectCellUniSingleDecisionRepair());stale.rows.find(q=>q.id===advanced.id).prompt+=' alterado';
 assert.throws(()=>reviewSingleDecisionCellStudy({projection:stale}),/stale single-decision dossier/);
 assert.throws(()=>reviewSingleDecisionCellStudy({h:{content_hash:advanced.content_hash}}),/altered executed H/);
 assert.throws(()=>reviewSingleDecisionCellStudy({g:{hash:advanced.content_hash,signals:[]}}),/altered executed G/);
 console.log('ADM_CELL_V111_SINGLE_DECISION_DOSSIERS '+JSON.stringify(r.summary));
});

test('native Cell Study segment records six exact accepted adjudications without publishing candidates',async()=>{
 const {prepareCellStudyNativeAdjudication}=await import('../qa/certification/cell-uni-current-study-dossiers.mjs');
 const {readNativeAdmissionSegment,observeNativeSegments}=await import('../qa/certification/native-admission-segment-current.mjs');
 const a=readNativeAdmissionSegment('NATURALES-01','estudio'),r=prepareCellStudyNativeAdjudication();
 assert.equal(r.accepted,6);assert.equal(r.held_study,144);assert.equal(r.semantic_pass,0);assert.equal(r.new_pass,0);assert.equal(r.publication_authorized,false);
 assert.ok(r.records.every(x=>x.semantic_status==='REVIEW'&&x.publication_pending&&x.oracle_status==='VERIFIED'));
 const registry=[{scope:'MAT-ARIT-01',role:'estudio'},{scope:'MAT-ARIT-01',role:'simulacro'},{scope:'NATURALES-01',role:'simulacro'},{scope:'NATURALES-01',role:'estudio'}];
 const observed=observeNativeSegments(registry);assert.equal(observed.segments.at(-1).records,6);assert.equal(observed.new_pass,0);
 for(const mutate of [a=>a.records[0].reviewed_content_hash='0'.repeat(64),a=>a.records.pop(),a=>a.records[0].oracle_status='PENDING',a=>a.records[0].decision='PASS_SEMANTIC',a=>a.publication={status:'live'},a=>a.review.run=1]){
  const bad=structuredClone(a);mutate(bad);assert.throws(()=>prepareCellStudyNativeAdjudication({admission:bad}));
 }
 console.log('ADM_CELL_STUDY_NATIVE_ADJUDICATED '+JSON.stringify({accepted:r.accepted,held:r.held_study,publication_authorized:r.publication_authorized,semantic_pass:r.semantic_pass,new_pass:r.new_pass,blockers:r.blockers}));
});

test('current C09 revisions preserve the exact historical G witness, but reject unrelated drift',async()=>{
 const {historicalSingleWitness}=await import('../qa/certification/cell-uni-current-study-dossiers.mjs');
 const {readFileSync}=await import('node:fs');
 const {createHash}=await import('node:crypto');
 const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 for(const [path,pin] of [['scripts/adm-uni-successors-bilateral.mjs','b013ab04b907696721e3dbfcdaa23881abac8804'],['.github/workflows/adm-uni-successor-bilateral.yml','1b7f828520843c2157b668b68b661bcdacf5a79f'],['.github/workflows/adm-cell-uni-current-h.yml','2185ac330f3f7f86bfdcc1a9e0d5dc4d91916430']]){
  const current=readFileSync(new URL('../'+path,import.meta.url));
  const restored=historicalSingleWitness(path,current);
  assert.equal(gitBlob(restored),pin);
  assert.deepEqual(historicalSingleWitness(path,restored),restored);
  assert.throws(()=>historicalSingleWitness(path,Buffer.concat([current,Buffer.from('\n')])),/stale single-decision witness/);
  assert.throws(()=>historicalSingleWitness(path,Buffer.from(current.toString().replace('name:','name: unexpected ')+ ' drift')),/stale single-decision witness/);
 }
});
