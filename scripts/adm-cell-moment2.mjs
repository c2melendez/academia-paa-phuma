import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {prepareCellProposal,cellReservedCount} from './adm-cell-moment1.mjs';
import {compareFields} from './adm-operations-c09-current.mjs';
import {fingerprintVisible} from './adm-r140-bilateral-g.mjs';
import {cellStudyCandidates,cellExamCandidates} from '../data/cellCandidates.js';
import {verifyCellProposedWitness} from '../qa/certification/cell-proposed-witness.mjs';
import {projectCellRepairs} from '../qa/certification/cell-repaired-projection.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
const expectedPlay='ba1efbd4f187cfd67e64873f75095a7e6e8fc8dc';
export function observeCellMoment2(play,{repaired=false}={}){
 const nativeR3=play.revision==='CELL_R3_NATIVE_CANDIDATE';
 const r3=nativeR3||play.revision==='CELL_R3_COMBINED_CANDIDATE';
 const r2=r3||play.revision==='CELL_R2_COMBINED_CANDIDATE';
 assert.equal(play.checkout,nativeR3?'e6a618cc4880362b09589b3882ba45ff194e829d':r3?'fdc30ac267e24924de5e67f35840509b388c8ebf':r2?'dcfeee508706b0bd93e64f2aca8653050b24a137':expectedPlay,'unexpected Play checkout');
 if(nativeR3)assert.equal(play.successor_checkout,undefined,'native R3 must not claim synthetic overlay');
 else if(r2)assert.equal(play.successor_checkout,r3?'a15ed8b84d79424fbae9be9e66ad263245395c81':'bed9a52f215302cf0279bafc1bc630eef34020b8','unexpected successor checkout');
 assert.equal(play.authority,'FINGERPRINTS_ONLY_NO_PASS');
 assert.equal(play.cell.length,450);
 assert.equal(new Set(play.cell.map(q=>q.id)).size,450);
 assert.equal(play.cell.filter(q=>q.kind==='REPAIRED_CANDIDATE').length,75);
 assert.equal(play.cell.filter(q=>q.kind==='CE01_SUCCESSOR').length,9);
 assert.ok(play.cell.every(q=>Array.isArray(q.individual)&&q.individual.length>=2),'missing visible subdecisions');
 assert.equal(play.reserved.length,cellReservedCount(play.revision),'incomplete Repaso stimulus export');
 assert.equal(new Set(play.reserved.map(q=>q.id)).size,play.reserved.length);
 const repasoCoverage=Object.fromEntries(['RESERVED','DISCOVERY','GUIDED_APPLICATION','FOUNDATION_EXAMPLE',...(r2?['R2_GUIDED_BRIDGE','R2_MODEL_STATE']:[]),...(r3?['R3_DISCOVERY','R3_WORKED_EXAMPLE','R3_WORKED_STEP']:[]),...(nativeR3?['R3_ANATOMY_MODEL','R3_ANATOMY_EXAMPLE']:[])].map(kind=>[kind,play.reserved.filter(q=>q.kind===kind).length]));
 assert.deepEqual(repasoCoverage,{RESERVED:8,DISCOVERY:4,GUIDED_APPLICATION:8,FOUNDATION_EXAMPLE:11,...(r2?{R2_GUIDED_BRIDGE:2,R2_MODEL_STATE:4}:{}),...(r3?{R3_DISCOVERY:4,R3_WORKED_EXAMPLE:4,R3_WORKED_STEP:13}:{}),...(nativeR3?{R3_ANATOMY_MODEL:3,R3_ANATOMY_EXAMPLE:3}:{})});
 const predecessors=[...cellStudyCandidates,...cellExamCandidates],witness=verifyCellProposedWitness(predecessors);
 const projection=repaired?projectCellRepairs(predecessors):null;
 const candidates=projection?.rows??predecessors,changes=new Map((projection?.changes??[]).map(r=>[r.id,r]));
 const prior=prepareCellProposal({play,cohort:candidates});
 assert.equal(prior.summary.play_successor_screen?.records.length,84,'missing symmetric successor observation');
 assert.equal(prior.summary.play_successor_screen?.repaso,cellReservedCount(play.revision));
 const rows=prior.records.map((record,i)=>{
  const q=candidates[i],w=witness[i];
  assert.equal(record.id,q.id);assert.equal(w.id,q.id);
  const stimulus={id:q.id,kind:q.bankRole,fields:[fingerprintVisible(q.prompt)]};
  const subdecisionSignals=play.cell.flatMap(p=>{const match=compareFields(stimulus,{...p,fields:p.individual});return match?[match]:[];});
  const changed=changes.get(q.id);
  if(changed){assert.equal(changed.content_hash,digest(q));assert.equal(changed.predecessor_hash,digest(predecessors[i]));}
  else assert.equal(digest(q),digest(predecessors[i]));
  return {...record,...(repaired?{content_hash:digest(q),repair:changed??null}:{}),witness_status:changed?'PENDING_REVALIDATION':w.status,subdecisionSignals,decision:'REVIEW'};
 });
 const whole=rows.filter(r=>r.signals.length),parts=rows.filter(r=>r.subdecisionSignals.length);
 return {authority:repaired?'REPAIRED_CELL_MOMENT2_SUBCHECK_NO_PASS':'CURRENT_CELL_MOMENT2_SUBCHECK_NO_PASS',play_checkout:play.checkout,...(r2?{successor_checkout:play.successor_checkout,revision:play.revision}:{}),summary:{...prior.summary,repaso_coverage:repasoCoverage,classification_successors:9,construction_successors:75,witness_agrees:witness.length-changes.size,...(repaired?{repaired:changes.size,witness_pending:changes.size}:{}),whole_signal_ids:whole.length,subdecision_signal_ids:parts.length,subdecision_exact:rows.reduce((n,r)=>n+r.subdecisionSignals.filter(s=>s.exact).length,0),new_pass:0},records:rows,limits:'Fingerprint screening and proposed disciplinary witness only. No semantic equivalence determination, A-H admission, full C09 or activation. Exact and near signals require review; Repaso stimulus inventory covers route lessons/transfer, discovery, lab tasks, foundation examples and R3 discovery plus worked examples/steps when selected; and native R3 anatomy model descriptions and additional functional examples; not all explanatory prose or UI behavior.'};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const result=observeCellMoment2(JSON.parse(readFileSync(process.argv[2],'utf8')),{repaired:process.argv.includes('--repaired')});
 result.checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');
 console.log('ADM_CELL_MOMENT2 '+JSON.stringify({summary:result.summary,play_checkout:result.play_checkout,successor_checkout:result.successor_checkout,revision:result.revision,checkout:result.checkout}));
 for(const r of result.records.filter(r=>r.signals.length||r.subdecisionSignals.length))console.log('ADM_CELL_MOMENT2_SIGNAL '+JSON.stringify({id:r.id,hash:r.hash,whole:r.signals,subdecision:r.subdecisionSignals}));
}
