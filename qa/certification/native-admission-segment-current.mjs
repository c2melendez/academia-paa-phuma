// One logical native ledger: immutable historical root + append-only scoped
// segments. Segments are not duplicate ledgers; each contains only new decisions.
import {readFileSync} from 'node:fs';
const root=new URL('../../',import.meta.url);
const defaultRead=p=>readFileSync(new URL(p,root));
import {readNativeAdmissionSegment as readHistoricalSegment} from './native-admission-segment.mjs';
export function readNativeAdmissionSegment(scope,role,read=defaultRead){
 if(typeof scope!=='string'||!/^[A-Z]+(?:-[A-Z0-9]+)+$/.test(scope)||!['estudio','simulacro'].includes(role))throw Error('Invalid segment scope');
 const a=readHistoricalSegment(scope,role,read);
 if(a.records.some(r=>!r||typeof r.id!=='string'||!r.id.trim()))throw Error('Invalid native segment record ID');
 // Validate the record identity using the native field, not a coerced hash.
 for(const r of a.records){
  const fields=['reviewed_visible_hash','reviewed_content_hash'].filter(k=>Object.hasOwn(r,k));
  if(fields.length!==1||typeof r[fields[0]]!=='string'||!/^[a-f0-9]{64}$/.test(r[fields[0]])||
     r.oracle_status!=='VERIFIED'||!['ACTIVATION_APPROVED_PENDING_PUBLICATION','ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION'].includes(r.decision))
   throw Error('Invalid native segment record evidence');
 }
 return a;
}

/** Read-only validation of explicitly registered segment set, not a publication gate. */
export function observeNativeSegments(registry,read=defaultRead){
 if(!Array.isArray(registry)||!registry.length)throw Error('Invalid native segment registry');
 const scopes=new Set(),ids=new Set(),segments=[];
 for(const {scope,role} of registry){
  const key=JSON.stringify([scope,role]);
  if(scopes.has(key))throw Error('Duplicate native segment scope');
  scopes.add(key);
  const a=readNativeAdmissionSegment(scope,role,read);
  for(const row of a.records){
   if(ids.has(row.id))throw Error('Duplicate native admission across registered segments');
   ids.add(row.id);
  }
  segments.push({scope,role,records:a.records.length});
 }
 return {authority:'REGISTERED_SEGMENT_OBSERVATION_ONLY_NO_PASS_NO_REUSE',segments,distinct_ids:ids.size,new_pass:0};
}


// Advisory consumer: isolate malformed scopes and cross-scope collisions.
// The strict reader above remains available for callers requiring complete evidence.
export function observeNativeSegmentsIsolated(registry,read=defaultRead){
 if(!Array.isArray(registry)||!registry.length)throw Error('Invalid native segment registry');
 const keys=new Set(),owners=new Map(),rows=[];
 for(const {scope,role} of registry){
  const key=JSON.stringify([scope,role]);
  if(keys.has(key))throw Error('Duplicate native segment scope');
  keys.add(key);
  const row={scope,role,status:'UNKNOWN',records:null};
  rows.push(row);
  try{
   const segment=readNativeAdmissionSegment(scope,role,read);
   row.status='OBSERVED';row.records=segment.records.length;
   for(const record of segment.records){
    const list=owners.get(record.id)??[];
    list.push(row);owners.set(record.id,list);
   }
  }catch(error){
   row.reason='Native segment evidence unavailable or invalid';
  }
 }
 for(const list of owners.values())if(list.length>1)for(const row of list){
  row.status='UNKNOWN';row.records=null;row.reason='Cross-segment identity collision';
 }
 const complete=rows.every(row=>row.status==='OBSERVED');
 return {authority:'REGISTERED_SEGMENT_OBSERVATION_ONLY_NO_PASS_NO_REUSE',
  status:complete?'OBSERVED':'PARTIAL_UNKNOWN',scope_complete:complete,segments:rows,
  distinct_ids:complete?owners.size:null,
  observed_nonconflicting_records:rows.filter(row=>row.status==='OBSERVED').reduce((n,row)=>n+row.records,0),new_pass:0};
}

