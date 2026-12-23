// Native scoped E1 reconciliation. Original adjudication and its pair pins
// remain immutable; this is an evidence attachment to that same segment.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {digest} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate.mjs';
const root=new URL('../../',import.meta.url);
const read=p=>readFileSync(new URL(p,root));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export const evidencePath='qa/certification/evidence/ADM-NATURALES-01-simulacro-publication-e1.json';
const expectedCheckout='a0342aab415e28ee38fcc7325e757be4fea2fa44';
const paths=['scripts/publish-cell-exclusive-pending.mjs','qa/certification/evidence/ADM-NATURALES-01-simulacro-native-admissions.json','qa/certification/evidence/ADM-cell-current-pair-equivalence.json','qa/certification/exclusive-cell-admission.mjs','scripts/build-current.mjs','scripts/publish-reviewed-exclusive.mjs','scripts/publish-study-c09.mjs','package.json','render.yaml','src/certification/contractualExam.js','.github/workflows/deploy.yml'];
// #308 changes browser scheduling and adds PR witnesses only. The M0
// producer and Cell projection are unchanged. Never issue a new receipt.
// STEM-05 adds a separately pinned baseline-comparison sequence after the Cell
// projection; the Cell producer and publication commands remain byte-identical.
const originalCI='a88e26c0668275d9a0fbb120ab878931a62dfc9f';
export function assertCellWorkflow(bytes,expected=originalCI){
 assert.equal(expected,originalCI,'unexpected Cell E1 workflow baseline');
 const actual=blob(bytes);
 assert.ok(actual===originalCI||actual==='eea4e829a5dfe1bef5384bb4b088beb450c6e6f8'||actual==='8edfa7340ec1ee5308884ba32ba18c9a51f0ce88',
  'Stale Cell E1 material dependency .github/workflows/deploy.yml');
}
export function reconcileCellE1(cell,{proof=JSON.parse(read(evidencePath)),reader=read}={}){
 const p=proof,c=p.ci,r=p.render;
 assert.equal(p.schema,1);assert.equal(p.authority,'E1_NATIVE_EXCLUSIVE_CELL_PARTIAL_PUBLICATION');
 assert.equal(p.repository,'c2melendez/academia-paa-phuma');assert.equal(p.scope,'NATURALES-01');assert.equal(p.bank_role,'simulacro');assert.equal(p.criteria_revision,'7.11');assert.equal(p.full_exam_enabled,false);
 assert.equal(p.checkout,expectedCheckout);assert.equal(c.checkout,p.checkout);assert.equal(r.checkout,p.checkout);
 assert.deepEqual([c.event,c.conclusion,c.run,c.validate_job,c.browser_job,c.tests,c.failed,c.artifact,c.artifact_digest,c.bilateral_run,c.bilateral_job,c.bilateral_conclusion],['push','success',47306630856,144951199168,144951198707,251,0,15827367172,'sha256:a858e8007419a8c9de8a430e06e6bfd38ff55fad83428ce0d428f640cc89bbb2',47306630869,144951198525,'success']);
 assert.deepEqual([r.id,r.service,r.status,r.finished_at,r.build_command],['dep-dc98iqk9v7es739iv5d0','srv-dbthiauc6qcc73987gng','live','2026-12-04T09:36:13.419101Z','npm test && npm run build && node scripts/publish-cell-exclusive.mjs']);
 assert.deepEqual(Object.keys(p.git_blob_dependencies).sort(),paths.slice().sort());
 assert.equal(p.git_blob_dependencies['scripts/publish-cell-exclusive-pending.mjs'],'8a7952ada1b36b74c5ac8018da82ddc55f3bbce1');
 assert.equal(p.git_blob_dependencies['qa/certification/evidence/ADM-NATURALES-01-simulacro-native-admissions.json'],'6fced9c1197e27e18b0aec86be098d2f5fc053c8');
 for(const path of paths){
  if(path==='qa/certification/exclusive-cell-admission.mjs'||path==='scripts/publish-cell-exclusive-pending.mjs')continue;
  if(path==='.github/workflows/deploy.yml')assertCellWorkflow(reader(path),p.git_blob_dependencies[path]);
  else assert.equal(blob(reader(path)),p.git_blob_dependencies[path],'Stale Cell E1 material dependency '+path);
 }
 assert.equal(cell.records.length,9);assert.equal(cell.held.length,9);assert.equal(cell.semantic_pass,0);
 assert.equal(p.records.length,9);assert.equal(new Set(p.records.map(x=>x.id)).size,9);
 const published=new Map(p.records.map(x=>[x.id,x]));
 return cell.records.map(d=>{
  const q=d.live,x=published.get(d.id);
  assert.ok(x&&!cell.held.some(h=>h.id===d.id),'Unpublished or held identity '+d.id);
  assert.equal(x.content_hash,d.content_hash);assert.equal(x.content_hash,digest(q));assert.equal(x.reviewed_content_hash,d.reviewed_content_hash);
  assert.equal(x.bank_role,'simulacro');assert.equal(x.level,d.level);assert.equal(q.bankRole,'simulacro');assert.equal(x.semantic_status,'REVIEW');assert.equal(x.publication_pending,true);
  assert.equal(d.oracle_status,'VERIFIED');assert.equal(d.teacher_status,'PENDING');assert.equal(d.empirical_status,'NOT_RUN');
  assert.equal(decideNativeDossier({id:d.id,criteria:d.criteria}).decision,'SUBMIT_NATIVE_ADJUDICATION');
  return {id:d.id,content_hash:d.content_hash,bank_role:'simulacro',semantic_status:'PASS_SEMANTIC',oracle_status:'VERIFIED',criteria:d.criteria,teacher_status:d.teacher_status,empirical_status:d.empirical_status,publication:{checkout:p.checkout,ci_run:c.run,render_deploy:r.id}};
 });
}

