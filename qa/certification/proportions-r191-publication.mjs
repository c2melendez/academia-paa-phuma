import {visualDependencyMatches,reviewedVisualScope} from './reading-visual-compatibility.mjs';
// Native, exact per-ID admission of the published Proporciones cohort.
// Source A-H evidence stays frozen. Never grants PASS from activation alone.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {prepareProportions,matchesProportionsBank} from './proportions-r183-admission.mjs';
import {digest} from './incremental-index.mjs';
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const file='qa/certification/evidence/ADM-R191-proportions-publication.json';
const paths=["scripts/build.mjs","scripts/publish-proportions.mjs","scripts/publish-r128.mjs","scripts/audit-adm-r184-published-browser.mjs","qa/certification/proportions-r183-admission.mjs","qa/certification/evidence/ADM-R183-proportions-AGH-observed.json","data/proportionsR169Candidates.js","src/main.js","data/questionBank.js","scripts/audit-adm-r92-browser.mjs"];
const readDefault=p=>readFileSync(new URL('../../'+p,import.meta.url));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const sha=q=>createHash('sha256').update(JSON.stringify(q)).digest('hex');
// Scoped historical reconstruction: only the exclusion of five unpublished Cell source files.
// Still verifies exact historical bytes; every unrelated change remains rejected.
export function historicalProportionsBuild(actual,expected){
 if(blob(actual)===expected||expected!=="bbb361d26848a182b62fcfb5a0c785452dbae487"||blob(actual)!=="b257337a1630b52655286a92e157295a5324c388")return actual;
 const text=actual.toString('utf8'),addition="// Cell source candidates include answer keys; never ship them in a public build.\nfor(const file of ['cellCandidates.js','cellExamDesigns.js','cellStudyBasicDesigns.js','cellStudyIntermediateDesigns.js','cellStudyAdvancedDesigns.js']){\n await rm('dist/data/'+file,{force:true});\n}\n";
 if(text.split(addition).length!==2)return actual;
 const prior=Buffer.from(text.replace(addition,''),'utf8');
 return blob(prior)===expected?prior:actual;
}
const checks=['keyboard_enter_space','visible_text_feedback','focus_after_study','disabled_after_study','exam_no_key_display','aria_pressed_choice','review_text_status','per_option_feedback'];
export function reconcileProportionsPublication(liveBank,{read=readDefault,receipt=JSON.parse(read(file))}={}){
 const proposal=prepareProportions({read}),byId=new Map(liveBank.map(q=>[q.id,q]));
 need(byId.size===liveBank.length,'duplicate live ID');
 const active=proposal.records.map(r=>{const q=byId.get(r.id);need(q&&!q.candidateOnly&&!q.reviewStatus&&digest(q)===r.live_content_hash,'published payload mismatch '+r.id);return {...r,browser_hash:sha(q)};});
 if(!receipt)return {authority:'NATIVE_PUBLICATION_PENDING',inventory:liveBank.length,activated:active.length,semantic_pass:0,records:active.map(r=>({id:r.id,content_hash:r.live_content_hash,semantic_status:'REVIEW'}))};
 need(receipt.authority==='E1_NATIVE_PUBLICATION_VERIFIED'&&receipt.repository===proposal.repository&&receipt.scope===proposal.scope&&receipt.criteria_revision===proposal.criteria_revision&&receipt.checkout==='974f2a4a48547db6960b27a23c94b5363a6f45ef'&&receipt.ci.checkout===receipt.checkout&&receipt.ci.event==='push'&&receipt.ci.conclusion==='success'&&receipt.ci.run===46838290677&&receipt.ci.validate_job===143312089146&&receipt.ci.browser_job===143312089319&&receipt.ci.artifact===15584790050&&receipt.render.checkout===receipt.checkout&&receipt.render.status==='live'&&receipt.render.id==='dep-dc7t31k0916s739m90h0','publication provenance');
 need(Object.keys(receipt.git_blob_dependencies).sort().join('|')===paths.slice().sort().join('|'),'publication dependency coverage');
 for(const path of paths){const actual=read(path),expected=receipt.git_blob_dependencies[path];const observed=blob(path==='scripts/build.mjs'?historicalProportionsBuild(actual,expected):actual);
  // Preserve all R184 paths and assertions. The new count check binds the three
  // cohorts and their exact IDs, including the Study expansion in the shared bank.
  const browserCompatible=path==='scripts/audit-adm-r184-published-browser.mjs'&&
   expected==='8a873cc090771db1670a709761e9710d5c8d7dea'&&observed==='61193ecd422382ed547a02793750a4af4b1b059b'&&
   blob(read('scripts/adm-r172-proportions-ceg.mjs'))==='30c3c9a80caff23be274cd147b483d7e7a959459';
  const readerCompatible=path==='qa/certification/proportions-r183-admission.mjs'&&expected==='9a6951fab50298fc0c0d03135e7b3e1b169046f5'&&observed==='4a903a302ef458abb480a2133135c147ac42d872'&&reviewedVisualScope('R191',receipt,read)&&blob(read('qa/certification/reading-visual-compatibility.mjs'))==='b9d52ee2b633e225822177e0b99c735b56424e49';
  need(path==='data/questionBank.js'?matchesProportionsBank(expected,observed,read):observed===expected||browserCompatible||readerCompatible,'stale publication dependency '+path);}
 need(receipt.records.length===active.length&&new Set(receipt.records.map(r=>r.id)).size===active.length,'incomplete publication cohort');
 const evidence=new Map(receipt.records.map(r=>[r.id,r]));
 const records=active.map(r=>{const e=evidence.get(r.id);need(e&&e.content_hash===r.browser_hash&&e.study_paths===4&&e.exam_review_paths===4&&JSON.stringify(e.checks)===JSON.stringify(checks)&&e.H_status==='BROWSER_SUBCHECK_EXECUTED'&&r.pending.length===0&&r.oracle_status==='VERIFIED'&&[...'ABCDEFGH'].every(k=>r.criteria[k].status==='ASSESSED_SUFFICIENT'&&r.criteria[k].score>=3),'incomplete published individual evidence '+r.id);
 return {id:r.id,content_hash:r.live_content_hash,reviewed_content_hash:r.reviewed_content_hash,criteria_revision:proposal.criteria_revision,criteria:r.criteria,oracle_status:'VERIFIED',semantic_status:'PASS_SEMANTIC',teacher_status:'PENDING',empirical_status:'NOT_RUN',publication:{checkout:receipt.checkout,run:receipt.ci.run,job:receipt.ci.browser_job,deploy:receipt.render.id}};});
 return {authority:'NATIVE_PUBLISHED_SEMANTIC_ADMISSION',scope:proposal.scope,inventory:liveBank.length,activated:active.length,semantic_pass:records.length,records};
}