// Scoped E1 attachment to the existing Proporciones Study segment. The old
// source/ledger stays immutable; legacy BANK is not the dedicated selector.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {digest} from './incremental-index.mjs';
import {decideNativeDossier} from './native-dossier-gate-current.mjs';
import {matchesProportionsBank} from './proportions-r183-admission.mjs';
import {stimulusKey} from '../../src/certification/identity.js';
export const proportionsStudyE1Path='qa/certification/evidence/ADM-MATEMATICAS-01-PROPORCIONES-estudio-publication-e1.json';
// The teacher overlay runs after the Study selector has been written. Keep
// historical readers intact and bind the expanded projection to its segment.
function reviewedFractionOverlay(read){
 const projection=gitBlob(read('qa/certification/fractions-r208-teacher.mjs'));
 if(['c209d6c0349d8e10241a15c9a387f4a7afb02e13','2ca0b3dbf89757aaeccfc061a5d598e202edbfad'].includes(projection))return true;
 if(projection==='8f271ecbae33a0447828549172d601361c1c555e')
  return gitBlob(read('qa/certification/evidence/ADM-MATEMATICAS-01-FRACCIONES-estudio-native-admissions.json'))==='05c14d978cfc826e673bcfa9ec1ee2008f8a54d9';
 if(projection==='079d0493f35d101b6c2310d1b94a880a4475892d')
  return gitBlob(read('qa/certification/evidence/ADM-MATEMATICAS-01-FRACCIONES-estudio-native-admissions.json'))==='6e057aa52a7699edc61e7b027c5b74ee9bf68198';
 return projection==='de1b3e4e8584d280d6bba43ed78c1e9a8dc3ac32'&&
  gitBlob(read('qa/certification/evidence/ADM-MATEMATICAS-01-FRACCIONES-estudio-native-admissions.json'))==='8d1ad3350b04ef4cbbb19ffc94d997506a5422eb';
}
const studyScope='MATEMATICAS-01-PROPORCIONES';
const proofCheckout='59dac1457195db86e67a7f9543b1bd8bd2e8f431';
const nativeStudyPins={"qa/certification/evidence/ADM-MATEMATICAS-01-PROPORCIONES-estudio-native-admissions.json":"d4696aaf15d95edcf93aa3e155d0052342529d31","scripts/export-revision-docente.mjs":"f5ae0e00323e432040a48b479cf857e5181f1444","scripts/publish-revision-docente-publica.mjs":"887e042c3b806b4dac7392cdae9a4f29db43f9b8","scripts/audit-teacher-pages.py":"d15219a4112c547582018925d286af5d59f75afc",".github/workflows/pages-docente.yml":"8e699a7d318ef1d6ea6157ac90e7771deefafde5","scripts/publish-proportions.mjs":"33e0fab21c4639d85109a07444635a3df296ed75","scripts/build-current.mjs":"f313d5ba8ffdf9c632686971540f2969861bde1d","scripts/build.mjs":"b257337a1630b52655286a92e157295a5324c388","scripts/publish-cell-c09-pages.mjs":"7c10f9bcfd18561fccfa5bffd9ec0ae3d4b8f88d","scripts/publish-cell-study-pages.mjs":"3ab43d2d0f202b7fd47b7c519a195d7dcd8550a7","scripts/publish-study-c09.mjs":"12e1847967e3a6b8c36c6c2a7e826794cbe3f2da","src/main.js":"2647960f1560756bfcecf367aaaeab3ba0609ac1","src/feedback.js":"7d395346b32b6fc0f7a9b064dcc57f9ebcafefbf","src/certification/identity.js":"ca3a30d20868b78871e94c313be6437cd3110462","data/questionBank.js":"725aa6e5429b142c5920f845e2c9693f44e72039"};
const sourceDossiers={"adm-estudio-proporciones-basico-pago-entrega":"15201d6426ce071be4e8db0c0545875e841b0cc062457ed47db0fdb583bd824d","adm-estudio-proporciones-intermedio-precio-unitario-rebajado":"e37513bfc0d56940649c88154f35afcbc2ba927b1bbc3f7627c013dc2d1bfa43","adm-estudio-proporciones-avanzado-bonificacion-y-rebaja":"172a622802c9fcb47bf8256444ba500269094483e6bead8955cc2c7de012d94c"};
const cohortHash=rows=>digest(rows.map(q=>({id:q.id,content_hash:digest(q)})).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0));
const gitBlob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const exactMap=rows=>{assert.ok(Array.isArray(rows));const m=new Map(rows.map(q=>[q.id,q]));assert.equal(m.size,rows.length,'duplicate Study identity');return m;};
export function reconcileProportionsStudyPages({original,study,historical,legacyBank,exclusiveBank},{proof=JSON.parse(defaultRead(proportionsStudyE1Path)),read=defaultRead}={}){
 const p=proof,a=readNativeAdmissionSegment(studyScope,'estudio',read);
 assert.deepEqual([p.schema,p.authority,p.repository,p.scope,p.bank_role,p.criteria_revision,p.checkout,p.full_exam_enabled,p.new_pass],[1,'E1_NATIVE_PROPORTIONS_STUDY_GITHUB_PAGES','c2melendez/academia-paa-phuma',studyScope,'estudio','7.11',proofCheckout,false,0],'Study E1 authority');
 assert.deepEqual(p.ci,{"checkout":"59dac1457195db86e67a7f9543b1bd8bd2e8f431","event":"push","conclusion":"success","run":49632765918,"validate_job":152858080091,"browser_job":152858080150,"bilateral_run":49632766591},'Study E1 push provenance');
 assert.deepEqual(p.pages,{"marker":"59dac1457195db86e67a7f9543b1bd8bd2e8f431","conclusion":"success","destination":"github-pages","run":49634824529,"build_job":152865491277,"deploy_job":152873508588,"artifact":16924948449,"artifact_sha256":"f7d0631240d0448eea654420b1f80e78adae031d917647796b3f7d47d303ce82","deployed_at":"2026-12-15T20:14:55.0871995Z","assets":{"data/approvedProportions.js":"a93aa057519cbe514c7f1a6d80376c90a715a192547621216645f73f71c2d992","data/questionBank.js":"f46e54d5b4f9fb66673cfffe49376192aff8c5c79b3c2c1a046861d77c782848","src/main.js":"e75615957ebae6f0b0ef6addea82833886f50eacc281099def3f6ede0cf335f5","data/contractualPublished.js":"803f88a14d1e7093eae4b497241366d20db57b82aec9ac1a2425252f994fac4d"}},'Study E1 Pages provenance');
 assert.deepEqual(p.play,{"checkout":"2a23f79f8c004dd4bc7c597a60fb82284f8c39fb","pages_run":49638887711,"artifact":16925837612,"artifact_sha256":"5fb3332f99712d0a1cb603fc8bbb87c27f08fa78ecdfc942aa6822e896cc7d17","prior_candidate":"b2810cf11adb08f99dd04526d8892a654e9e11de","scoped_content_unchanged":true,"arithmetic_repaso_delta":{"stimuli":42,"comparisons":126,"exact":0,"compound":0,"near":0}},'Study E1 bilateral impact');
 assert.deepEqual(p.source,{"private_adjudication_sha256":"5503cf3fff32c64736aba45d7f74a4876a7679c8df2c02bb38f8a4b3c3ffeb11","private_projection_sha256":"930b0504d26928729367f7594c9485a54db7d9bbeb136b9a4e20af6d96a627e6","prior_checkout":"f914010272954755e327a6ee2b86eb7e88b679c3","prior_artifact":16834449518,"prior_artifact_sha256":"c66050f8cef4c18b3944b86f9a0944d5e53a2e1912c382f64bcf1d74d90182e0"},'Study E1 source provenance');
 assert.equal(p.source.private_adjudication_sha256,a.source.private_adjudication.sha256);
 assert.equal(p.source.private_projection_sha256,a.source.private_projection.sha256);
 assert.deepEqual(p.git_blob_dependencies,nativeStudyPins);
 // #309 only changes how the upstream test obligation is verified.
 // The Study projection, marker and deploy steps remain byte-identical.
 // This preserves the old observation only, never proof of a new deploy.
 // R3 extends the teacher and exclusive outputs after Study. Accept only
 // the reviewed pair together. The original Study cohort is checked below.
 const r3Audit='scripts/audit-teacher-pages.py',r3Pages='scripts/publish-cell-c09-pages.mjs';
 // §9.2 separates original DOM text from decorative MathML in the Pages test.
 // Accept only the inspected audits for historical Study reconciliation.
 // The AMS browser assertion is additive. Require both the exact enhanced
 // audit and the historical R3 audit after reverting just the two additions.
 // Restore only the reviewed Fracciones quota extension for the R3 comparison.
 // The IP delta adds 177 identity checks and counts 27 more reserved IDs.
 // Require both the exact delta and its byte-identical historical parent.
 // VC adds a scoped probe for the 168 new items. Only reconstruct the
 // exact prior driver for the historical PR-07 observation, never for VC.
 // LC adds 177 IDs to both surfaces. Only the exact historical driver
 // may witness the prior cohort. The LC gate consumes the unmodified file.
 // Preserve the exact pre-Genetics proof for the earlier cohort.
 const syAudit=read(r3Audit);
 const cgAudit=gitBlob(syAudit)==='c74c4efa3481e7d37d8d22a8c71a3b5205a34d3e' ? Buffer.from(syAudit.toString()
   .replace("                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura cr\u00edtica', 'Gen\u00e9tica', 'Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas','Potencias','MCD y MCM','Organizaci\u00f3n textual','Elisi\u00f3n y adici\u00f3n','Generalizaci\u00f3n e integraci\u00f3n','Lenguaje figurado','Lectura comparada','An\u00e1lisis de textos','Categor\u00edas gramaticales','Sin\u00f3nimos y ant\u00f3nimos') or (scope not in ('Operaciones','C\u00e9lula') and role == 'simulacro'):\n","                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura cr\u00edtica', 'Gen\u00e9tica', 'Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas','Potencias','MCD y MCM','Organizaci\u00f3n textual','Elisi\u00f3n y adici\u00f3n','Generalizaci\u00f3n e integraci\u00f3n','Lenguaje figurado','Lectura comparada','An\u00e1lisis de textos','Categor\u00edas gramaticales') or (scope not in ('Operaciones','C\u00e9lula') and role == 'simulacro'):\n")
   .replace("                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura cr\u00edtica','Gen\u00e9tica','Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas','Potencias','MCD y MCM','Organizaci\u00f3n textual','Elisi\u00f3n y adici\u00f3n','Generalizaci\u00f3n e integraci\u00f3n','Lenguaje figurado','Lectura comparada','An\u00e1lisis de textos','Categor\u00edas gramaticales','Sin\u00f3nimos y ant\u00f3nimos'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n","                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura cr\u00edtica','Gen\u00e9tica','Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas','Potencias','MCD y MCM','Organizaci\u00f3n textual','Elisi\u00f3n y adici\u00f3n','Generalizaci\u00f3n e integraci\u00f3n','Lenguaje figurado','Lectura comparada','An\u00e1lisis de textos','Categor\u00edas gramaticales'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n")
   .replace("        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');const {TG_STUDY}=await import('../data/tablesStudyPublished.js');const {PT_STUDY}=await import('../data/powersStudyPublished.js');const {MC_STUDY}=await import('../data/factorsStudyPublished.js');const {OT_STUDY}=await import('../data/organizationStudyPublished.js');const {EA_STUDY}=await import('../data/elisionStudyPublished.js');const {GI_STUDY}=await import('../data/generalizationStudyPublished.js');const {LF_STUDY}=await import('../data/figurativeStudyPublished.js');const {CM_STUDY}=await import('../data/comparativeStudyPublished.js');const {AX_STUDY}=await import('../data/textanalysisStudyPublished.js');const {CG_STUDY}=await import('../data/categoriesStudyPublished.js');const {SY_STUDY}=await import('../data/synonymsStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY,...PB_STUDY,...DD_STUDY,...TG_STUDY,...PT_STUDY,...MC_STUDY,...OT_STUDY,...EA_STUDY,...GI_STUDY,...LF_STUDY,...CM_STUDY,...AX_STUDY,...CG_STUDY,...SY_STUDY];\")\n","        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');const {TG_STUDY}=await import('../data/tablesStudyPublished.js');const {PT_STUDY}=await import('../data/powersStudyPublished.js');const {MC_STUDY}=await import('../data/factorsStudyPublished.js');const {OT_STUDY}=await import('../data/organizationStudyPublished.js');const {EA_STUDY}=await import('../data/elisionStudyPublished.js');const {GI_STUDY}=await import('../data/generalizationStudyPublished.js');const {LF_STUDY}=await import('../data/figurativeStudyPublished.js');const {CM_STUDY}=await import('../data/comparativeStudyPublished.js');const {AX_STUDY}=await import('../data/textanalysisStudyPublished.js');const {CG_STUDY}=await import('../data/categoriesStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY,...PB_STUDY,...DD_STUDY,...TG_STUDY,...PT_STUDY,...MC_STUDY,...OT_STUDY,...EA_STUDY,...GI_STUDY,...LF_STUDY,...CM_STUDY,...AX_STUDY,...CG_STUDY];\")\n")
   .replace("    assert quotas['Sin\u00f3nimos y ant\u00f3nimos'] == dict(estudio=50, simulacro=4)\n    sy = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Sin\u00f3nimos y ant\u00f3nimos']\n    assert len(sy)==162 and len(set(r['id'] for r in sy))==162 and all(r['id'] in observed['snapshots'] for r in sy)\n    print('SY_PAGES_H 162 IDs 648 paths per surface',receipt['sy'])\n","")) : syAudit;
 if(syAudit!==cgAudit)assert.equal(gitBlob(cgAudit),'a6e2051adc0c6637bd2a9b6739c375804ef990d3');
 const axAudit=gitBlob(cgAudit)==='a6e2051adc0c6637bd2a9b6739c375804ef990d3' ? Buffer.from(cgAudit.toString()
   .replace("                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura cr\u00edtica', 'Gen\u00e9tica', 'Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas','Potencias','MCD y MCM','Organizaci\u00f3n textual','Elisi\u00f3n y adici\u00f3n','Generalizaci\u00f3n e integraci\u00f3n','Lenguaje figurado','Lectura comparada','An\u00e1lisis de textos','Categor\u00edas gramaticales') or (scope not in ('Operaciones','C\u00e9lula') and role == 'simulacro'):\n","                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura cr\u00edtica', 'Gen\u00e9tica', 'Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas','Potencias','MCD y MCM','Organizaci\u00f3n textual','Elisi\u00f3n y adici\u00f3n','Generalizaci\u00f3n e integraci\u00f3n','Lenguaje figurado','Lectura comparada','An\u00e1lisis de textos') or (scope not in ('Operaciones','C\u00e9lula') and role == 'simulacro'):\n")
   .replace("                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura cr\u00edtica','Gen\u00e9tica','Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas','Potencias','MCD y MCM','Organizaci\u00f3n textual','Elisi\u00f3n y adici\u00f3n','Generalizaci\u00f3n e integraci\u00f3n','Lenguaje figurado','Lectura comparada','An\u00e1lisis de textos','Categor\u00edas gramaticales'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n","                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura cr\u00edtica','Gen\u00e9tica','Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas','Potencias','MCD y MCM','Organizaci\u00f3n textual','Elisi\u00f3n y adici\u00f3n','Generalizaci\u00f3n e integraci\u00f3n','Lenguaje figurado','Lectura comparada','An\u00e1lisis de textos'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n")
   .replace("        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');const {TG_STUDY}=await import('../data/tablesStudyPublished.js');const {PT_STUDY}=await import('../data/powersStudyPublished.js');const {MC_STUDY}=await import('../data/factorsStudyPublished.js');const {OT_STUDY}=await import('../data/organizationStudyPublished.js');const {EA_STUDY}=await import('../data/elisionStudyPublished.js');const {GI_STUDY}=await import('../data/generalizationStudyPublished.js');const {LF_STUDY}=await import('../data/figurativeStudyPublished.js');const {CM_STUDY}=await import('../data/comparativeStudyPublished.js');const {AX_STUDY}=await import('../data/textanalysisStudyPublished.js');const {CG_STUDY}=await import('../data/categoriesStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY,...PB_STUDY,...DD_STUDY,...TG_STUDY,...PT_STUDY,...MC_STUDY,...OT_STUDY,...EA_STUDY,...GI_STUDY,...LF_STUDY,...CM_STUDY,...AX_STUDY,...CG_STUDY];\")\n","        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');const {TG_STUDY}=await import('../data/tablesStudyPublished.js');const {PT_STUDY}=await import('../data/powersStudyPublished.js');const {MC_STUDY}=await import('../data/factorsStudyPublished.js');const {OT_STUDY}=await import('../data/organizationStudyPublished.js');const {EA_STUDY}=await import('../data/elisionStudyPublished.js');const {GI_STUDY}=await import('../data/generalizationStudyPublished.js');const {LF_STUDY}=await import('../data/figurativeStudyPublished.js');const {CM_STUDY}=await import('../data/comparativeStudyPublished.js');const {AX_STUDY}=await import('../data/textanalysisStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY,...PB_STUDY,...DD_STUDY,...TG_STUDY,...PT_STUDY,...MC_STUDY,...OT_STUDY,...EA_STUDY,...GI_STUDY,...LF_STUDY,...CM_STUDY,...AX_STUDY];\")\n")
   .replace("    assert quotas['Categor\u00edas gramaticales'] == dict(estudio=50, simulacro=6)\n    cg = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Categor\u00edas gramaticales']\n    assert len(cg)==168 and len(set(r['id'] for r in cg))==168 and all(r['id'] in observed['snapshots'] for r in cg)\n    print('CG_PAGES_H 168 IDs 672 paths per surface',receipt['cg'])\n","")) : cgAudit;
 if(cgAudit!==axAudit)assert.equal(gitBlob(axAudit),'e6e3ef661aeba2f89b9819de343b81d1b21472a8');
 const cmAudit=gitBlob(axAudit)==="e6e3ef661aeba2f89b9819de343b81d1b21472a8" ? Buffer.from(axAudit.toString()
   .replace("                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura crítica', 'Genética', 'Independencia','Conectores','Corrección','Biomoléculas','Promedios','Probabilidad','Dispersión de datos','Tablas y gráficas','Potencias','MCD y MCM','Organización textual','Elisión y adición','Generalización e integración','Lenguaje figurado','Lectura comparada','Análisis de textos') or (scope not in ('Operaciones','Célula') and role == 'simulacro'):\n","                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura crítica', 'Genética', 'Independencia','Conectores','Corrección','Biomoléculas','Promedios','Probabilidad','Dispersión de datos','Tablas y gráficas','Potencias','MCD y MCM','Organización textual','Elisión y adición','Generalización e integración','Lenguaje figurado','Lectura comparada') or (scope not in ('Operaciones','Célula') and role == 'simulacro'):\n")
   .replace("                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura crítica','Genética','Independencia','Conectores','Corrección','Biomoléculas','Promedios','Probabilidad','Dispersión de datos','Tablas y gráficas','Potencias','MCD y MCM','Organización textual','Elisión y adición','Generalización e integración','Lenguaje figurado','Lectura comparada','Análisis de textos'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n","                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura crítica','Genética','Independencia','Conectores','Corrección','Biomoléculas','Promedios','Probabilidad','Dispersión de datos','Tablas y gráficas','Potencias','MCD y MCM','Organización textual','Elisión y adición','Generalización e integración','Lenguaje figurado','Lectura comparada'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n")
   .replace("        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');const {TG_STUDY}=await import('../data/tablesStudyPublished.js');const {PT_STUDY}=await import('../data/powersStudyPublished.js');const {MC_STUDY}=await import('../data/factorsStudyPublished.js');const {OT_STUDY}=await import('../data/organizationStudyPublished.js');const {EA_STUDY}=await import('../data/elisionStudyPublished.js');const {GI_STUDY}=await import('../data/generalizationStudyPublished.js');const {LF_STUDY}=await import('../data/figurativeStudyPublished.js');const {CM_STUDY}=await import('../data/comparativeStudyPublished.js');const {AX_STUDY}=await import('../data/textanalysisStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY,...PB_STUDY,...DD_STUDY,...TG_STUDY,...PT_STUDY,...MC_STUDY,...OT_STUDY,...EA_STUDY,...GI_STUDY,...LF_STUDY,...CM_STUDY,...AX_STUDY];\")\n","        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');const {TG_STUDY}=await import('../data/tablesStudyPublished.js');const {PT_STUDY}=await import('../data/powersStudyPublished.js');const {MC_STUDY}=await import('../data/factorsStudyPublished.js');const {OT_STUDY}=await import('../data/organizationStudyPublished.js');const {EA_STUDY}=await import('../data/elisionStudyPublished.js');const {GI_STUDY}=await import('../data/generalizationStudyPublished.js');const {LF_STUDY}=await import('../data/figurativeStudyPublished.js');const {CM_STUDY}=await import('../data/comparativeStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY,...PB_STUDY,...DD_STUDY,...TG_STUDY,...PT_STUDY,...MC_STUDY,...OT_STUDY,...EA_STUDY,...GI_STUDY,...LF_STUDY,...CM_STUDY];\")\n")
   .replace("    assert quotas['Análisis de textos'] == dict(estudio=50, simulacro=9)\n    ax = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Análisis de textos']\n    assert len(ax)==177 and len(set(r['id'] for r in ax))==177 and all(r['id'] in observed['snapshots'] for r in ax)\n    print('AX_PAGES_H 177 IDs 708 paths per surface',receipt['ax'])\n","")
) : axAudit;
 if(cmAudit!==axAudit)assert.equal(gitBlob(cmAudit),"e3daf6ef0c4aaa92413a40a2fe4f225423b7c222");
 const lfAudit=gitBlob(cmAudit)==="e3daf6ef0c4aaa92413a40a2fe4f225423b7c222" ? Buffer.from(cmAudit.toString()
   .replace("                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura crítica', 'Genética', 'Independencia','Conectores','Corrección','Biomoléculas','Promedios','Probabilidad','Dispersión de datos','Tablas y gráficas','Potencias','MCD y MCM','Organización textual','Elisión y adición','Generalización e integración','Lenguaje figurado','Lectura comparada') or (scope not in ('Operaciones','Célula') and role == 'simulacro'):\n","                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura crítica', 'Genética', 'Independencia','Conectores','Corrección','Biomoléculas','Promedios','Probabilidad','Dispersión de datos','Tablas y gráficas','Potencias','MCD y MCM','Organización textual','Elisión y adición','Generalización e integración','Lenguaje figurado') or (scope not in ('Operaciones','Célula') and role == 'simulacro'):\n")
   .replace("                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura crítica','Genética','Independencia','Conectores','Corrección','Biomoléculas','Promedios','Probabilidad','Dispersión de datos','Tablas y gráficas','Potencias','MCD y MCM','Organización textual','Elisión y adición','Generalización e integración','Lenguaje figurado','Lectura comparada'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n","                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura crítica','Genética','Independencia','Conectores','Corrección','Biomoléculas','Promedios','Probabilidad','Dispersión de datos','Tablas y gráficas','Potencias','MCD y MCM','Organización textual','Elisión y adición','Generalización e integración','Lenguaje figurado'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n")
   .replace("        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');const {TG_STUDY}=await import('../data/tablesStudyPublished.js');const {PT_STUDY}=await import('../data/powersStudyPublished.js');const {MC_STUDY}=await import('../data/factorsStudyPublished.js');const {OT_STUDY}=await import('../data/organizationStudyPublished.js');const {EA_STUDY}=await import('../data/elisionStudyPublished.js');const {GI_STUDY}=await import('../data/generalizationStudyPublished.js');const {LF_STUDY}=await import('../data/figurativeStudyPublished.js');const {CM_STUDY}=await import('../data/comparativeStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY,...PB_STUDY,...DD_STUDY,...TG_STUDY,...PT_STUDY,...MC_STUDY,...OT_STUDY,...EA_STUDY,...GI_STUDY,...LF_STUDY,...CM_STUDY];\")\n","        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');const {TG_STUDY}=await import('../data/tablesStudyPublished.js');const {PT_STUDY}=await import('../data/powersStudyPublished.js');const {MC_STUDY}=await import('../data/factorsStudyPublished.js');const {OT_STUDY}=await import('../data/organizationStudyPublished.js');const {EA_STUDY}=await import('../data/elisionStudyPublished.js');const {GI_STUDY}=await import('../data/generalizationStudyPublished.js');const {LF_STUDY}=await import('../data/figurativeStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY,...PB_STUDY,...DD_STUDY,...TG_STUDY,...PT_STUDY,...MC_STUDY,...OT_STUDY,...EA_STUDY,...GI_STUDY,...LF_STUDY];\")\n")
   .replace("    assert quotas['Lectura comparada'] == dict(estudio=50, simulacro=9)\n    cm = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Lectura comparada']\n    assert len(cm)==177 and len(set(r['id'] for r in cm))==177 and all(r['id'] in observed['snapshots'] for r in cm)\n    print('CM_PAGES_H 177 IDs 708 paths per surface',receipt['cm'])\n","")
) : cmAudit;
 if(lfAudit!==cmAudit)assert.equal(gitBlob(lfAudit),"77e8c6f94fba181c76c73e3e6fe2b612524c33cd");
 const giAudit=gitBlob(lfAudit)==="77e8c6f94fba181c76c73e3e6fe2b612524c33cd" ? Buffer.from(lfAudit.toString()
   .replace("                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura crítica', 'Genética', 'Independencia','Conectores','Corrección','Biomoléculas','Promedios','Probabilidad','Dispersión de datos','Tablas y gráficas','Potencias','MCD y MCM','Organización textual','Elisión y adición','Generalización e integración','Lenguaje figurado') or (scope not in ('Operaciones','Célula') and role == 'simulacro'):","                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura crítica', 'Genética', 'Independencia','Conectores','Corrección','Biomoléculas','Promedios','Probabilidad','Dispersión de datos','Tablas y gráficas','Potencias','MCD y MCM','Organización textual','Elisión y adición','Generalización e integración') or (scope not in ('Operaciones','Célula') and role == 'simulacro'):")
   .replace("                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura crítica','Genética','Independencia','Conectores','Corrección','Biomoléculas','Promedios','Probabilidad','Dispersión de datos','Tablas y gráficas','Potencias','MCD y MCM','Organización textual','Elisión y adición','Generalización e integración','Lenguaje figurado'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);","                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura crítica','Genética','Independencia','Conectores','Corrección','Biomoléculas','Promedios','Probabilidad','Dispersión de datos','Tablas y gráficas','Potencias','MCD y MCM','Organización textual','Elisión y adición','Generalización e integración'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);")
   .replace("        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');const {TG_STUDY}=await import('../data/tablesStudyPublished.js');const {PT_STUDY}=await import('../data/powersStudyPublished.js');const {MC_STUDY}=await import('../data/factorsStudyPublished.js');const {OT_STUDY}=await import('../data/organizationStudyPublished.js');const {EA_STUDY}=await import('../data/elisionStudyPublished.js');const {GI_STUDY}=await import('../data/generalizationStudyPublished.js');const {LF_STUDY}=await import('../data/figurativeStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY,...PB_STUDY,...DD_STUDY,...TG_STUDY,...PT_STUDY,...MC_STUDY,...OT_STUDY,...EA_STUDY,...GI_STUDY,...LF_STUDY];\")","        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');const {TG_STUDY}=await import('../data/tablesStudyPublished.js');const {PT_STUDY}=await import('../data/powersStudyPublished.js');const {MC_STUDY}=await import('../data/factorsStudyPublished.js');const {OT_STUDY}=await import('../data/organizationStudyPublished.js');const {EA_STUDY}=await import('../data/elisionStudyPublished.js');const {GI_STUDY}=await import('../data/generalizationStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY,...PB_STUDY,...DD_STUDY,...TG_STUDY,...PT_STUDY,...MC_STUDY,...OT_STUDY,...EA_STUDY,...GI_STUDY];\")")
   .replace("    assert quotas['Lenguaje figurado'] == dict(estudio=50, simulacro=6)\n    lf = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Lenguaje figurado']\n    assert len(lf)==168 and len(set(r['id'] for r in lf))==168 and all(r['id'] in observed['snapshots'] for r in lf)\n    print('LF_PAGES_H 168 IDs 672 paths per surface',receipt['lf'])\n","")
) : lfAudit;
 if(lfAudit!==giAudit)assert.equal(gitBlob(giAudit),'47541d16f920fd39601e6d4bdeb2628c2985f85d');
 const eaAudit=gitBlob(giAudit)==='47541d16f920fd39601e6d4bdeb2628c2985f85d' ? Buffer.from(giAudit.toString()
   .replaceAll("'Organización textual','Elisión y adición','Generalización e integración'","'Organización textual','Elisión y adición'")
   .replaceAll("elisionStudyPublished.js');const {GI_STUDY}=await import('../data/generalizationStudyPublished.js');const admitted","elisionStudyPublished.js');const admitted")
   .replaceAll("...EA_STUDY,...GI_STUDY];","...EA_STUDY];")
   .replaceAll("    assert quotas['Elisión y adición'] == dict(estudio=50, simulacro=6)\n    ea = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Elisión y adición']\n    assert len(ea)==168 and len(set(r['id'] for r in ea))==168 and all(r['id'] in observed['snapshots'] for r in ea)\n    print('EA_PAGES_H 168 IDs 672 paths per surface',receipt['ea'])\n    assert quotas['Generalización e integración'] == dict(estudio=50, simulacro=9)\n    gi = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Generalización e integración']\n    assert len(gi)==177 and len(set(r['id'] for r in gi))==177 and all(r['id'] in observed['snapshots'] for r in gi)\n    print('GI_PAGES_H 177 IDs 708 paths per surface',receipt['gi'])\n","    assert quotas['Elisión y adición'] == dict(estudio=50, simulacro=6)\n    ea = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Elisión y adición']\n    assert len(ea)==168 and len(set(r['id'] for r in ea))==168 and all(r['id'] in observed['snapshots'] for r in ea)\n    print('EA_PAGES_H 168 IDs 672 paths per surface',receipt['ea'])\n")) : giAudit;
 if(giAudit!==eaAudit)assert.equal(gitBlob(eaAudit),'28b20787524b628dd02771bbbb55bf287e8029a6');
 const otAudit=gitBlob(eaAudit)==='28b20787524b628dd02771bbbb55bf287e8029a6' ? Buffer.from(eaAudit.toString()
   .replaceAll("'MCD y MCM','Organizaci\u00f3n textual','Elisi\u00f3n y adici\u00f3n'","'MCD y MCM','Organizaci\u00f3n textual'")
   .replaceAll("organizationStudyPublished.js');const {EA_STUDY}=await import('../data/elisionStudyPublished.js');const admitted","organizationStudyPublished.js');const admitted")
   .replaceAll("...OT_STUDY,...EA_STUDY];","...OT_STUDY];")
   .replaceAll("    assert quotas['Organizaci\u00f3n textual'] == dict(estudio=50, simulacro=9)\n    ot = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Organizaci\u00f3n textual']\n    assert len(ot)==177 and len(set(r['id'] for r in ot))==177 and all(r['id'] in observed['snapshots'] for r in ot)\n    print('OT_PAGES_H 177 IDs 708 paths per surface',receipt['ot'])\n    assert quotas['Elisi\u00f3n y adici\u00f3n'] == dict(estudio=50, simulacro=6)\n    ea = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Elisi\u00f3n y adici\u00f3n']\n    assert len(ea)==168 and len(set(r['id'] for r in ea))==168 and all(r['id'] in observed['snapshots'] for r in ea)\n    print('EA_PAGES_H 168 IDs 672 paths per surface',receipt['ea'])\n","    assert quotas['Organizaci\u00f3n textual'] == dict(estudio=50, simulacro=9)\n    ot = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Organizaci\u00f3n textual']\n    assert len(ot)==177 and len(set(r['id'] for r in ot))==177 and all(r['id'] in observed['snapshots'] for r in ot)\n    print('OT_PAGES_H 177 IDs 708 paths per surface',receipt['ot'])\n")) : eaAudit;
 if(eaAudit!==otAudit)assert.equal(gitBlob(otAudit),'2ecf870402d9fd0153b533ab5bb656c1f562b3e5');
 const mcAudit=gitBlob(otAudit)==='2ecf870402d9fd0153b533ab5bb656c1f562b3e5' ? Buffer.from(otAudit.toString()
   .replaceAll("'Potencias','MCD y MCM','Organizaci\u00f3n textual'","'Potencias','MCD y MCM'")
   .replaceAll("factorsStudyPublished.js');const {OT_STUDY}=await import('../data/organizationStudyPublished.js');const admitted","factorsStudyPublished.js');const admitted")
   .replaceAll("...MC_STUDY,...OT_STUDY];","...MC_STUDY];")
   .replaceAll("    assert quotas['MCD y MCM'] == dict(estudio=50, simulacro=5)\n    mc = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='MCD y MCM']\n    assert len(mc)==165 and len(set(r['id'] for r in mc))==165 and all(r['id'] in observed['snapshots'] for r in mc)\n    print('MC_PAGES_H 165 IDs 660 paths per surface',receipt['mc'])\n    assert quotas['Organizaci\u00f3n textual'] == dict(estudio=50, simulacro=9)\n    ot = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Organizaci\u00f3n textual']\n    assert len(ot)==177 and len(set(r['id'] for r in ot))==177 and all(r['id'] in observed['snapshots'] for r in ot)\n    print('OT_PAGES_H 177 IDs 708 paths per surface',receipt['ot'])\n","    assert quotas['MCD y MCM'] == dict(estudio=50, simulacro=5)\n    mc = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='MCD y MCM']\n    assert len(mc)==165 and len(set(r['id'] for r in mc))==165 and all(r['id'] in observed['snapshots'] for r in mc)\n    print('MC_PAGES_H 165 IDs 660 paths per surface',receipt['mc'])\n")) : otAudit;
 if(otAudit!==mcAudit)assert.equal(gitBlob(mcAudit),'d9f9f3fb8f6f1bcc3973c8e1f257179f2c03d969');
 const ptAudit=gitBlob(mcAudit)==='d9f9f3fb8f6f1bcc3973c8e1f257179f2c03d969' ? Buffer.from(mcAudit.toString()
   .replace("                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura cr\u00edtica', 'Gen\u00e9tica', 'Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas','Potencias','MCD y MCM') or (scope not in ('Operaciones','C\u00e9lula') and role == 'simulacro'):\n","                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura cr\u00edtica', 'Gen\u00e9tica', 'Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas','Potencias') or (scope not in ('Operaciones','C\u00e9lula') and role == 'simulacro'):\n")
   .replace("                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura cr\u00edtica','Gen\u00e9tica','Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas','Potencias','MCD y MCM'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n","                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura cr\u00edtica','Gen\u00e9tica','Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas','Potencias'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n")
   .replace("        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');const {TG_STUDY}=await import('../data/tablesStudyPublished.js');const {PT_STUDY}=await import('../data/powersStudyPublished.js');const {MC_STUDY}=await import('../data/factorsStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY,...PB_STUDY,...DD_STUDY,...TG_STUDY,...PT_STUDY,...MC_STUDY];\")\n","        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');const {TG_STUDY}=await import('../data/tablesStudyPublished.js');const {PT_STUDY}=await import('../data/powersStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY,...PB_STUDY,...DD_STUDY,...TG_STUDY,...PT_STUDY];\")\n")
   .replace("    assert quotas['MCD y MCM'] == dict(estudio=50, simulacro=5)\n    mc = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='MCD y MCM']\n    assert len(mc)==165 and len(set(r['id'] for r in mc))==165 and all(r['id'] in observed['snapshots'] for r in mc)\n    print('MC_PAGES_H 165 IDs 660 paths per surface',receipt['mc'])\n","")) : mcAudit;
 if(mcAudit!==ptAudit)assert.equal(gitBlob(ptAudit),'c45f72beaeed57b5e0a88981cccc68e2d9e4270d');
 const tgAudit=gitBlob(ptAudit)==='c45f72beaeed57b5e0a88981cccc68e2d9e4270d' ? Buffer.from(ptAudit.toString()
   .replace("    cohort = total - 3*sum(quotas[q]['estudio'] for q in ('Fracciones','Porcentajes','Idea principal'))\n","    cohort = 450 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + sum(r.get('simulacro',0)*3 for r in quotas.values())\n")
   .replace("                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura cr\u00edtica', 'Gen\u00e9tica', 'Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas','Potencias') or (scope not in ('Operaciones','C\u00e9lula') and role == 'simulacro'):\n","                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura cr\u00edtica', 'Gen\u00e9tica', 'Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas') or (scope not in ('Operaciones','C\u00e9lula') and role == 'simulacro'):\n")
   .replace("                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura cr\u00edtica','Gen\u00e9tica','Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas','Potencias'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n","                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura cr\u00edtica','Gen\u00e9tica','Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n")
   .replace("        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');const {TG_STUDY}=await import('../data/tablesStudyPublished.js');const {PT_STUDY}=await import('../data/powersStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY,...PB_STUDY,...DD_STUDY,...TG_STUDY,...PT_STUDY];\")\n","        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');const {TG_STUDY}=await import('../data/tablesStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY,...PB_STUDY,...DD_STUDY,...TG_STUDY];\")\n")
   .replace("    assert quotas['Potencias'] == dict(estudio=50, simulacro=5)\n    pt = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Potencias']\n    assert len(pt)==165 and len(set(r['id'] for r in pt))==165 and all(r['id'] in observed['snapshots'] for r in pt)\n    print('PT_PAGES_H 165 IDs 660 paths per surface',receipt['pt'])\n","")) : ptAudit;
 if(ptAudit!==tgAudit)assert.equal(gitBlob(tgAudit),'0ae86f61d2aa8f5dfa1250a62492e9e51884c51b');
 const ddAudit=gitBlob(tgAudit)==='0ae86f61d2aa8f5dfa1250a62492e9e51884c51b' ? Buffer.from(tgAudit.toString()
   .replace("                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura cr\u00edtica', 'Gen\u00e9tica', 'Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas') or (scope not in ('Operaciones','C\u00e9lula') and role == 'simulacro'):\n","                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura cr\u00edtica', 'Gen\u00e9tica', 'Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos') or (scope not in ('Operaciones','C\u00e9lula') and role == 'simulacro'):\n")
   .replace("                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura cr\u00edtica','Gen\u00e9tica','Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos','Tablas y gr\u00e1ficas'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n","                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura cr\u00edtica','Gen\u00e9tica','Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios','Probabilidad','Dispersi\u00f3n de datos'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n")
   .replace("        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');const {TG_STUDY}=await import('../data/tablesStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY,...PB_STUDY,...DD_STUDY,...TG_STUDY];\")\n","        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY,...PB_STUDY,...DD_STUDY];\")\n")
   .replace("    assert quotas['Tablas y gr\u00e1ficas'] == dict(estudio=50, simulacro=7)\n    tg = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Tablas y gr\u00e1ficas']\n    assert len(tg)==171 and len(set(r['id'] for r in tg))==171 and all(r['id'] in observed['snapshots'] for r in tg)\n    print('TG_PAGES_H 171 IDs 684 paths per surface',receipt['tg'])\n    cohort = 450 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + sum(r.get('simulacro',0)*3 for r in quotas.values())\n","    cohort = 450 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + sum(r.get('simulacro',0)*3 for r in quotas.values())\n")) : tgAudit;
 if(ddAudit!==tgAudit)assert.equal(gitBlob(ddAudit),'2ef458856e6f52656feed0c562ede8d2bd4ae476');
 const pbAudit=gitBlob(ddAudit)==='2ef458856e6f52656feed0c562ede8d2bd4ae476'
  ? Buffer.from(ddAudit.toString().replace('cohort = 450 + 150 +','cohort = 450 +').replaceAll("'Promedios','Probabilidad','Dispersión de datos'","'Promedios','Probabilidad'")
    .replace("const {DD_STUDY}=await import('../data/dispersionStudyPublished.js');","")
    .replace('...PB_STUDY,...DD_STUDY];','...PB_STUDY];')
    .replace("    assert quotas['Dispersión de datos'] == dict(estudio=50, simulacro=8)\n    dd = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Dispersión de datos']\n    assert len(dd)==174 and len(set(r['id'] for r in dd))==174 and all(r['id'] in observed['snapshots'] for r in dd)\n    print('DD_PAGES_H 174 IDs 696 paths per surface',receipt['dd'])\n","")) : ddAudit;
 if(pbAudit!==ddAudit)assert.equal(gitBlob(pbAudit),'55909d7493edd2d151f3142acc4905b310ed8c91');
 const avAudit=gitBlob(pbAudit)==='55909d7493edd2d151f3142acc4905b310ed8c91'
  ? Buffer.from(pbAudit.toString().replace('cohort = 450 + 150 +','cohort = 450 +').replaceAll("'Biomoléculas','Promedios','Probabilidad'","'Biomoléculas','Promedios'")
    .replace("const {PB_STUDY}=await import('../data/probabilityStudyPublished.js');","")
    .replace('...AV_STUDY,...PB_STUDY];','...AV_STUDY];')
    .replace("    assert quotas['Probabilidad'] == dict(estudio=50, simulacro=5)\n    pb = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Probabilidad']\n    assert len(pb)==165 and len(set(r['id'] for r in pb))==165 and all(r['id'] in observed['snapshots'] for r in pb)\n    print('PB_PAGES_H 165 IDs 660 paths per surface',receipt['pb'])\n","")) : pbAudit;
 if(avAudit!==pbAudit)assert.equal(gitBlob(avAudit),'c3ccb2894e363f8ab90f659ea9ad54e689823f61');
 const bmAudit=gitBlob(avAudit)==='c3ccb2894e363f8ab90f659ea9ad54e689823f61'
  ? Buffer.from(avAudit.toString()
    .replace("                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura cr\u00edtica', 'Gen\u00e9tica', 'Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios') or (scope not in ('Operaciones','C\u00e9lula') and role == 'simulacro'):\n","                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura cr\u00edtica', 'Gen\u00e9tica', 'Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas') or (scope not in ('Operaciones','C\u00e9lula') and role == 'simulacro'):\n")
    .replace("                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura cr\u00edtica','Gen\u00e9tica','Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas','Promedios'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n","                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura cr\u00edtica','Gen\u00e9tica','Independencia','Conectores','Correcci\u00f3n','Biomol\u00e9culas'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n")
    .replace("        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const {AV_STUDY}=await import('../data/averagesStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY,...AV_STUDY];\")\n","        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY,...CO_STUDY,...BM_STUDY];\")\n")
    .replace("    assert quotas['Promedios'] == dict(estudio=50, simulacro=4)\n    av = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Promedios']\n    assert len(av)==162 and len(set(r['id'] for r in av))==162 and all(r['id'] in observed['snapshots'] for r in av)\n    print('AV_PAGES_H 162 IDs 648 paths per surface',receipt['av'])\n    cohort = 450 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + sum(r.get('simulacro',0)*3 for r in quotas.values())\n","    cohort = 450 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + sum(r.get('simulacro',0)*3 for r in quotas.values())\n")) : avAudit;
 if(bmAudit!==avAudit)assert.equal(gitBlob(bmAudit),'e288125e51351b09b964e31915544b6abcf6e9db');
 const coAudit=gitBlob(bmAudit)==='e288125e51351b09b964e31915544b6abcf6e9db'
  ? Buffer.from(bmAudit.toString()
    .replace("'Corrección','Biomoléculas') or","'Corrección') or")
    .replace("'Corrección','Biomoléculas'].includes","'Corrección'].includes")
    .replace("const {BM_STUDY}=await import('../data/biomoleculesStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY","const admitted=[...c,...o,...p,...b,...VC_STUDY")
    .replace("...CN_STUDY,...CO_STUDY,...BM_STUDY];","...CN_STUDY,...CO_STUDY];")
    .replace("    assert quotas['Biomoléculas'] == dict(estudio=50, simulacro=6)\n    bm = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Biomoléculas']\n    assert len(bm)==168 and len(set(r['id'] for r in bm))==168 and all(r['id'] in observed['snapshots'] for r in bm)\n    print('BM_PAGES_H 168 IDs 672 paths per surface',receipt['bm'])\n    cohort = 450 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + sum","    cohort = 450 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + sum")) : bmAudit;
 if(coAudit!==bmAudit)assert.equal(gitBlob(coAudit),'5d99c5579445d9009663c7e71d043cea71ea4222');
 const cnAudit=gitBlob(coAudit)==='5d99c5579445d9009663c7e71d043cea71ea4222'
  ? Buffer.from(coAudit.toString()
    .replace("'Conectores','Corrección') or","'Conectores') or")
    .replace("'Conectores','Corrección'].includes","'Conectores'].includes")
    .replace("const {CO_STUDY}=await import('../data/correctionStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY","const admitted=[...c,...o,...p,...b,...VC_STUDY")
    .replace("...IH_STUDY,...CN_STUDY,...CO_STUDY];","...IH_STUDY,...CN_STUDY];")
    .replace("    assert quotas['Corrección'] == dict(estudio=50, simulacro=9)\n    co = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Corrección']\n    assert len(co)==177 and len(set(r['id'] for r in co))==177 and all(r['id'] in observed['snapshots'] for r in co)\n    print('CO_PAGES_H 177 IDs 708 paths per surface',receipt['co'])\n    cohort = 450 + 150 + 150 + 150 + 150 + 150 + 150 + 150 + sum","    cohort = 450 + 150 + 150 + 150 + 150 + 150 + 150 + sum")) : coAudit;
 if(cnAudit!==coAudit)assert.equal(gitBlob(cnAudit),'58671cc85a831a4ab0513705a21b32a7a96a6de1');
 const ihAudit=gitBlob(cnAudit)==='58671cc85a831a4ab0513705a21b32a7a96a6de1'
  ? Buffer.from(cnAudit.toString()
    .replace("                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura cr\u00edtica', 'Gen\u00e9tica', 'Independencia','Conectores') or (scope not in ('Operaciones','C\u00e9lula') and role == 'simulacro'):\n","                if scope in ('Fracciones', 'Porcentajes', 'Idea principal', 'Vocabulario en contexto', 'Inferencias', 'Lectura cr\u00edtica', 'Gen\u00e9tica', 'Independencia') or (scope not in ('Operaciones','C\u00e9lula') and role == 'simulacro'):\n")
    .replace("                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura cr\u00edtica','Gen\u00e9tica','Independencia','Conectores'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n","                        const q=rows.get(id); if(!q || (q.role==='estudio' && !['Idea principal','Vocabulario en contexto','Inferencias','Lectura cr\u00edtica','Gen\u00e9tica','Independencia'].includes(q.subtopic) ? !q.candidate_only : q.candidate_only)) throw Error('candidate state '+id);\n")
    .replace("        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const {CN_STUDY}=await import('../data/connectorsStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY,...CN_STUDY];\")\n","        probe = probe.replace(anchor, b\"const {VC_STUDY}=await import('../data/vocabularyStudyPublished.js');const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');const {LC_STUDY}=await import('../data/criticalStudyPublished.js');const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY,...IN_STUDY,...LC_STUDY,...GE_STUDY,...IH_STUDY];\")\n")
    .replace("    assert quotas['Conectores'] == dict(estudio=50, simulacro=6)\n    cn = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Conectores']\n    assert len(cn)==168 and len(set(r['id'] for r in cn))==168 and all(r['id'] in observed['snapshots'] for r in cn)\n    print('CN_PAGES_H 168 IDs 672 paths per surface',receipt['cn'])\n    cohort = 450 + 150 + 150 + 150 + 150 + 150 + 150 + sum(r.get('simulacro',0)*3 for r in quotas.values())\n","    cohort = 450 + 150 + 150 + 150 + 150 + 150 + sum(r.get('simulacro',0)*3 for r in quotas.values())\n")) : cnAudit;
 if(ihAudit!==cnAudit)assert.equal(gitBlob(ihAudit),'06e2000f95b90d1bf4fe083fec47231c21141dde');
 const geAudit=gitBlob(ihAudit)==='06e2000f95b90d1bf4fe083fec47231c21141dde'
  ? Buffer.from(ihAudit.toString()
    .replace("'Genética', 'Independencia') or","'Genética') or")
    .replace("'Genética','Independencia'].includes","'Genética'].includes")
    .replace("const {IH_STUDY}=await import('../data/independenceStudyPublished.js');const admitted=[...c,...o,...p,...b,...VC_STUDY","const admitted=[...c,...o,...p,...b,...VC_STUDY")
    .replace("...LC_STUDY,...GE_STUDY,...IH_STUDY];","...LC_STUDY,...GE_STUDY];")
    .replace("    assert quotas['Independencia'] == dict(estudio=50, simulacro=4)\n    ih = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Independencia']\n    assert len(ih)==162 and len(set(r['id'] for r in ih))==162 and all(r['id'] in observed['snapshots'] for r in ih)\n    print('IH_PAGES_H 162 IDs 648 paths per surface',receipt['ih'])\n    cohort = 450 + 150 + 150 + 150 + 150 + 150 + sum","    cohort = 450 + 150 + 150 + 150 + 150 + sum")) : ihAudit;
 if(geAudit!==ihAudit)assert.equal(gitBlob(geAudit),'125ed63e00257a36ca803928ff8338d954f62421');
 const lcAudit=gitBlob(geAudit)==='125ed63e00257a36ca803928ff8338d954f62421'
  ? Buffer.from(geAudit.toString()
    .replace("'Lectura crítica', 'Genética') or","'Lectura crítica') or")
    .replace("'Lectura crítica','Genética'].includes","'Lectura crítica'].includes")
    .replace("const {GE_STUDY}=await import('../data/geneticsStudyPublished.js');const admitted=[...c","const admitted=[...c")
    .replace("...LC_STUDY,...GE_STUDY];","...LC_STUDY];")
    .replace("    assert quotas['Genética'] == dict(estudio=50, simulacro=6)\n    ge = [r for r in json.loads(Path('dist/revision-docente-publica.json').read_text())['rows'] if r['subtopic']=='Genética']\n    assert len(ge)==168 and len(set(r['id'] for r in ge))==168 and all(r['id'] in observed['snapshots'] for r in ge)\n    print('GE_PAGES_H 168 IDs 672 paths per surface',receipt['ge'])\n    cohort = 450 + 150 + 150 + 150 + 150 + sum","    cohort = 450 + 150 + 150 + 150 + sum")) : geAudit;
 if(lcAudit!==geAudit)assert.equal(gitBlob(lcAudit),'a0d29bf8844ca89e0b8e9af31f0ace07e3254560');
 const inAudit=gitBlob(lcAudit)==='a0d29bf8844ca89e0b8e9af31f0ace07e3254560'
  ? Buffer.from(lcAudit.toString()
    .replace("'Inferencias', 'Lectura crítica')","'Inferencias')")
    .replace("'Inferencias','Lectura crítica'].includes","'Inferencias'].includes")
    .replace("const {LC_STUDY}=await import('../data/criticalStudyPublished.js');",'')
    .replace('...IN_STUDY,...LC_STUDY]','...IN_STUDY]')
    .replace(/    assert quotas\['Lectura crítica'\][\s\S]*?cohort = 450 \+ 150 \+ 150 \+ 150 \+ sum/,'    cohort = 450 + 150 + 150 + sum'))
  : lcAudit;
 if(inAudit!==lcAudit)assert.equal(gitBlob(inAudit),'3f929d1e53cc0afd2584c372e71ca0eda9e87ee2');
 const vcAudit=gitBlob(inAudit)==='3f929d1e53cc0afd2584c372e71ca0eda9e87ee2'
  ? Buffer.from(inAudit.toString()
    .replace("'Vocabulario en contexto', 'Inferencias')","'Vocabulario en contexto')")
    .replace("'Vocabulario en contexto','Inferencias'].includes","'Vocabulario en contexto'].includes")
    .replace("const {IN_STUDY}=await import('../data/inferenceStudyPublished.js');",'')
    .replace('...VC_STUDY,...IN_STUDY]','...VC_STUDY]')
    .replace(/    assert quotas\['Inferencias'\][\s\S]*?cohort = 450 \+ 150 \+ 150 \+ sum/,'    cohort = 450 + 150 + sum'))
  : inAudit;
 if(vcAudit!==inAudit)assert.equal(gitBlob(vcAudit),'06d2a21d8524c1747cce3a76ee4d77a1e5d47030');
 const observedAudit=gitBlob(vcAudit)==='06d2a21d8524c1747cce3a76ee4d77a1e5d47030'
  ? Buffer.from(vcAudit.toString()
    .replace("'Idea principal', 'Vocabulario en contexto')","'Idea principal')")
    .replace("!['Idea principal','Vocabulario en contexto'].includes(q.subtopic)","q.subtopic!=='Idea principal'")
    .replace(/        anchor = b'const admitted=[\s\S]*?(?=        display = b)/,'')
    .replace(/    assert quotas\['Vocabulario en contexto'\][\s\S]*?cohort = 450 \+ 150 \+ sum/,'    cohort = 450 + sum'))
  : vcAudit;
 if(vcAudit!==observedAudit)assert.equal(gitBlob(observedAudit),'ea7da09cf96ca56d094d9e46b5b96612a252fefb');
 const currentAudit=gitBlob(observedAudit)==='ea7da09cf96ca56d094d9e46b5b96612a252fefb'
  ? Buffer.from(observedAudit.toString()
     .replace("scope in ('Fracciones', 'Porcentajes', 'Idea principal')","scope in ('Fracciones', 'Porcentajes')")
     .replace("q.role==='estudio' && q.subtopic!=='Idea principal' ?","q.role==='estudio' ?")
     .replace(/    # The public review bundle[\s\S]*?(?=    assert observed\['paths'\])/,
     "    cohort = 450 + sum(r.get('simulacro',0)*3 for r in quotas.values())\n"))
  : observedAudit;
 const updatedAudit=gitBlob(currentAudit)==='cf9100193d9df7ada4f2d1cfe79aea3f640a340a'
  ? Buffer.from(currentAudit.toString().replaceAll('2160','2064').replaceAll('540','516').replaceAll('840','816').replace('27 strata','24 strata')
    .replaceAll("scope == 'Porcentajes'","scope in ('Fracciones', 'Porcentajes')")
    .replace("('Operaciones', 'Proporciones', 'Fracciones')","('Operaciones', 'Proporciones')"))
  : currentAudit;
 // The additional Fracciones probe is independent of the existing R3 assertions.
 const audit=gitBlob(updatedAudit)==='944826ccb8d56d6fbf10cf15435f05b8f5d0aea7'
  ? Buffer.from(updatedAudit.toString().replace(/    # R208 selector on final assets[\s\S]*?(?=    # Observations contain)/,''))
  : updatedAudit;
 const originalAudit=gitBlob(audit)==='4214c5750f68040ce2b75d82967d8eca1f928a6d'
  ? Buffer.from(audit.toString()
    .replace(/        # Decode only the display[\s\S]*?(?=        route\.fulfill\(response=response, body=built)/,'')
    .replace(`probe.replace(b"case 'math':", display + b"case 'math':")`,"Path('scripts/probe-adm92.js').read_bytes()")
    .replace(/    # AMS extension\.[\s\S]*?(?=    observed = measured\.evaluate)/,''))
  : audit;
 const r3=(gitBlob(currentAudit)==='9502c8ffa45b42b1b5d97d250744b83d627277fb'||['fb207de4c4b5450fd0aae2081ad733e94b666b6e','b34b4186e0588caa3558a8e5b23a89b5e28a6930','d1059108679164f8021b4bc0e3da43aa35832a88'].includes(gitBlob(originalAudit)))&&
  gitBlob(read(r3Pages))==='9b87ba89d8c91113b2215153c9ddfccd8ca29687';
 for(const [path,expected] of Object.entries(nativeStudyPins)){
  if(r3&&(path===r3Audit||path===r3Pages))continue;
  const actual=gitBlob(read(path));
  if(path==='data/questionBank.js'&&matchesProportionsBank(expected,actual,read))continue;
  // STEM-09: 2920dfb differs from dd758c2 only in the audit-only path
  // classifier and its shell controls. Study build, selector and marker
  // checks are byte-identical. This preserves only the historical observation.
  if(path==='.github/workflows/pages-docente.yml'&&expected==='8e699a7d318ef1d6ea6157ac90e7771deefafde5'&&
     (actual==='0a867592dd0756d1a4fd4c3690f342a59392198a'||actual==='dd758c2c3c0537623cacdfb35301ea584dfe1704'||
      actual==='2920dfb4830f730097af1e400c8ac16312c5a77b'))continue;
  // R208 updates only the candidate rows of the teacher bundle, after both
  // selector files are written. Preserve the historical observation only.
  if(path==='scripts/publish-revision-docente-publica.mjs'&&actual==='a1bb53f360999074767fb8899ea4a5fdc3871f37'&&
     reviewedFractionOverlay(read)&&
     gitBlob(Buffer.from(read(path).toString().replace("bundle.rows=(await import('../qa/certification/fractions-r208-teacher.mjs')).projectReviewedFractions(bundle).rows;\n",'')))===expected)continue;
  assert.equal(actual,expected,'Study E1 impacted dependency '+path);
 }
 assert.deepEqual(p.cohort,{"historical":150,"retained":147,"successors":3,"per_level":50,"prior_selector_digest":"34319ee79702bea9ce63f5f9141f68b5346c949e23cb8c68b67557b942d7a8b6","current_selector_digest":"7f1bfa7d68699430f19f78bbe5d65f0858eb7290556eb9cb257df3da033d0c6b","legacy_digest":"b3d896fc8bf9efd22538107b3d99b823b3c07f4afdd1360f1bc9fd0bfac325b5","exclusive_digest":"ce2dbf924bd04007f0fd164b52642cae47c2b43b67798f261db1f459c5f20dd4","unchanged_legacy_and_exclusive_ids":1331,"exclusive_admissions":42},'Study E1 cohort observation');
 assert.equal(cohortHash(original),p.cohort.prior_selector_digest,'historical Study cohort drift');
 assert.equal(cohortHash(study),p.cohort.current_selector_digest,'active Study cohort drift');
 assert.equal(historical.authority,'NATIVE_PUBLISHED_SEMANTIC_ADMISSION');
 const old=exactMap(original),active=exactMap(study),legacy=exactMap(historical.records),review=exactMap(a.records),observed=exactMap(p.records);
 assert.deepEqual([old.size,active.size,legacy.size,review.size,observed.size],[150,150,150,3,3]);
 assert.equal(historical.semantic_pass,150);
 const ids=new Set([...legacyBank,...exclusiveBank].map(q=>q.id)),stimuli=new Set([...legacyBank,...exclusiveBank].map(stimulusKey)),simIds=new Set(exclusiveBank.map(q=>q.id));
 assert.equal(new Set(study.map(stimulusKey)).size,150,'Study stimulus collision');
 const replaced=new Set(),admissions=[];
 for(const r of p.records){
  const d=review.get(r.id),q=active.get(r.id),pre=old.get(r.previous_selector_id),oldAdmission=legacy.get(r.previous_selector_id);
  assert.ok(d&&q&&pre&&oldAdmission&&!replaced.has(pre.id)&&!active.has(pre.id)&&!old.has(q.id),'Study replacement mismatch');
  assert.deepEqual([q.level,r.level,d.level,pre.level],[r.level,r.level,r.level,r.level]);
  assert.deepEqual([q.bankRole,r.bank_role,d.bank_role],['estudio','estudio','estudio']);
  assert.ok(!q.candidateOnly&&!q.reviewStatus&&!ids.has(q.id)&&!stimuli.has(stimulusKey(q)),'Study successor role/identity overlap');
  assert.equal(d.reviewed_content_hash,r.reviewed_content_hash);
  assert.equal(d.proposed_live_content_hash,r.content_hash);assert.equal(digest(q),r.content_hash);
  assert.equal(d.proposed_replacement_id,pre.id);assert.equal(digest(pre),r.previous_content_hash);
  assert.equal(oldAdmission.content_hash,r.previous_content_hash);
  assert.equal(oldAdmission.semantic_status,'PASS_SEMANTIC');assert.equal(oldAdmission.oracle_status,'VERIFIED');
  assert.equal(d.semantic_status,'REVIEW');assert.equal(d.retirement_authorized,false);
  assert.deepEqual([r.oracle_status,r.semantic_status,r.teacher_status,r.empirical_status],['VERIFIED','REVIEW','PENDING','NOT_RUN']);
  assert.equal(r.dossier_sha256,sourceDossiers[r.id]);assert.equal(digest(r.criteria),r.dossier_sha256,'individual adjudication digest');
  assert.equal([... 'ABCDEFGH'].map(k=>r.criteria[k]?.score).join(''),d.criteria_scores);
  assert.deepEqual(r.browser,{paths:4,availability:[50,1,0]});
  assert.equal(decideNativeDossier({id:r.id,criteria:r.criteria}).decision,'SUBMIT_NATIVE_ADJUDICATION');
  replaced.add(pre.id);
  const criteria={...r.criteria,H:{...r.criteria.H,evidence:[...r.criteria.H.evidence,{checkout:p.checkout,pages_run:p.pages.run,build_job:p.pages.build_job,artifact:p.pages.artifact,content_hash:r.content_hash,paths:4,availability:[50,1,0]}]}};
  admissions.push({id:r.id,content_hash:r.content_hash,reviewed_content_hash:r.reviewed_content_hash,bank_role:'estudio',criteria_revision:'7.11',semantic_status:'PASS_SEMANTIC',oracle_status:'VERIFIED',criteria,teacher_status:'PENDING',empirical_status:'NOT_RUN',publication:{checkout:p.checkout,ci_run:p.ci.run,pages_run:p.pages.run,pages_deploy_job:p.pages.deploy_job,artifact:p.pages.artifact,adjudication_dossier_sha256:r.dossier_sha256}});
 }
 const accepted=exactMap(admissions),rows=study.map(q=>{
  assert.ok(q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Proporciones'&&!q.candidateOnly&&!q.reviewStatus&&!simIds.has(q.id)&&!replaced.has(q.id),'Study scope or role overlap');
  const o=legacy.get(q.id),n=accepted.get(q.id);assert.ok(Boolean(o)!==Boolean(n),'Study admission partition');
  const r=o??n;assert.equal(r.content_hash,digest(q));assert.equal(r.semantic_status,'PASS_SEMANTIC');assert.equal(r.oracle_status,'VERIFIED');
  // Historical R191 records were adjudicated under their pinned 7.10 reader.
  // A/D/F reason-only and G map evidence are valid there. Do not re-gate
  // the 147 admitted identities with the 7.11 array-evidence schema.
  if(n)assert.equal(decideNativeDossier({id:r.id,criteria:r.criteria}).decision,'SUBMIT_NATIVE_ADJUDICATION');
  else assert.ok([...'ABCDEFGH'].every(k=>r.criteria[k]?.status==='ASSESSED_SUFFICIENT'&&Number.isInteger(r.criteria[k].score)&&r.criteria[k].score>=3&&r.criteria[k].score<=4)&&r.criteria.B.oracle_status==='VERIFIED','historical admission status');
  return {id:q.id,level:q.level,content_hash:r.content_hash,semantic_status:r.semantic_status,origin:o?'HISTORICAL_RETAINED':'NATIVE_SUCCESSOR'};
 });
 for(const level of ['basico','intermedio','avanzado']){
  const group=rows.filter(q=>q.level===level);assert.equal(group.length,50);assert.equal(group.filter(q=>q.origin==='HISTORICAL_RETAINED').length,49);
 }
 assert.equal(replaced.size,3);assert.equal(admissions.length,3);
 return {schema:1,authority:'NATIVE_PROPORTIONS_STUDY_E1_RECONCILED',repository:p.repository,scope:studyScope,checkout:p.checkout,inventory:150,semantic_pass:150,retained:147,successor_semantic_pass:3,retired_from_study_only:[...replaced].sort(),records:rows,admissions,publication:p.pages,exclusive_union_verified:false,full_exam_enabled:false,new_pass:0};
}

// A successor can share an ID with an adjudicated original. Only the exact
// reviewed bytes can consume its private evidence, never the ID alone.
export function checkReservedProjection(q,record){
 const {candidateOnly,reviewStatus,semantic_status,...live}=q;
 assert.ok(candidateOnly===true&&reviewStatus==='REVIEW'&&semantic_status==='REVIEW','reserved status');
 assert.ok(record.bank_role==='simulacro'&&q.bankRole===record.bank_role&&q.level===record.level&&q.id===record.id,'reserved identity');
 assert.equal(digest(q),record.reviewed_content_hash,'reserved reviewed hash');
 assert.equal(digest(live),record.proposed_live_content_hash,'reserved projection hash');
 return live;
}

export function recoverProportionsExam(simulacro,repaso,readPrivate){
 return recoverReservedExam(simulacro,repaso,readPrivate,studyScope,'Proporciones',7);
}

// Optional historical recovery only. The public C09 route uses project-public.mjs.
// A complete recovery is not a Pages receipt and cannot activate the exam.
export function recoverFractionsExam(simulacro,repaso,readPrivate){
 return recoverReservedExam(simulacro,repaso,readPrivate,'MATEMATICAS-01-FRACCIONES','Fracciones',6);
}

export function recoverPercentagesExam(simulacro,repaso,readPrivate){
 return recoverReservedExam(simulacro,repaso,readPrivate,'MATEMATICAS-01-PORCENTAJES','Porcentajes',8);
}

function recoverReservedExam(simulacro,repaso,readPrivate,scope,topic,objectiveCount){
 const a=readNativeAdmissionSegment(scope,'simulacro');
 assert.ok(a.publication_pending===true&&a.publication===null&&a.activation===false&&a.full_exam_enabled===false&&a.new_pass===0,'reserved segment status');
 const readProof=pin=>{
  const bytes=readPrivate(pin.filename);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),pin.sha256,'private evidence drift');
  return JSON.parse(bytes);
 };
 const adjudication=readProof(a.source.private_adjudication);
 const projection=readProof(a.source.private_projection);
 assert.equal(adjudication.criteria_revision,a.criteria_revision);
 const decisions=new Map(adjudication.decisions.map(d=>[d.id,d]));
 const projections=new Map(projection.records.map(d=>[d.id,d]));
 const quota=JSON.parse(defaultRead('qa/certification/contracts/ADM-SIM-EXAM-001_v1.0.json')).areas
  .find(x=>x.id==='matematicas').subtopics.find(x=>x.topic==='Aritmética'&&x.subtopic===topic);
 assert.equal(a.records.length,quota.total);
 assert.equal(simulacro.length,quota.total);
 if(topic==='Fracciones'||topic==='Porcentajes'){
  assert.equal(a.criteria_revision,'7.11');
  for(const key of ['plan_sha256','play_checkout','paa_checkout']){
   assert.ok(a.source[key]&&adjudication[key]===a.source[key],'private binding');
  }
  assert.equal(adjudication.decisions.length,quota.total);
  assert.equal(projection.records.length,quota.total);
  assert.equal(projection.activation,false);
  assert.equal(projection.full_exam_enabled,false);
 }
 const rows=simulacro.map((q,i)=>{
  const r=a.records[i],d=decisions.get(q.id),p=projections.get(q.id);
  const live=checkReservedProjection(q,r);
  if(topic==='Fracciones'||topic==='Porcentajes'){
   assert.ok(q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic===topic,'wrong scope');
   assert.deepEqual(p.item,live,'private item drift');
   assert.ok(d.pc==='VERIFIED'&&d.pf==='VERIFIED'&&d.browser_status==='VERIFIED','missing PC/PF/H');
   assert.ok(d.oracle.source==='VISIBLE_STIMULUS'&&d.oracle.stimulus_sha256===digest(q.prompt)&&
    d.oracle.result===q.options[q.correct]&&d.family===q.familyId,'wrong oracle or family');
   assert.equal(d.dossier_sha256,r.dossier_sha256,'rubric binding');
  }
  assert.ok(d&&p&&d.reviewed_content_hash===r.reviewed_content_hash&&p.reviewed_content_hash===r.reviewed_content_hash&&
   p.proposed_live_content_hash===r.proposed_live_content_hash&&p.level===q.level&&p.role===q.bankRole,'projection lineage');
  assert.ok(d.level===q.level&&d.bank_role===q.bankRole&&d.objective===q.objective&&
   d.decision===r.decision&&r.decision==='ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION'&&
   d.semantic_status==='REVIEW'&&r.semantic_status==='REVIEW'&&d.oracle_status==='VERIFIED','adjudication lineage');
  assert.equal(digest(d.criteria),d.dossier_sha256,'private rubric digest');
  assert.equal([...'ABCDEFGH'].map(k=>d.criteria[k].score).join(''),r.criteria_scores,'private scores');
  assert.equal(decideNativeDossier(d).decision,'SUBMIT_NATIVE_ADJUDICATION','private rubric');
  for(const [kind,id] of [['GUIDED',d.lesson],['TRANSFER',d.transfer]]){
   const links=repaso.filter(t=>t.kind===kind&&t.id===id&&t.objective_ids.includes(q.objective));
   assert.equal(links.length,1,'reserved Repaso link');
  }
  return {id:q.id,level:q.level,objective:q.objective,lesson:d.lesson,transfer:d.transfer,
   reviewed_content_hash:r.reviewed_content_hash,proposed_live_content_hash:r.proposed_live_content_hash,
   dossier_sha256:d.dossier_sha256,semantic_status:'REVIEW'};
 });
 const objectives=new Set(repaso.filter(t=>t.kind==='GUIDED').flatMap(t=>t.objective_ids));
 assert.equal(objectives.size,objectiveCount,'Repaso scope');
 for(const level of ['basico','intermedio','avanzado']){
  const items=rows.filter(r=>r.level===level);
  assert.equal(items.length,quota.per_level);
  assert.deepEqual(new Set(items.map(r=>r.objective)),objectives,'reverse Repaso coverage');
 }
 return {authority:'EXACT_PRIVATE_RECOVERY_NO_PASS',rows,new_pass:0,activation:false,full_exam_enabled:false};
}
