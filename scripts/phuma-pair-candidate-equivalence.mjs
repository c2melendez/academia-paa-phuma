// Cross-product candidate fingerprints: advisory screening only; no G or PASS.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export const PLAY_PIN='368906c144ea9329dae68090c1c53a728ec98a7c';
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const hash=s=>createHash('sha256').update(s).digest('hex');
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const norm=s=>s.normalize('NFKC').replace(/[−–—]/g,'-').replace(/[·⋅*]/g,'×').replace(/\//g,'÷').replace(/\[/g,'(').replace(/\]/g,')').replace(/\s+/g,'');
function fingerprint(s){
 const x=norm(s).replace(/(?<![\p{L}])[a-zA-Z](?![\p{L}])/gu,'□').replace(/([0-9□)])(?=[□(])/g,'$1×');
 if(!/^[\d□()+×÷^√-]+$/.test(x)||!/[+×÷^-]/.test(x)||!(/\d.*\d/.test(x)||/\d/.test(x)&&x.includes('□')))return null;
 return {exact:hash(x),structure:hash(x.replace(/\d+/g,'#'))};
}
export function visibleSignals(s){
 if(typeof s!=='string')return [];
 // Preserve word boundaries before extracting formula-like runs; single-letter
 // variable aliases are a review signal, not proof of semantic identity.
 const t=s.normalize('NFKC').replace(/[−–—]/g,'-').replace(/[·⋅*]/g,'×').replace(/\[/g,'(').replace(/\]/g,')').replace(/(?<![\p{L}])[a-zA-Z](?![\p{L}])/gu,'□');
 return [...new Map((t.match(/[0-9□()+×÷/^√\s-]+/g)??[]).map(fingerprint).filter(Boolean).map(x=>[x.exact,x])).values()];
}
export function compareCandidateFingerprints(play,sim,expected=PLAY_PIN){
 need(play.authority==='CANDIDATE_FINGERPRINTS_ONLY'&&play.checkout===expected&&play.active===450&&play.records.length===12,'wrong or stale Play candidate export');
 need(new Set(play.records.map(x=>x.id)).size===12&&play.records.every(x=>hex(x.previous_sha256)&&hex(x.candidate_sha256)&&x.previous_sha256!==x.candidate_sha256&&Array.isArray(x.operands)&&x.operands.length>0&&x.operands.every(y=>hex(y.exact)&&hex(y.structure))),'invalid candidate identity');
 need(Array.isArray(sim)&&sim.length>0&&new Set(sim.map(q=>q.id)).size===sim.length&&sim.every(q=>q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Operaciones'&&Array.isArray(q.options)),'invalid Sim scope');
 const prepared=sim.map(q=>({id:q.id,state:q.candidateOnly?'CANDIDATE':'ACTIVE',signals:[q.prompt,...q.options].flatMap(visibleSignals)}));
 const records=play.records.map(p=>({id:p.id,previous_sha256:p.previous_sha256,candidate_sha256:p.candidate_sha256,signals:prepared.flatMap(s=>{
  const exact=p.operands.filter(x=>s.signals.some(y=>x.exact===y.exact)).length;
  const structure=p.operands.filter(x=>s.signals.some(y=>x.structure===y.structure)).length;
  return exact||structure?[{sim_id:s.id,sim_state:s.state,exact_operands:exact,structural_operands:structure,disposition:'REVIEW_CROSS_FORMAT_SIGNAL'}]:[];
 }),semantic_status:'REVIEW'}));
 return {authority:'BILATERAL_CANDIDATE_SCREEN_ONLY_NO_PASS',play_checkout:play.checkout,sim_items:sim.length,sim_active:prepared.filter(x=>x.state==='ACTIVE').length,sim_candidates:prepared.filter(x=>x.state==='CANDIDATE').length,records,semantic_pass:0,activation_authorized:false,limitations:'Formula fingerprints over changed candidate decision and Sim prompt/options; aliases and numeric skeletons are signals only. No paraphrase, universal equivalence or full item originality inferred from absence of signals.'};
}
async function exportPlay(){
 const checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 need(checkout===PLAY_PIN,'wrong Play checkout');
 const load=p=>import(pathToFileURL(resolve(p)).href);
 const [{mathM3ActivePool},{MATH_LEVELS,MATH_MODES},{R79_IDS,repairOperationR79Candidate},{candidateScreen}]=await Promise.all([load('src/lib/math-m3.ts'),load('src/lib/math-m1.ts'),load('src/lib/math-operations-r79-candidate.ts'),load('qa/certification/rdg/preventive-originality.mjs')]);
 const active=MATH_LEVELS.flatMap(l=>MATH_MODES.flatMap(m=>mathM3ActivePool('Aritmética','Operaciones',l,m)));
 const front=JSON.parse(readFileSync('qa/certification/rdg/continuity-v80.json','utf8')).fronts.find(f=>f.block_id==='MAT-ARIT-01');
 const selected=new Map(front.selection_paths.flatMap(p=>JSON.parse(readFileSync(p,'utf8')).items).map(x=>[x.id,x.content_sha256]));
 const candidates=active.filter(q=>R79_IDS.includes(q.id)).map(repairOperationR79Candidate);
 const local=candidateScreen(active,candidates,selected);
 need(local.active===450&&local.candidates===12,'incomplete Play candidate scope');
 const byId=new Map(candidates.map(q=>[q.id,q]));
 const records=local.records.map(row=>{
  const text=byId.get(row.id).assertions[row.decision].text;
  const m=/^En otro cálculo, la expresión (.+) es equivalente a (.+) para todo entero □\.$/.exec(text);
  need(m,'unsupported candidate expression');
  const operands=m.slice(1).map(fingerprint).filter(Boolean);
  need(operands.length>0,'candidate has no formula fingerprint');
  return {id:row.id,previous_sha256:row.previous_sha256,candidate_sha256:row.candidate_sha256,operands};
 });
 return {authority:'CANDIDATE_FINGERPRINTS_ONLY',checkout,active:450,records};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [mode,input,output]=process.argv.slice(2);
 if(mode==='export')writeFileSync(input,JSON.stringify(await exportPlay(),null,2));
 else if(mode==='compare'){
  const [{BANK},{candidateBank}]=await Promise.all([import('../data/questionBank.js'),import('./phuma-pair-preventive-screen.mjs')]);
  const sim=[...BANK,...candidateBank()].filter(q=>q.area==='matematicas'&&q.topic==='Aritmética'&&q.subtopic==='Operaciones');
  const result={...compareCandidateFingerprints(JSON.parse(readFileSync(input,'utf8')),sim),sim_checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()};
  writeFileSync(output,JSON.stringify(result,null,2));
  console.log('ADM_BILATERAL_EQUIVALENCE '+JSON.stringify({play_checkout:result.play_checkout,sim_checkout:result.sim_checkout,ids:result.records.length,sim_active:result.sim_active,sim_candidates:result.sim_candidates,signal_ids:result.records.filter(r=>r.signals.length).length,semantic_pass:0}));
 }else throw Error('usage: export <file> | compare <input> <output>');
}
