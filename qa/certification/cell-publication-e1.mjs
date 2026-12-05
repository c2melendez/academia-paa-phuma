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
 for(const path of paths)assert.equal(blob(reader(path)),p.git_blob_dependencies[path],'Stale Cell E1 material dependency '+path);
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
