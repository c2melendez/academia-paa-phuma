import assert from 'node:assert/strict';
import { projectCellV111DistractorRepairs } from './cell-v111-distractor-repairs.mjs';
import { prepareCellStudyNativeAdjudication } from './cell-uni-current-study-dossiers.mjs';
import { readCellR4ScaleSupport } from './cell-uni-procedure-links.mjs';
import { digest } from './incremental-index.mjs';

// Successful isolated browser run. The public selector and the general
// validation of that PR are separate from the eight observed answer paths.
const observedBrowser = {
 checkout:'6f45d08a84f9ab10ad6bec29c89d71e1b704bcfc',
 run:48659436246,
 job:149556063882,
 artifact:16461213579,
 artifact_sha256:'2631c7ecf2fbeaba97fd7690a2bf7dc665ac2a844b4374f2ad824e959b82f196',
 fixture_only:true,
 all_option_paths:[3,0,1,2],
};
const observedHashes=new Map([
 ['adm-estudio-celula-intermedio-034','f7e4ce1594423c052e80069440f4ab045b714b7ebaca6870dcf511a86e4b5d29'],
 ['adm-estudio-celula-intermedio-048','c9452e8d9703254845d4c6e88fdab9bd8a406f1089a50fa45334e25fd90dc4f6'],
]);

// Match individual native decisions to the latest payload before assembling
// a publication batch. A reviewed ID can have a later, unadjudicated version.
export function prepareCellStudyPublicationBatch({ scaleRoot }) {
 assert.ok(scaleRoot,'Play checkout required');
 const repaso=readCellR4ScaleSupport(scaleRoot);
 assert.equal(repaso.authority,'PUBLISHED_R4_SCALE_SUPPORT_NO_PASS','accepted published R4 required');
 const accepted=prepareCellStudyNativeAdjudication();
 const latest=projectCellV111DistractorRepairs();
 const byId=new Map(latest.rows.map(item=>[item.id,item]));
 assert.equal(byId.size,latest.rows.length);
 const ready=[],held=[];
 for(const record of accepted.records){
  const item=byId.get(record.id);
  assert.ok(item&&item.bankRole==='estudio'&&item.level===record.level&&item.objective===record.objective);
  const latestHash=digest(item);
  if(latestHash!==record.reviewed_content_hash){
   const browser=observedHashes.get(record.id)===latestHash?structuredClone(observedBrowser):null;
   held.push({id:record.id,reviewed_content_hash:record.reviewed_content_hash,current_content_hash:latestHash,reason:'SUCCESSOR_REQUIRES_CURRENT_NATIVE_ADJUDICATION',browser});
   continue;
  }
  assert.equal(record.oracle_status,'VERIFIED');
  for(const criterion of 'ABCDEFGH'){
   const assessment=record.criteria[criterion];
   assert.equal(assessment?.status,'ASSESSED_SUFFICIENT');
   assert.ok(assessment.score>=3&&assessment.score<=4);
  }
  ready.push({id:record.id,reviewed_content_hash:latestHash,level:record.level,objective:record.objective});
 }
 return {
  authority:'CELL_STUDY_EXACT_PUBLICATION_PREFLIGHT_NO_PASS',
  repaso_checkout:repaso.checkout,
  ready,
  held,
  blockers:['SCOPED_PAIR_PUBLICATION','E1_PUSH_CI_AND_PUBLICATION_SAME_SHA'],
  new_pass:0,
 };
}
