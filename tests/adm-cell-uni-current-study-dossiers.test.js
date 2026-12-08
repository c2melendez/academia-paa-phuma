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
