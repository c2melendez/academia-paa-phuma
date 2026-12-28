import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';

// Historical C09 receipts remain bound to their original validator.
const validators=new Map([
 ['5566cdf1a7d753e06b17ffa113208b034b092af0','3d6b77fa3e011145edef1091e6aebe503130861dbfede87c9cfa8b6fad41c3f4'],
 ['39f4a460e458db7f69f01e79c4c3e07f423d3115','6c1d73bade05e887e61f532dd7dc0e370ab03f4605497ca678fbc518821a0330'],
 ['3d99d26d642ede0f92fe1755ab1b37275b4b088d','6c1d73bade05e887e61f532dd7dc0e370ab03f4605497ca678fbc518821a0330']
]);
const links={
 'CE-01':['La célula como unidad funcional, continuidad de linaje y niveles de organización','Separar observación puntual de seguimiento y distinguir número de células de tamaño.','CE-T1','CE-T5-R4'],
 'CE-02':['ADN, ribosomas y envoltura nuclear','Localizar el material genético. Distinguir ausencia comprobada de una observación incompleta.','CE-T2'],
 'CE-03':['Síntesis, modificación, destino, intercambio y balance de aportes','Relacionar un cambio con el paso afectado. Reconstruir aportes sin confundir una medición global con su causa.','CE-T3','CE-T6-R4'],
 'CE-04':['Comparación de tejidos, pared, membrana y estructuras compartidas','Distinguir rasgo anatómico y actividad medida. Limitar generalizaciones a la evidencia.','CE-T4-R4']
};
const levels=['basico','intermedio','avanzado'];
const modes=['clasificar','quiz','construir'];
const sorted=a=>[...a].sort();

// Curricular trace, not a native admission. A complete path can still need
// individual adjudication of stimulus form, difficulty and procedural support.
export function traceCellRoute({route,play,rows}){
 assert.ok(validators.has(route.checkout),'foreign Play revision');
 assert.deepEqual(sorted(route.chapters.map(c=>c.id)),Object.keys(links));
 const old=new Map(play.games.map(q=>[q.id,q]));
 assert.equal(old.size,450);
 assert.equal(route.games.length,450);
 assert.equal(new Set(route.games.map(q=>q.id)).size,450);
 for(const q of route.games){
  const r=old.get(q.id);
  assert.ok(r&&q.hash===r.content_hash&&q.level===r.level&&q.mode===r.game_mode,'game identity drift');
  assert.ok(q.objectives.length&&q.objectives.every(o=>Object.hasOwn(links,o)),'orphan game');
 }
 for(const [i,level] of ['principiante','intermedio','avanzado'].entries())for(const mode of modes)
  assert.equal(route.games.filter(q=>q.level===level&&q.mode===mode).length,[30,50,70][i]);
 for(const field of ['guided','transfer']){
  const ids=route.chapters.flatMap(c=>c[field]);
  assert.deepEqual(sorted(ids),sorted(play[field].map(q=>q.id)),'route drift '+field);
 }
 assert.equal(rows.length,168);assert.equal(new Set(rows.map(q=>q.id)).size,168);
 const forward=rows.map(q=>{
  const chapter=route.chapters.find(c=>c.id===q.objective);
  assert.ok(chapter&&q.repasoBridge.some(id=>chapter.guided.includes(id)),'orphan assessment '+q.id);
  assert.ok(levels.includes(q.level)&&['estudio','simulacro'].includes(q.bankRole));
  assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);
  assert.ok(q.prompt.trim()&&q.options[q.correct]?.trim());
  return {id:q.id,content_hash:digest(q),role:q.bankRole,level:q.level,objective:q.objective,
   family:q.familyId,bridge:q.repasoBridge,form:'FOUR_OPTIONS_ONLY_NOT_PF_ACCEPTANCE'};
 });
 const reverse=route.chapters.map(c=>{
  const [foundation,operation,...targets]=links[c.id];
  assert.deepEqual(sorted(c.transfer),sorted(targets));
  assert.ok(c.guided.length>0&&c.transfer.length>0);
  const practice=forward.filter(q=>q.objective===c.id);
  const games=route.games.filter(q=>q.objectives.includes(c.id));
  const study=levels.map(level=>practice.filter(q=>q.role==='estudio'&&q.level===level).length);
  const exam=levels.map(level=>practice.filter(q=>q.role==='simulacro'&&q.level===level).length);
  assert.ok([...study,...exam].every(n=>n>0),'unassessed chapter');
  const perMode=modes.map(mode=>['principiante','intermedio','avanzado'].map(level=>games.filter(q=>q.level===level&&q.mode===mode).length));
  assert.ok(perMode.flat().every(n=>n>0),'missing game practice');
  return {...c,foundation_hash:c.foundation,foundation,operation,study,exam,game_ids:games.map(q=>q.id),perMode};
 });
 for(const [role,quota] of [['estudio',50],['simulacro',6]])for(const l of levels)
  assert.equal(forward.filter(q=>q.role===role&&q.level===l).length,quota);
 return {forward,reverse,levels,modes,route_checkout:route.checkout,game_count:route.games.length,
  status:'C09_REVIEW',publication_authorized:false,new_pass:0};
}

