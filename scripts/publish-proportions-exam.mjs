import {reconcile} from './adm92-c09.mjs';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {project,reconcilePublishedExam} from '../qa/certification/proportions-release.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {prepareContractualPlan} from '../src/certification/contractualExam.js';
import {validateTeacherBundle,PROPORTIONS_PROFILE} from '../src/revision-docente.js';

export async function publishExam(root){
 const file=resolve(root,'data/contractualPublished.js');
 const load=path=>import(pathToFileURL(resolve(root,path)).href+'?after-cell');
 const {CONTRACT,EXCLUSIVE_BANK,EXCLUSIVE_ADMISSIONS}=await load(file);
 const {PROPORTIONS_STUDY}=await load('data/approvedProportions.js');
 const {BANK}=await load('data/questionBank.js');
 const review=resolve(root,'revision-docente-publica.json');
 const bundle=validateTeacherBundle(JSON.parse(readFileSync(review)));
 assert.equal(bundle.checkout,process.env.RELEASE_SHA);
 const batch=project(CONTRACT,[...BANK,...EXCLUSIVE_BANK,...bundle.rows],PROPORTIONS_STUDY);
 const bank=[...EXCLUSIVE_BANK,...batch];
 const closure=reconcilePublishedExam(batch);
 const admissions=[...EXCLUSIVE_ADMISSIONS,...closure.admissions];
 assert.equal(new Set(admissions.map(a=>a.id)).size,admissions.length);
 assert.equal(admissions.length,bank.length);
 await assert.rejects(()=>prepareContractualPlan(bank,CONTRACT,admissions),/Déficit/);
 bundle.profile=PROPORTIONS_PROFILE;
 for(const q of batch){
  const {id,subtopic,level,objective,prompt,options,correct,explanation,optionExplanations}=q;
  bundle.rows.push({id,hash:digest(q),subtopic,level,objective,prompt,options,correct,explanation,optionExplanations,role:'simulacro',review_status:'REVIEW_DOCENTE'});
 }
 const {CELL_STUDY_PUBLISHED}=await load('data/cellStudyPublished.js');
 const {OPERATIONS_STUDY_PUBLISHED}=await load('data/operationsStudyPublished.js');
 reconcile([...CELL_STUDY_PUBLISHED,...OPERATIONS_STUDY_PUBLISHED,...PROPORTIONS_STUDY,...bank],bundle);
 validateTeacherBundle(bundle);
 writeFileSync(review,JSON.stringify(bundle)+'\n');
 writeFileSync(file,Object.entries({CONTRACT,EXCLUSIVE_BANK:bank,EXCLUSIVE_ADMISSIONS:admissions})
  .map(([k,v])=>'export const '+k+'='+JSON.stringify(v)+';\n').join(''));
 const built=await import(pathToFileURL(file).href+'?after-proportions');
 assert.equal(digest(built.EXCLUSIVE_BANK),digest(bank));
 assert.equal(digest(built.EXCLUSIVE_ADMISSIONS),digest(admissions));
 if(process.env.GITHUB_WORKFLOW==='Revisión docente - GitHub Pages'){
  const {publishPresentation}=await import('./adm92-pages.mjs');
  publishPresentation(root,[...PROPORTIONS_STUDY,...bank],bundle.checkout);
  const {publishVersions}=await import('./adm92-successors.mjs');
  await publishVersions(root,{operations:OPERATIONS_STUDY_PUBLISHED,cell:CELL_STUDY_PUBLISHED,
    study:PROPORTIONS_STUDY,bank,admissions,contract:CONTRACT,bundle,excluded:BANK});
  const {publishIdeas}=await import("./publish-ip-pages.mjs");
  await publishIdeas(root);
  const {reviewStudy}=await import("../qa/certification/ip-c09.mjs");
  const {projectIdeaStudy}=await import("./ip-study-selector.mjs");
  await projectIdeaStudy(root,reviewStudy().study);
  const {publishVocabulary}=await import('./publish-vc-pages.mjs');
  await publishVocabulary(root);
  const {publishInference}=await import('./publish-in-pages.mjs');
  await publishInference(root);
  const {publishCritical}=await import('./publish-lc-pages.mjs');
  await publishCritical(root);
  const {publishGenetics}=await import('./publish-ge-pages.mjs');
  await publishGenetics(root);
  const {publishIndependence}=await import('./publish-ih-pages.mjs');
  await publishIndependence(root);
  const {publishConnectors}=await import('./publish-cn-pages.mjs');
  await publishConnectors(root);
  const {publishCorrection}=await import('./publish-co-pages.mjs');
  await publishCorrection(root);
  const {publishBiomolecules}=await import('./publish-bm-pages.mjs');
  await publishBiomolecules(root);
  const {publishAverages}=await import('./publish-av-pages.mjs');
  await publishAverages(root);
  const {publishProbability}=await import('./publish-pb-pages.mjs');
  await publishProbability(root);
  const {publishDispersion}=await import('./publish-dd-pages.mjs');
  await publishDispersion(root);
  const {publishTables}=await import('./publish-tg-pages.mjs');
  await publishTables(root);
  const {publishPowers}=await import('./publish-pt-pages.mjs');
  await publishPowers(root);
  const {publishFactors}=await import('./publish-mc-pages.mjs');
  await publishFactors(root);
  const {publishOrganization}=await import('./publish-ot-pages.mjs');
  await publishOrganization(root);
  const {publishElision}=await import('./publish-ea-pages.mjs');
  await publishElision(root);
  const {publishGeneralization}=await import('./publish-gi-pages.mjs');
  await publishGeneralization(root);
  const {publishFigurative}=await import('./publish-lf-pages.mjs');
  await publishFigurative(root);
  const {publishComparative}=await import('./publish-cm-pages.mjs');
  await publishComparative(root);
  const {publishTextAnalysis}=await import('./publish-ax-pages.mjs');
  await publishTextAnalysis(root);
  const {publishCategories}=await import('./publish-cg-pages.mjs');
  await publishCategories(root);
  const {publishSynonyms}=await import("./publish-sy-pages.mjs");
  await publishSynonyms(root);
 }
 console.log('ADM_PROPORTIONS_PAGES',JSON.stringify({checkout:bundle.checkout,inventory:bank.length,admissions:admissions.length,teacher:bundle.rows.length,exam_enabled:false}));
}