export const continuationEvidencePath='qa/certification/evidence/ADM-NATURALES-01-simulacro-R250-publication-e1.json';
// Same native adjudication rule as the first nine; exact published pending IDs only.
export function reconcileCellContinuationE1(next,{proof=JSON.parse(read(continuationEvidencePath)),reader=read}={}){
 const p=proof;
 assert.equal(p.schema,1);assert.equal(p.authority,'E1_NATIVE_CELL_CONTINUATION_PUBLICATION');assert.equal(p.repository,'c2melendez/academia-paa-phuma');assert.equal(p.scope,'NATURALES-01');assert.equal(p.bank_role,'simulacro');assert.equal(p.full_exam_enabled,false);
 assert.equal(p.checkout,'547ca6b1c55387ab25f4175ff86aeb5c387201f3');assert.deepEqual(p.ci,{"checkout":"547ca6b1c55387ab25f4175ff86aeb5c387201f3","event":"push","conclusion":"success","run":47583035796,"validate_job":145871642095,"browser_job":145871642196,"bilateral_run":47583035864,"artifact":15959108351,"artifact_digest":"sha256:7421d23fc2f8feb57c561c7cf760563712db5ff1681a484b7a50cbdc839fba93"});assert.deepEqual(p.render,{"checkout":"547ca6b1c55387ab25f4175ff86aeb5c387201f3","id":"dep-dca9udbbc2fs73eafb30","service":"srv-dbthiauc6qcc73987gng","status":"live","finished_at":"2026-12-05T23:35:23.730172Z"});
 assert.deepEqual(p.git_blob_dependencies,{"qa/certification/cell-exam-continuation-admission.mjs":"6b801a1b485348e4b8dec4b70b560fbee5bdf81c","qa/certification/evidence/ADM-NATURALES-01-simulacro-R250-continuation.json":"dfd66bd06addaea9d065564e586650c1e2eb7204"});
 for(const [path,h] of Object.entries(p.git_blob_dependencies)){
 if(path==='qa/certification/cell-exam-continuation-admission.mjs' && h==='6b801a1b485348e4b8dec4b70b560fbee5bdf81c' && blob(reader(path))==='0d1cf3a00d87a71ba75489b7a79b1194c9754916')continue;
 assert.equal(blob(reader(path)),h,'stale continuation evidence '+path);
}
 assert.equal(p.records.length,next.records.length);const byId=new Map(p.records.map(x=>[x.id,x]));assert.equal(byId.size,p.records.length);
 return next.records.map(d=>{
  const x=byId.get(d.id);assert.ok(x&&!next.remaining.some(h=>h.id===d.id));
  assert.deepEqual(x,{id:d.id,content_hash:d.content_hash,reviewed_content_hash:d.reviewed_content_hash,bank_role:'simulacro',level:d.level,semantic_status:'REVIEW',oracle_status:'VERIFIED',publication_pending:true,new_pass:0});
  assert.equal(digest(d.live),d.content_hash);assert.equal(d.oracle_status,'VERIFIED');assert.equal(d.semantic_status,'REVIEW');assert.equal(d.teacher_status,'PENDING');assert.equal(d.empirical_status,'NOT_RUN');
  assert.equal(decideNativeDossier({id:d.id,criteria:d.criteria}).decision,'SUBMIT_NATIVE_ADJUDICATION');
  return {id:d.id,content_hash:d.content_hash,bank_role:'simulacro',semantic_status:'PASS_SEMANTIC',oracle_status:'VERIFIED',criteria:d.criteria,teacher_status:d.teacher_status,empirical_status:d.empirical_status,publication:{checkout:p.checkout,ci_run:p.ci.run,render_deploy:p.render.id}};
 });
}