// Read-only projection verified against the live provider by Play's native index test.
// No import of executable code, route contents, item identities or decisions.
const providerRevision='9ee7b0b19aaa6baed0860779de3b1fb356e2ba9c';
const providerDigest='9a18e20a0c23dd097394be6953e261698349f3eeff10dd3aa31b49078ea7982f';
// Local join only. Keep native admission, historical R4 and live UI checks separate.
export function matchCellProvider(provider,records){
 const {version,plan_sha256,coverage,objectives,families,feedback,mapping,checks}=provider;
 // Only the reviewed aggregate crosses repositories, never model payloads.
 assert.deepEqual(sorted(Object.keys(provider)),['checks','coverage','families','feedback','mapping','objectives','plan_sha256','version']);
 assert.equal(version,3);
 assert.equal(families,105);
 for(const row of mapping){
  assert.deepEqual(sorted(Object.keys(row)),['guided','objective','transfer']);
  assert.ok(Array.isArray(row.guided)&&row.guided.length>0&&new Set(row.guided).size===row.guided.length,'invalid guided links');
 }
 assert.equal(plan_sha256,'654b6ffca81205c23d50b422207c29728f0451590286143ddf0c4d37ae322dfa');
 assert.equal(objectives,Object.keys(links).length);
 assert.deepEqual(sorted(mapping.map(m=>m.objective)),Object.keys(links));
 assert.equal(coverage.length,modes.length*levels.length);
 for(const mode of modes)assert.deepEqual(coverage.filter(c=>c[0]===mode).map(c=>c.slice(1)),
  [['principiante',30],['intermedio',50],['avanzado',70]]);
 assert.equal(feedback,coverage.reduce((sum,c)=>sum+c[2],0));
 assert.deepEqual(checks,{quiz_options:600,construction_choices:1200,classification_statements:450,classification_feedback:150});
 assert.equal(records.length,150);
 assert.equal(new Set(records.map(r=>r.id)).size,records.length);
 const byObjective=mapping.map(({objective,guided,transfer})=>{
  const rows=records.filter(r=>r.objective===objective);
  assert.ok(Number.isSafeInteger(transfer)&&transfer>0&&levels.every(l=>rows.some(r=>r.level===l)),'incomplete objective');
  assert.ok(rows.every(r=>Array.isArray(r.repasoBridge)&&r.repasoBridge.some(id=>guided.includes(id))),'orphan bridge');
  return {objective,matched:rows.length};
 });
 assert.equal(byObjective.reduce((n,r)=>n+r.matched,0),records.length);
 return {plan_sha256,modes:modes.length,objectives,families,feedback,checks,byObjective,
  matched:records.length,scope:'CELL_STUDY_GUIDED_LINKS_ONLY',c09_authorized:false};
}
export async function observePlayCellProvider(request=fetch,records){
 const source='https://raw.githubusercontent.com/c2melendez/desafio-gramatical/'+providerRevision+'/qa/stem/cell-provider.json';
 const observation={repository:'c2melendez/desafio-gramatical',checkout:providerRevision,
  authority:'CAPABILITY_OBSERVATION_ONLY',publication_authorized:false,new_pass:0};
 try{
  const response=await request(source,{redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!response.ok)return {...observation,status:'REVIEW',reason:'HTTP_'+response.status};
  const bytes=await response.text();
  if(createHash('sha256').update(bytes).digest('hex')!==providerDigest)
   return {...observation,status:'REVIEW',reason:'DIGEST_MISMATCH'};
  const match=matchCellProvider(JSON.parse(bytes),records);
  return {...observation,status:'OBSERVED',digest:providerDigest,...match};
 }catch{return {...observation,status:'REVIEW',reason:'PROVIDER_UNAVAILABLE_OR_INCOMPATIBLE'};}
}

// Consume Play's own --uni observations. A structural match is never
// authority to replace the historical contract or to admit a question.
const reviewedProfiles={
  "NATURALES-01": {
    "plan_sha256": "19b9c7cb3132bfbcaf9f3e667ae62555f62fb2f48215207ba64badaa139fee97",
    "contract_sha256": "ee15461fb1d0dfc0e0bf3d9ac8c970f9a455874089562bc434272ae27a6abf35",
    "evidence_sha256": "56d6be198e0d7f494758ebe86eff86d5c8c486cf8a1e1e8f22a426e6a203a859"
  },
  "MAT-ARIT-01": {
    "plan_sha256": "c11f1346135c90b75ac5a090f95c8ac353b115459758d4c032297b1c39b7845b",
    "contract_sha256": "e024f049558dd13546fef9a59a05f3ecfa6bf55d9bff19ba712ada877c749ffd",
    "evidence_sha256": "161613c1146f0b3f831e68eafdfd088612fb519d793a3ffb09b20c2046e0bc82"
  }
};
export function tracePlayProfiles(route,read){
 const hash=b=>createHash('sha256').update(b).digest('hex');
 const expected=[
  ['NATURALES-01','NATURALES-01-Celula-R4','NATURALES-01-Celula-R4','CellReviewR4',4],
  ['MAT-ARIT-01','MAT-ARIT-01-R6','MAT-ARIT-01-R5','OperationsReviewR6',8]
 ];
 assert.ok(validators.has(route.checkout),'foreign Play revision');
 assert.equal(route.profiles?.length,expected.length,'missing Play profiles');
 return expected.map(([block,name,prior,component,count],i)=>{
  const receipt=route.profiles[i],r=receipt.report;
  assert.equal(receipt.checkout,route.checkout,'foreign profile checkout');
  assert.equal(receipt.validator_sha256,validators.get(route.checkout),'validator revision drift');
  assert.equal(receipt.validator_sha256,hash(read('qa/certification/rdg/validate.mjs')));
  const path='qa/certification/rdg/plans/'+name+'-UNI-candidate.json';
  const bytes=read(path),plan=JSON.parse(bytes);
  assert.equal(r.path,path,'foreign profile route');
  assert.equal(r.sha256,hash(bytes),'stale profile');
  assert.equal(r.block_id,block);
  assert.equal(plan.block_id,block);
  assert.equal(r.status,'PASS_STRUCTURAL');
  assert.equal(r.subtopics,1);
  assert.equal(r.uni?.length,1);
  assert.equal(r.uni[0].status,'PASS_STRUCTURAL');
  assert.equal(r.uni[0].profiles,count);
  const spec=plan.route_specs[0],source=spec.sources.find(s=>s.source_id==='PHUMA-UNAH-2026');
  assert.equal(source?.sha256,'cd248afe2a90605b1037f3b2fa6d32f070a6a457a6c4830d24b6c6784eaeabf0');
  assert.ok(source.pages.length&&source.pages.every(p=>Number.isInteger(p)&&p>=1&&p<=75));
  const contractPath='qa/certification/rdg/contracts/'+prior+'.json';
  const raw=read(contractPath),contract=JSON.parse(raw);
  assert.equal(contract.block_id,block);
  assert.deepEqual(contract.subtopic_scope,spec.scope);
  // Reviewed independently of the producer report. A self-consistent replacement
  // of the plan and its reported digest must still fail closed.
  const pin=reviewedProfiles[block];
  assert.equal(r.sha256,pin.plan_sha256,'unreviewed UNI profile');
  assert.equal(hash(raw),pin.contract_sha256,'foreign publication contract');
  const evidence_sha256=hash(read(contract.evidence_ref));
  assert.equal(evidence_sha256,pin.evidence_sha256,'foreign publication evidence');
  const impacted=Object.entries(contract.dependency_hashes)
   .filter(([file,pin])=>hash(read(file))!==pin).map(([file])=>file);
  const view='src/components/review/'+component+'.tsx';
  // Identify the dispatch branch separately from the proposed plan.
  const dispatcher=read('src/routes/index.tsx').toString();
  const dispatched=block==='MAT-ARIT-01'?'OperationsReviewR5':'CellReviewR4';
  const guard=block==='MAT-ARIT-01'?'supportsReview(selected.area,selected.tema,selected.subtema)':
   'selected.area==="naturales"&&selected.tema==="Biología"&&selected.subtema==="Célula"';
  assert.ok(dispatcher.includes('if('+guard+')return <'+dispatched+' back={back}/>;'),'route dispatch drift');
  const active='src/components/review/'+dispatched+'.tsx';
  const bytesActive=read(active).toString();
  const bridge=bytesActive.indexOf('<LearningBridge '),prediction=bytesActive.indexOf('aria-label="Descubrimiento"');
  return {evidence:contract.evidence_ref,evidence_sha256,promotion_authorized:false,dispatcher_sha256:hash(dispatcher),dispatched_component:active,dispatched_sha256:hash(bytesActive),
   same_component:active===view,bridge_before_prediction:block==='MAT-ARIT-01'?bridge>=0&&bridge<prediction:null,
   block,checkout:route.checkout,plan:path,plan_sha256:r.sha256,profiles:count,
   validator_sha256:receipt.validator_sha256,source:source.source_id,pages:source.pages,
   contract:contractPath,contract_sha256:hash(raw),impacted,
   same_plan:contract.plan_path===path&&contract.plan_sha256===r.sha256,
   component:view,component_sha256:hash(read(view)),status:'REVIEW',
   authority:'OBSERVATION_ONLY_NO_PASS_NO_REUSE',new_pass:0};
 });
}
