import test from 'node:test';
import assert from 'node:assert/strict';
import {cellProcedureLinks,summarizeCellProcedureCoverage,reviewCellV111Parity} from '../qa/certification/cell-uni-procedure-links.mjs';
import {projectCellUniCoverageRepairs} from '../qa/certification/cell-uni-coverage-repairs.mjs';
test('procedure links require exact current identities and do not convert shared objectives into PASS',()=>{
 const r=cellProcedureLinks();assert.equal(r.records.length+r.unmatched.length,26);
 assert.ok(r.records.length>=16,'too few native anchors verified');
 assert.ok(['CE-R2-APP-1','CE-R2-APP-5','CE-T3'].every(id=>r.records.some(q=>q.node===id&&q.status==='PROCEDURE_REVIEW')));
 assert.ok(r.records.every(q=>q.content_hash.length===64&&q.procedure&&q.limit&&q.new_pass===0));
 assert.deepEqual(r.gaps,[]);assert.ok(r.records.some(q=>q.node==='CE-R2-APP-0'));assert.ok(r.records.some(q=>q.node==='CE-T6-R4'));
 assert.equal(r.c09,'REVIEW');assert.equal(r.new_pass,0);
 const stale=structuredClone(projectCellUniCoverageRepairs());stale.rows[0].prompt+=' alterado';
 assert.throws(()=>cellProcedureLinks({projection:stale}),/stale procedure identity/);
});

test('all six repaired Study identities have a focal procedure association; CE-03 is bound to worked support',()=>{
 const projection=projectCellUniCoverageRepairs(),r=cellProcedureLinks({projection});
 const repaired=[...projection.changes,...projection.coverage_changes];
 assert.equal(repaired.length,6);
 for(const q of repaired)assert.ok(r.records.some(p=>p.id===q.id&&p.content_hash===q.content_hash&&p.status==='PROCEDURE_REVIEW'),q.id);
 const nodes=r.records.map(p=>({id:p.node,objective_ids:[p.objective]}));
 assert.throws(()=>cellProcedureLinks({projection,nodes}),/missing native CE-03 worked support/);
 const withSupport=nodes.map(n=>n.id==='CE-03'?{...n,worked_example_hash:'a'.repeat(64)}:n);
 assert.equal(cellProcedureLinks({projection,nodes:withSupport}).records.length,r.records.length);
});
test('reverse coverage cannot hide unlinked native IDs, including other levels and modalities',()=>{
 const p=cellProcedureLinks().records[0];
 const a={id:p.id,hash:p.content_hash,role:p.role,family:p.family,level:p.level,objective_ids:[p.objective]};
 const b={...a,id:'unlinked-sibling'},c={...a,id:'unlinked-game',role:'juegos',mode:'clasificar',level:'avanzado'};
 const r=summarizeCellProcedureCoverage([a,b,c],[p]);
 assert.equal(r.linked,1);assert.equal(r.total,3);assert.deepEqual(r.unlinked_ids,[b.id,c.id]);assert.equal(r.buckets.length,2);
 assert.equal(r.c09,'REVIEW');assert.equal(r.new_pass,0);
 assert.throws(()=>summarizeCellProcedureCoverage([{...a,hash:'b'.repeat(64)}],[p]),/stale procedure association/);
 assert.throws(()=>summarizeCellProcedureCoverage([a,a],[p]),/duplicate forward identity/);
 assert.throws(()=>summarizeCellProcedureCoverage([{...a,level:'avanzado'}],[p]),/Expected values/);
});

test('v1.11 requires an exact content and taught bridge witness per focal ID; form analogy is not a PASS',()=>{
 const projection=projectCellUniCoverageRepairs(),links=cellProcedureLinks({projection}).records;
 const specs=[['modification','CE-03','foundation'],['growth','CE-01','rule'],['tissue','CE-01','rule'],['fraction','CE-03','rule'],['separate','CE-03','rule'],['balance','CE-03','example']];
 const support=specs.map(([id,objective,key])=>({id,objective,bridge_id:objective+'-UNI-'+key,hash:'a'.repeat(64)}));
 const delta=support.map(x=>({id:x.bridge_id,objective:x.objective,hash:x.hash}));
 const input={projection,links,support,delta,play_checkout:'9edbb4d3add1921b70774e7c05deae72de5a45e2'};
 const r=reviewCellV111Parity(input);assert.equal(r.pc_candidate_support,6);assert.equal(r.pf_analogue,3);assert.equal(r.pf_depth_review,3);assert.equal(r.new_pass,0);assert.equal(r.c09,'REVIEW');
 assert.ok(r.records.every(x=>x.pc.status==='CANDIDATE_SUPPORT_REVIEW'&&x.pf.physical_page===x.pf.printed_page+1));
 const stale=structuredClone(support);stale[0].hash='b'.repeat(64);assert.throws(()=>reviewCellV111Parity({...input,support:stale}),/stale taught support/);
 assert.throws(()=>reviewCellV111Parity({...input,links:links.filter(x=>!x.id.endsWith('basico-023'))}),/missing procedure link/);
 assert.throws(()=>reviewCellV111Parity({...input,play_checkout:'0'.repeat(40)}));
});

test('v1.11 reserved Operations: 24 exact cases, repaired divisor support and four form depth reviews, no PASS',async()=>{
 const {reviewOperationsV111Parity}=await import('../qa/certification/operations-uni-procedure-links.mjs');
 const {operationsExamCandidates}=await import('../data/operationsExamCandidates.js');
 const by=new Map();const entries=[["OP-01","A11","A12"],["OP-01","A3","A2"],["OP-02","A1","A18"],["OP-02","A7","A19"],["OP-03","A5","A14"],["OP-03","A16","A23-R5"],["OP-04","A6","A9"],["OP-04","A20","A12"],["OP-01","A13","A11"],["OP-01","A3","A13"],["OP-02","A18","A19"],["OP-02","A19","A7"],["OP-03","A14","A5"],["OP-03","A25-R5","A16"],["OP-04","A6","A9"],["OP-04","A9","A20"],["OP-01","A13","A3"],["OP-01","A13","A12"],["OP-02","A18","A7"],["OP-02","A19","A18"],["OP-03","A8","A14"],["OP-03","A25-R5","A23-R5"],["OP-04","A6","A9"],["OP-04","A20","A9"]];
 for(const [objective,...ids] of entries)for(const id of ids){const n=by.get(id)??{id,objective_ids:[],hash:'a'.repeat(64)};if(!n.objective_ids.includes(objective))n.objective_ids.push(objective);by.set(id,n);}
 by.set('OP-03-UNI-inverse-divisor',{id:'OP-03-UNI-inverse-divisor',objective_ids:['OP-03'],hash:'b'.repeat(64)});
 const input={bank:operationsExamCandidates,support:[...by.values()],play_checkout:'9edbb4d3add1921b70774e7c05deae72de5a45e2'};
 const r=reviewOperationsV111Parity(input);assert.equal(r.records.length,24);assert.equal(r.pc_candidate_support,24);assert.equal(r.pc_gap,0);assert.equal(r.pf_analogue,20);assert.equal(r.pf_depth_review,4);assert.equal(r.new_pass,0);
 const stale=structuredClone(input.bank);stale[0].prompt+=' alterado';assert.throws(()=>reviewOperationsV111Parity({...input,bank:stale}),/stale reserved stimulus/);
 assert.throws(()=>reviewOperationsV111Parity({...input,support:input.support.filter(x=>x.id!=='A11')}),/missing native taught node/);
 assert.throws(()=>reviewOperationsV111Parity({...input,support:input.support.filter(x=>x.id!=='OP-03-UNI-inverse-divisor')}),/missing native inverse divisor support/);
 const options=structuredClone(input.bank);options[0].options.reverse();assert.throws(()=>reviewOperationsV111Parity({...input,bank:options}),/stale reserved alternatives/);
});

test('v1.11 150 Study rows use visible reconstruction, family level and native nodes without automatic PASS',async()=>{
 const {reviewOperationsStudyV111Parity}=await import('../qa/certification/operations-uni-procedure-links.mjs');
 const {prepareStudyC09Publication}=await import('../qa/certification/operations-study-c09-admission.mjs');
 const bank=prepareStudyC09Publication().bank;
 const groups={'OP-01':['A1','A11','A12','A2','A3','A13'],'OP-02':['A4','A10','A17','A19'],'OP-03':['A5','A14','A16','A21-R5','A23-R5'],'OP-04':['A6','A9','A20']};
 const support=Object.entries(groups).flatMap(([objective,ids])=>ids.map(id=>({id,objective_ids:[objective],hash:'a'.repeat(64)})));
 const input={bank,support,play_checkout:'9edbb4d3add1921b70774e7c05deae72de5a45e2'};
 const r=reviewOperationsStudyV111Parity(input);assert.equal(r.records.length,150);assert.equal(r.families,24);assert.equal(r.pf_analogue,135);assert.equal(r.pf_depth_review,15);assert.equal(r.new_pass,0);assert.equal(r.c09,'REVIEW');
 const stale=structuredClone(bank);stale[0].correct=(stale[0].correct+1)%4;assert.throws(()=>reviewOperationsStudyV111Parity({...input,bank:stale}),/visible oracle mismatch/);
 const wrong=structuredClone(bank);wrong[0].familyId='r128-division';assert.throws(()=>reviewOperationsStudyV111Parity({...input,bank:wrong}),/unmapped Study expression/);
 assert.throws(()=>reviewOperationsStudyV111Parity({...input,support:support.filter(x=>x.id!=='A1')}),/missing native Study node/);
});

test('game PC is decision-specific, PF is not required and no full-item PASS is inferred',async()=>{
 const {reviewOperationsGameV111Parity}=await import('../qa/certification/operations-uni-procedure-links.mjs');
 const hash='a'.repeat(64),games=[];
 for(const [level,n] of Object.entries({principiante:30,intermedio:50,avanzado:70}))for(const mode of ['clasificar','quiz','construir'])for(let i=0;i<n;i++){
  let decisions=level==='avanzado'&&mode==='clasificar'&&i<12?[{kind:'UNIVERSAL_EQUIVALENCE_ASSERTION',hash,node:'OP-03-UNI-identity'}]:level==='avanzado'&&mode==='quiz'&&i<3?[{kind:'EQUATION_PRIMARY_PROMPT',hash,node:'A23-R5',objective:'OP-03',nodes:['A23-R5'],procedure:'Reunir coeficientes y comprobar.',review_source_hash:hash}]:mode==='clasificar'&&((level==='principiante'&&i<4)||(level==='intermedio'&&i<11))?Array.from({length:3},(_,index)=>({kind:'BASIC_INTERMEDIATE_ASSERTION',index,hash:String(index).repeat(64),objective:level==='principiante'?'OP-01':'OP-02',nodes:[level==='principiante'?'A2':'A4'],procedure:'Reconstrucción de decisión visible.',review_source_hash:hash})):[];
  const rational={objective:'OP-04',nodes:['A6','A9'],procedure:'Reconstrucción racional exacta.',review_source_hash:hash};
  if(level==='intermedio'&&mode!=='clasificar'&&i>=10&&i<19)decisions=[{kind:'RATIONAL_RESULT',hash:'c'.repeat(64),...rational},...(mode==='construir'?[{kind:'RATIONAL_INTERMEDIATE',hash:'d'.repeat(64),...rational}]:[])];
  if(mode==='clasificar'&&((level==='intermedio'&&i>=11&&i<17)||(level==='avanzado'&&i>=12&&i<15)))decisions=Array.from({length:3},(_,index)=>({kind:'RATIONAL_ASSERTION',index,hash:String(index).repeat(64),...rational}));
  games.push({id:level+mode+i,hash,level,mode,family:'fixture',operation:null,decisions,numeric_decisions:[]});
 }
 const native=games.map(({id,hash})=>({id,hash})),support=[...['OP-03-UNI-identity','A23-R5'].map(id=>({id,hash,objective_ids:['OP-03']})),{id:'A2',hash,objective_ids:['OP-01']},{id:'A4',hash,objective_ids:['OP-02']},{id:'A6',hash,objective_ids:['OP-04']},{id:'A9',hash,objective_ids:['OP-04']}];
 const input={games,native,support,play_checkout:'9edbb4d3add1921b70774e7c05deae72de5a45e2'};
 const r=reviewOperationsGameV111Parity(input);assert.equal(r.inventory,450);assert.equal(r.focal_ids,57);assert.equal(r.unreviewed_ids,393);assert.equal(r.basic_intermediate_claims,45);assert.equal(r.all_classification_decisions_linked,24);assert.equal(r.rational_calculation_ids,18);assert.equal(r.rational_classification_decisions,27);assert.equal(r.full_item_pc,0);assert.equal(r.pf,'NOT_APPLICABLE_GAMES');assert.equal(r.new_pass,0);
 assert.throws(()=>reviewOperationsGameV111Parity({...input,support:support.slice(1)}),/missing game procedure support/);
 const unknownGame=structuredClone(games);
 unknownGame[0].id='absent-from-native-inventory';
 delete unknownGame[0].hash;
 assert.throws(()=>reviewOperationsGameV111Parity({...input,games:unknownGame}),/native game identity mismatch/);
 const unsigned=native.map((row,i)=>i===0?{id:row.id}:row);
 const noHash=structuredClone(games);
 delete noHash[0].hash;
 assert.throws(()=>reviewOperationsGameV111Parity({...input,games:noHash,native:unsigned}),/native game identity mismatch/);
 const calc=structuredClone(games);
 const quiz=calc.find(q=>q.level==='principiante'&&q.mode==='quiz'),construction=calc.find(q=>q.level==='intermedio'&&q.mode==='construir');
 const result={kind:'CALCULATION_RESULT',hash:'c'.repeat(64),objective:'OP-01',nodes:['A2'],procedure:'Agrupar antes de multiplicar.',review_source_hash:hash};
 quiz.decisions=[result];construction.decisions=[result,{...result,kind:'CALCULATION_INTERMEDIATE',hash:'d'.repeat(64)}];
 const reviewed=reviewOperationsGameV111Parity({...input,games:calc});assert.equal(reviewed.focal_ids,59);assert.equal(reviewed.calculation_ids,2);assert.equal(reviewed.construction_intermediate,1);assert.equal(reviewed.full_item_pc,0);
 const advanced=structuredClone(calc);const a=advanced.find(q=>q.level==='avanzado'&&q.mode==='construir');const witness={objective:'OP-03',nodes:['A23-R5'],procedure:'Reunir coeficientes y comprobar.',review_source_hash:hash};a.decisions=[{kind:'ADVANCED_RESULT',hash:'c'.repeat(64),...witness},{kind:'ADVANCED_INTERMEDIATE',hash:'d'.repeat(64),...witness}];const ar=reviewOperationsGameV111Parity({...input,games:advanced});assert.equal(ar.focal_ids,60);assert.equal(ar.advanced_calculation_ids,4);assert.equal(ar.advanced_new_ids,1);assert.equal(ar.advanced_construction_intermediate,1);assert.equal(ar.advanced_unmatched_ids.length,136);const broken=structuredClone(advanced);broken.find(q=>q.id===a.id).decisions.pop();assert.throws(()=>reviewOperationsGameV111Parity({...input,games:broken}));
 const numeric=structuredClone(games),n=numeric.find(q=>q.mode==='clasificar'&&!q.decisions.length);n.numeric_decisions=[{kind:'NUMERIC_ASSERTION',index:0,hash:'d'.repeat(64),objective:'OP-01',nodes:['A2','A3','A13'],procedure:'Resolver operaciones visibles.',review_source_hash:hash}];const numericSupport=[...support,{id:'A3',hash,objective_ids:['OP-01']},{id:'A13',hash,objective_ids:['OP-01']}];const nr=reviewOperationsGameV111Parity({...input,games:numeric,support:numericSupport});assert.equal(nr.numeric_ids,1);assert.equal(nr.numeric_new_ids,1);assert.equal(nr.numeric_claims,1);assert.equal(nr.focal_ids,58);assert.equal(nr.full_item_pc,0);assert.throws(()=>reviewOperationsGameV111Parity({...input,games:numeric}),/missing numeric support/);
 const duplicate=structuredClone(numeric);duplicate.find(q=>q.id===n.id).numeric_decisions.push(n.numeric_decisions[0]);assert.throws(()=>reviewOperationsGameV111Parity({...input,games:duplicate,support:numericSupport}));
 const unsupported=structuredClone(calc);unsupported.find(q=>q.id===quiz.id).decisions[0].nodes=['absent'];assert.throws(()=>reviewOperationsGameV111Parity({...input,games:unsupported}),/missing game procedure support/);
 const repeated=structuredClone(calc);repeated.find(q=>q.id===construction.id).decisions[1].hash=result.hash;assert.throws(()=>reviewOperationsGameV111Parity({...input,games:repeated}));
 const stale=structuredClone(games);stale[0].hash='b'.repeat(64);assert.throws(()=>reviewOperationsGameV111Parity({...input,games:stale}),/native game identity mismatch/);
 const missing=structuredClone(games);missing.find(q=>q.level==='principiante'&&q.decisions.length).decisions.pop();assert.throws(()=>reviewOperationsGameV111Parity({...input,games:missing}));
 const rationalGap=structuredClone(games);rationalGap.find(q=>q.decisions[0]?.kind==='RATIONAL_ASSERTION').decisions.pop();assert.throws(()=>reviewOperationsGameV111Parity({...input,games:rationalGap}));
 const rationalWrong=structuredClone(games);rationalWrong.find(q=>q.decisions[0]?.kind==='RATIONAL_RESULT').decisions[0].objective='OP-01';assert.throws(()=>reviewOperationsGameV111Parity({...input,games:rationalWrong}));
 const wrongSupport=support.map(n=>n.id==='A2'?{...n,objective_ids:['OP-04']}:n);assert.throws(()=>reviewOperationsGameV111Parity({...input,support:wrongSupport}),/game support objective mismatch/);
});

test('v1.11 impact adjudication preserves historical receipts and fails closed on exact identity drift',async()=>{
 const {revalidateOperationsV111}=await import('../qa/certification/operations-uni-procedure-links.mjs');
 const {digest}=await import('../qa/certification/incremental-index.mjs');
 const play_checkout='9edbb4d3add1921b70774e7c05deae72de5a45e2',bank=Array.from({length:174},(_,i)=>({id:'fixture-'+i,level:'basico',objective:'OP-01',familyId:'fixture',bankRole:i<150?'estudio':'simulacro'}));
 const historical=bank.map(q=>({id:q.id,content_hash:digest(q),semantic_status:'PASS_SEMANTIC',oracle_status:'VERIFIED',teacher_status:'PENDING',empirical_status:'NOT_RUN',publication:{checkout:'a'.repeat(40),run:1},criteria:Object.fromEntries([...'ABCDEFGH'].map(k=>[k,{status:'ASSESSED_SUFFICIENT',score:3,reason:'fixture',evidence:[{fixture:true}],...(k==='B'?{oracle_status:'VERIFIED'}:{})}]))}));
 const parity=bank.map((q,i)=>({id:q.id,content_hash:digest(q),level:q.level,objective:q.objective,family:q.familyId,role:q.bankRole,pc:{status:'CANDIDATE_SUPPORT_REVIEW',play_checkout,procedure:'Calcular el valor visible.',evidence:[{id:'A1',hash:'b'.repeat(64)}]},pf:{status:i<19?'FORM_DEPTH_REVIEW':'FORM_ANALOGUE_REVIEW',source:{sha256:'cd248afe2a90605b1037f3b2fa6d32f070a6a457a6c4830d24b6c6784eaeabf0'},printed_page:60,physical_page:61,example:50,comparison:'fixture form'}}));
 const input={bank,historical,parity,play_checkout},before=structuredClone(historical);
 const a=revalidateOperationsV111(input);assert.equal(a.reviewed,174);assert.equal(a.all_criteria_ready,155);assert.equal(a.h_pending,19);assert.equal(a.new_pass,0);assert.deepEqual(historical,before);
 assert.ok(a.records.every(q=>q.semantic_status==='REVIEW'&&q.historical_semantic_status==='PASS_SEMANTIC'));
 const stale=structuredClone(historical);stale[0].content_hash='f'.repeat(64);assert.throws(()=>revalidateOperationsV111({...input,historical:stale}),/historical payload drift/);
 const bad=structuredClone(historical);bad[0].criteria.B.oracle_status='PENDING';assert.throws(()=>revalidateOperationsV111({...input,historical:bad}));
});

test('contextual PF repairs preserve all 19 historical keys and produce exact candidate successors',async()=>{
 const {projectOperationsV111FormRepairs,reconstructOperationsContextualForm}=await import('../qa/certification/operations-uni-procedure-links.mjs');
 const {prepareStudyC09Publication}=await import('../qa/certification/operations-study-c09-admission.mjs');
 const {prepareExclusivePublication}=await import('../qa/certification/exclusive-operations-admission.mjs');
 const {digest}=await import('../qa/certification/incremental-index.mjs');
 const bank=[...prepareStudyC09Publication().bank,...prepareExclusivePublication().bank],prior=structuredClone(bank);
 const affected=q=>q.objective==='OP-03'&&(q.bankRole==='estudio'||q.id.endsWith('-06')||q.id.endsWith('avanzado-05'));
 const impact={records:bank.map(q=>({id:q.id,content_hash:digest(q),pending:affected(q)?['H']:[]}))};
 const result=projectOperationsV111FormRepairs({bank,impact});assert.equal(result.changes.length,19);assert.equal(result.new_pass,0);assert.deepEqual(bank,prior);
 for(const q of result.rows.filter(affected)){assert.equal(q.candidateOnly,true);assert.equal(q.reviewStatus,'REVIEW');assert.equal(q.options[q.correct],reconstructOperationsContextualForm(q.prompt).answer);}
 assert.equal(result.rows.filter(q=>digest(q)!==digest(bank.find(p=>p.id===q.id))).length,19);
 assert.throws(()=>reconstructOperationsContextualForm('Hay 2 cajas con 1 piezas en cada una. Se agregan por igual más piezas a cada caja hasta tener 7 piezas en total. ¿Cuántas se agregaron a cada caja?'));
 const stale=structuredClone(bank);stale.find(affected).prompt+=' alterado';assert.throws(()=>projectOperationsV111FormRepairs({bank:stale,impact}));
});

test('v1.11 advances five held reserved procedures while the scale case stays open on historical R4 evidence',()=>{
 const projection=projectCellUniCoverageRepairs(),r=cellProcedureLinks({projection});
 const rows=r.records.filter(x=>x.pf);
 assert.equal(rows.length,5);
 assert.deepEqual(rows.map(x=>x.id).sort(),['basico-003','basico-004','intermedio-001','intermedio-005','avanzado-003'].map(x=>'adm-simulacro-celula-'+x).sort());
 assert.equal(rows.filter(x=>x.pf.status==='FORM_ANALOGUE_REVIEW').length,3);
 assert.equal(rows.filter(x=>x.pf.status==='FORM_DEPTH_REVIEW').length,2);
 assert.ok(rows.every(x=>x.role==='simulacro'&&x.new_pass===0&&x.pf.physical_page===x.pf.printed_page+1));
 assert.equal(r.reserved_pending.length,1);assert.equal(r.reserved_pending[0].id,'adm-simulacro-celula-basico-002');
 assert.ok(!r.records.some(x=>x.id===r.reserved_pending[0].id));assert.equal(r.c09,'REVIEW');
 const nodes=r.records.map(x=>({id:x.node,objective_ids:[x.objective],worked_example_hash:'a'.repeat(64)}));
 assert.equal(cellProcedureLinks({projection,nodes}).records.filter(x=>x.pf).length,5);
 assert.throws(()=>cellProcedureLinks({projection,nodes:nodes.filter(x=>x.id!=='CE-02')}),/missing native Repaso node/);
 console.log('ADM_CELL_V111_HELD_RESERVED '+JSON.stringify({linked:rows.length,form_analogue:3,form_depth_review:2,scale_pending:1,new_pass:0}));
});

test('current C09 uses the single-decision successor hash and preserves the historical comparison',async()=>{
 const {currentCellProcedureLinks}=await import('../qa/certification/cell-uni-procedure-links.mjs');
 const {projectCellUniSingleDecisionRepair}=await import('../qa/certification/cell-uni-coverage-repairs.mjs');
 const projection=projectCellUniSingleDecisionRepair(),old=cellProcedureLinks();
 const current=currentCellProcedureLinks({projection});
 const id='adm-estudio-celula-avanzado-026';
 assert.equal(current.records.find(x=>x.id===id).content_hash,'805538dac5dea1f42d7ad5121fe32c2e0cdd51cbbea86b70678773cc659b06a9');
 assert.equal(old.records.find(x=>x.id===id).content_hash,'6316641c87c26d7f5e70d588ef7876f3133cad65e0e388f0755b434dd50a5848');
 assert.equal(current.study_current_reconciled,1);assert.equal(current.reserved_pending.length,1);
 assert.equal(current.records.find(x=>x.id.endsWith('basico-003')&&x.role==='simulacro').pf.example,'Práctica 99');
 assert.equal(current.records.find(x=>x.id.endsWith('intermedio-001')&&x.role==='simulacro').pf.example,'Práctica 81');
 assert.throws(()=>currentCellProcedureLinks({projection:projectCellUniCoverageRepairs()}),/stale current procedure identity/);
 const changed=structuredClone(projection);changed.rows.find(x=>x.id===id).prompt+=' alterado';
 assert.throws(()=>currentCellProcedureLinks({projection:changed}),/stale current procedure identity/);
 assert.equal(current.new_pass,0);
});
test('current scale association is conditional on the exact previously executed R4 UI and audit bytes',async()=>{
 const {currentCellProcedureLinks}=await import('../qa/certification/cell-uni-procedure-links.mjs');
 assert.throws(()=>currentCellProcedureLinks({scaleRoot:'./not-a-real-r4-checkout'}));
 if(process.env.ADM_CELL_R4_SCALE_ROOT){
  const r=currentCellProcedureLinks({scaleRoot:process.env.ADM_CELL_R4_SCALE_ROOT});
  const scale=r.records.find(x=>x.id==='adm-simulacro-celula-basico-002');
  assert.ok(scale);assert.equal(scale.support.run,48025984842);assert.equal(scale.support.profiles.length,4);
  assert.equal(scale.pf.example,'Práctica 89');assert.equal(r.records.filter(x=>x.pf).length,6);assert.equal(r.reserved_pending.length,0);
  assert.equal(r.c09,'REVIEW');assert.equal(r.new_pass,0);
  console.log('ADM_CELL_CURRENT_RESERVED_PC_PF '+JSON.stringify({linked:6,scale_witness:scale.support.checkout,current_study_hash:1,new_pass:0}));
 }
});

test('published R4 supplies the scale procedure without admitting the reserved item',{skip:!process.env.ADM_CELL_R4_PAGES_ROOT},async()=>{
 const {currentCellProcedureLinks}=await import('../qa/certification/cell-uni-procedure-links.mjs');
 const observed=currentCellProcedureLinks({scaleRoot:process.env.ADM_CELL_R4_PAGES_ROOT});
 const item=observed.records.find(q=>q.id==='adm-simulacro-celula-basico-002');
 assert.equal(item.support.authority,'PUBLISHED_R4_SCALE_SUPPORT_NO_PASS');
 assert.equal(item.support.pages_run,48671446608);
 assert.equal(item.support.profiles.length,4);
 assert.equal(item.pf.status,'FORM_ANALOGUE_REVIEW');
 assert.equal(observed.reserved_pending.length,0);
 assert.equal(observed.c09,'REVIEW');
 assert.equal(observed.new_pass,0);
});

test('v1.11 adjudicates the actual 30 distinct internal Operations signals by operative quantities, not lexical distance',async()=>{
 const {projectOperationsV111FormRepairs,reviewOperationsV111LocalVariants}=await import('../qa/certification/operations-uni-procedure-links.mjs');
 const {prepareStudyC09Publication}=await import('../qa/certification/operations-study-c09-admission.mjs');
 const {prepareExclusivePublication}=await import('../qa/certification/exclusive-operations-admission.mjs');
 const {digest}=await import('../qa/certification/incremental-index.mjs');
 const bank=[...prepareStudyC09Publication().bank,...prepareExclusivePublication().bank];
 // Exact observed candidate identities and signals from successful run
 // 48046532537/job 147409034360, checkout 979fd856e7209d6807db2f3446bc230fa6334823,
 // Play 9edbb4d3add1921b70774e7c05deae72de5a45e2, artifact 16161317115
 // sha256:23d82dc103b27b7480ab5dcb80332128ce496ec31bebd03e253882de6c125fad.
 const screen=[{"id":"adm-study-op-c09-basico-op-03-1","hash":"e8b101e4810dba12c47ca22b2905792001ae2f6b3c93213d616df3e31c4cad4f","compared":685,"signals":[{"peer":"adm-study-op-c09-basico-op-03-2","peer_hash":"a1dc7ef1c32486e125c70b7f85b397bddfb63e64b2f80e167fe4a31def3b29c0","exact":false,"compound":false,"near":0.5862,"part":null},{"peer":"adm-study-op-c09-basico-op-03-3","peer_hash":"01da786dd8bb7d8a80d87b27820981934238bdd7acc35b2c159415a04ad14d1f","exact":false,"compound":false,"near":0.5862,"part":null},{"peer":"adm-study-op-c09-basico-op-03-4","peer_hash":"ddf281e469065fc43b969ba1c12401615d71381bc2bd3542fd602368b74c6cb4","exact":false,"compound":false,"near":0.7037,"part":null},{"peer":"adm-study-op-c09-basico-op-03-5","peer_hash":"5f891f4cf5a5d84a5e780803e08188b9ea525b8b84d313fc7711283a3a161903","exact":false,"compound":false,"near":0.5862,"part":null}]},{"id":"adm-study-op-c09-basico-op-03-2","hash":"a1dc7ef1c32486e125c70b7f85b397bddfb63e64b2f80e167fe4a31def3b29c0","compared":685,"signals":[{"peer":"adm-study-op-c09-basico-op-03-1","peer_hash":"e8b101e4810dba12c47ca22b2905792001ae2f6b3c93213d616df3e31c4cad4f","exact":false,"compound":false,"near":0.5862,"part":null},{"peer":"adm-study-op-c09-basico-op-03-3","peer_hash":"01da786dd8bb7d8a80d87b27820981934238bdd7acc35b2c159415a04ad14d1f","exact":false,"compound":false,"near":0.5862,"part":null},{"peer":"adm-study-op-c09-basico-op-03-4","peer_hash":"ddf281e469065fc43b969ba1c12401615d71381bc2bd3542fd602368b74c6cb4","exact":false,"compound":false,"near":0.5862,"part":null},{"peer":"adm-study-op-c09-basico-op-03-5","peer_hash":"5f891f4cf5a5d84a5e780803e08188b9ea525b8b84d313fc7711283a3a161903","exact":false,"compound":false,"near":0.5862,"part":null}]},{"id":"adm-study-op-c09-basico-op-03-3","hash":"01da786dd8bb7d8a80d87b27820981934238bdd7acc35b2c159415a04ad14d1f","compared":685,"signals":[{"peer":"adm-study-op-c09-basico-op-03-1","peer_hash":"e8b101e4810dba12c47ca22b2905792001ae2f6b3c93213d616df3e31c4cad4f","exact":false,"compound":false,"near":0.5862,"part":null},{"peer":"adm-study-op-c09-basico-op-03-2","peer_hash":"a1dc7ef1c32486e125c70b7f85b397bddfb63e64b2f80e167fe4a31def3b29c0","exact":false,"compound":false,"near":0.5862,"part":null},{"peer":"adm-study-op-c09-basico-op-03-4","peer_hash":"ddf281e469065fc43b969ba1c12401615d71381bc2bd3542fd602368b74c6cb4","exact":false,"compound":false,"near":0.5862,"part":null},{"peer":"adm-study-op-c09-basico-op-03-5","peer_hash":"5f891f4cf5a5d84a5e780803e08188b9ea525b8b84d313fc7711283a3a161903","exact":false,"compound":false,"near":0.5862,"part":null}]},{"id":"adm-study-op-c09-basico-op-03-4","hash":"ddf281e469065fc43b969ba1c12401615d71381bc2bd3542fd602368b74c6cb4","compared":685,"signals":[{"peer":"adm-study-op-c09-basico-op-03-1","peer_hash":"e8b101e4810dba12c47ca22b2905792001ae2f6b3c93213d616df3e31c4cad4f","exact":false,"compound":false,"near":0.7037,"part":null},{"peer":"adm-study-op-c09-basico-op-03-2","peer_hash":"a1dc7ef1c32486e125c70b7f85b397bddfb63e64b2f80e167fe4a31def3b29c0","exact":false,"compound":false,"near":0.5862,"part":null},{"peer":"adm-study-op-c09-basico-op-03-3","peer_hash":"01da786dd8bb7d8a80d87b27820981934238bdd7acc35b2c159415a04ad14d1f","exact":false,"compound":false,"near":0.5862,"part":null},{"peer":"adm-study-op-c09-basico-op-03-5","peer_hash":"5f891f4cf5a5d84a5e780803e08188b9ea525b8b84d313fc7711283a3a161903","exact":false,"compound":false,"near":0.5862,"part":null}]},{"id":"adm-study-op-c09-basico-op-03-5","hash":"5f891f4cf5a5d84a5e780803e08188b9ea525b8b84d313fc7711283a3a161903","compared":685,"signals":[{"peer":"adm-study-op-c09-basico-op-03-1","peer_hash":"e8b101e4810dba12c47ca22b2905792001ae2f6b3c93213d616df3e31c4cad4f","exact":false,"compound":false,"near":0.5862,"part":null},{"peer":"adm-study-op-c09-basico-op-03-2","peer_hash":"a1dc7ef1c32486e125c70b7f85b397bddfb63e64b2f80e167fe4a31def3b29c0","exact":false,"compound":false,"near":0.5862,"part":null},{"peer":"adm-study-op-c09-basico-op-03-3","peer_hash":"01da786dd8bb7d8a80d87b27820981934238bdd7acc35b2c159415a04ad14d1f","exact":false,"compound":false,"near":0.5862,"part":null},{"peer":"adm-study-op-c09-basico-op-03-4","peer_hash":"ddf281e469065fc43b969ba1c12401615d71381bc2bd3542fd602368b74c6cb4","exact":false,"compound":false,"near":0.5862,"part":null}]},{"id":"adm-study-op-c09-intermedio-op-03-1","hash":"c924a158dc116cb8413c7db1a24afb3c304175dfdc1a869d83ca5ef70e6c3ba6","compared":685,"signals":[{"peer":"adm-study-op-c09-intermedio-op-03-2","peer_hash":"19ddbb0eb3dbf381128f1565d4a46425a406cbf208931afec9079c7ec1381664","exact":false,"compound":false,"near":0.625,"part":null},{"peer":"adm-study-op-c09-intermedio-op-03-3","peer_hash":"28c87fffc5e54241ac3c88aa5ea237375fd066cac0bb87bda9362b4e52a4acfa","exact":false,"compound":false,"near":0.625,"part":null},{"peer":"adm-study-op-c09-intermedio-op-03-4","peer_hash":"9b815c53eba35a0d1baaf67ee6e2315df61f7f41377576ac1e8d646c9e7cb317","exact":false,"compound":false,"near":0.625,"part":null},{"peer":"adm-study-op-c09-intermedio-op-03-5","peer_hash":"a2eeaa1285eceddc3bcab164e8f5c175bf588de5fbf7b99cca5f16f0c9ace7f3","exact":false,"compound":false,"near":0.625,"part":null}]},{"id":"adm-study-op-c09-intermedio-op-03-2","hash":"19ddbb0eb3dbf381128f1565d4a46425a406cbf208931afec9079c7ec1381664","compared":685,"signals":[{"peer":"adm-study-op-c09-intermedio-op-03-1","peer_hash":"c924a158dc116cb8413c7db1a24afb3c304175dfdc1a869d83ca5ef70e6c3ba6","exact":false,"compound":false,"near":0.625,"part":null},{"peer":"adm-study-op-c09-intermedio-op-03-3","peer_hash":"28c87fffc5e54241ac3c88aa5ea237375fd066cac0bb87bda9362b4e52a4acfa","exact":false,"compound":false,"near":0.625,"part":null},{"peer":"adm-study-op-c09-intermedio-op-03-4","peer_hash":"9b815c53eba35a0d1baaf67ee6e2315df61f7f41377576ac1e8d646c9e7cb317","exact":false,"compound":false,"near":0.625,"part":null},{"peer":"adm-study-op-c09-intermedio-op-03-5","peer_hash":"a2eeaa1285eceddc3bcab164e8f5c175bf588de5fbf7b99cca5f16f0c9ace7f3","exact":false,"compound":false,"near":0.625,"part":null}]},{"id":"adm-study-op-c09-intermedio-op-03-3","hash":"28c87fffc5e54241ac3c88aa5ea237375fd066cac0bb87bda9362b4e52a4acfa","compared":685,"signals":[{"peer":"adm-study-op-c09-intermedio-op-03-1","peer_hash":"c924a158dc116cb8413c7db1a24afb3c304175dfdc1a869d83ca5ef70e6c3ba6","exact":false,"compound":false,"near":0.625,"part":null},{"peer":"adm-study-op-c09-intermedio-op-03-2","peer_hash":"19ddbb0eb3dbf381128f1565d4a46425a406cbf208931afec9079c7ec1381664","exact":false,"compound":false,"near":0.625,"part":null},{"peer":"adm-study-op-c09-intermedio-op-03-4","peer_hash":"9b815c53eba35a0d1baaf67ee6e2315df61f7f41377576ac1e8d646c9e7cb317","exact":false,"compound":false,"near":0.625,"part":null},{"peer":"adm-study-op-c09-intermedio-op-03-5","peer_hash":"a2eeaa1285eceddc3bcab164e8f5c175bf588de5fbf7b99cca5f16f0c9ace7f3","exact":false,"compound":false,"near":0.625,"part":null}]},{"id":"adm-study-op-c09-intermedio-op-03-4","hash":"9b815c53eba35a0d1baaf67ee6e2315df61f7f41377576ac1e8d646c9e7cb317","compared":685,"signals":[{"peer":"adm-study-op-c09-intermedio-op-03-1","peer_hash":"c924a158dc116cb8413c7db1a24afb3c304175dfdc1a869d83ca5ef70e6c3ba6","exact":false,"compound":false,"near":0.625,"part":null},{"peer":"adm-study-op-c09-intermedio-op-03-2","peer_hash":"19ddbb0eb3dbf381128f1565d4a46425a406cbf208931afec9079c7ec1381664","exact":false,"compound":false,"near":0.625,"part":null},{"peer":"adm-study-op-c09-intermedio-op-03-3","peer_hash":"28c87fffc5e54241ac3c88aa5ea237375fd066cac0bb87bda9362b4e52a4acfa","exact":false,"compound":false,"near":0.625,"part":null},{"peer":"adm-study-op-c09-intermedio-op-03-5","peer_hash":"a2eeaa1285eceddc3bcab164e8f5c175bf588de5fbf7b99cca5f16f0c9ace7f3","exact":false,"compound":false,"near":0.625,"part":null}]},{"id":"adm-study-op-c09-intermedio-op-03-5","hash":"a2eeaa1285eceddc3bcab164e8f5c175bf588de5fbf7b99cca5f16f0c9ace7f3","compared":685,"signals":[{"peer":"adm-study-op-c09-intermedio-op-03-1","peer_hash":"c924a158dc116cb8413c7db1a24afb3c304175dfdc1a869d83ca5ef70e6c3ba6","exact":false,"compound":false,"near":0.625,"part":null},{"peer":"adm-study-op-c09-intermedio-op-03-2","peer_hash":"19ddbb0eb3dbf381128f1565d4a46425a406cbf208931afec9079c7ec1381664","exact":false,"compound":false,"near":0.625,"part":null},{"peer":"adm-study-op-c09-intermedio-op-03-3","peer_hash":"28c87fffc5e54241ac3c88aa5ea237375fd066cac0bb87bda9362b4e52a4acfa","exact":false,"compound":false,"near":0.625,"part":null},{"peer":"adm-study-op-c09-intermedio-op-03-4","peer_hash":"9b815c53eba35a0d1baaf67ee6e2315df61f7f41377576ac1e8d646c9e7cb317","exact":false,"compound":false,"near":0.625,"part":null}]},{"id":"adm-study-op-c09-avanzado-op-03-1","hash":"e97153b0d2bb1b4eca1ace93a73e7fcc095c053f286424910e6fa76a4d7786e3","compared":685,"signals":[{"peer":"adm-study-op-c09-avanzado-op-03-2","peer_hash":"d66a46757e4381beea0bc8c9cd265933d2a64f5632d2cbd89bde6c31d0d83790","exact":false,"compound":false,"near":0.6786,"part":null},{"peer":"adm-study-op-c09-avanzado-op-03-3","peer_hash":"1381d15e9e5b602be1776ce1f6cf5b6d7406d9cf804ab8f8bda12d9ea15f2e63","exact":false,"compound":false,"near":0.6491,"part":null},{"peer":"adm-study-op-c09-avanzado-op-03-4","peer_hash":"f81ebb8616b913dd5b464deff096ccb32c91cc9f8e4b69f0c86e34accee0ad8f","exact":false,"compound":false,"near":0.6491,"part":null},{"peer":"adm-study-op-c09-avanzado-op-03-5","peer_hash":"13f5d0183462a4f99b305466c8cef18664216843c24ef65040cd96b112e2138e","exact":false,"compound":false,"near":0.6491,"part":null}]},{"id":"adm-study-op-c09-avanzado-op-03-2","hash":"d66a46757e4381beea0bc8c9cd265933d2a64f5632d2cbd89bde6c31d0d83790","compared":685,"signals":[{"peer":"adm-study-op-c09-avanzado-op-03-1","peer_hash":"e97153b0d2bb1b4eca1ace93a73e7fcc095c053f286424910e6fa76a4d7786e3","exact":false,"compound":false,"near":0.6786,"part":null},{"peer":"adm-study-op-c09-avanzado-op-03-3","peer_hash":"1381d15e9e5b602be1776ce1f6cf5b6d7406d9cf804ab8f8bda12d9ea15f2e63","exact":false,"compound":false,"near":0.6786,"part":null},{"peer":"adm-study-op-c09-avanzado-op-03-4","peer_hash":"f81ebb8616b913dd5b464deff096ccb32c91cc9f8e4b69f0c86e34accee0ad8f","exact":false,"compound":false,"near":0.6491,"part":null},{"peer":"adm-study-op-c09-avanzado-op-03-5","peer_hash":"13f5d0183462a4f99b305466c8cef18664216843c24ef65040cd96b112e2138e","exact":false,"compound":false,"near":0.6491,"part":null}]},{"id":"adm-study-op-c09-avanzado-op-03-3","hash":"1381d15e9e5b602be1776ce1f6cf5b6d7406d9cf804ab8f8bda12d9ea15f2e63","compared":685,"signals":[{"peer":"adm-study-op-c09-avanzado-op-03-1","peer_hash":"e97153b0d2bb1b4eca1ace93a73e7fcc095c053f286424910e6fa76a4d7786e3","exact":false,"compound":false,"near":0.6491,"part":null},{"peer":"adm-study-op-c09-avanzado-op-03-2","peer_hash":"d66a46757e4381beea0bc8c9cd265933d2a64f5632d2cbd89bde6c31d0d83790","exact":false,"compound":false,"near":0.6786,"part":null},{"peer":"adm-study-op-c09-avanzado-op-03-4","peer_hash":"f81ebb8616b913dd5b464deff096ccb32c91cc9f8e4b69f0c86e34accee0ad8f","exact":false,"compound":false,"near":0.6786,"part":null},{"peer":"adm-study-op-c09-avanzado-op-03-5","peer_hash":"13f5d0183462a4f99b305466c8cef18664216843c24ef65040cd96b112e2138e","exact":false,"compound":false,"near":0.6491,"part":null}]},{"id":"adm-study-op-c09-avanzado-op-03-4","hash":"f81ebb8616b913dd5b464deff096ccb32c91cc9f8e4b69f0c86e34accee0ad8f","compared":685,"signals":[{"peer":"adm-study-op-c09-avanzado-op-03-1","peer_hash":"e97153b0d2bb1b4eca1ace93a73e7fcc095c053f286424910e6fa76a4d7786e3","exact":false,"compound":false,"near":0.6491,"part":null},{"peer":"adm-study-op-c09-avanzado-op-03-2","peer_hash":"d66a46757e4381beea0bc8c9cd265933d2a64f5632d2cbd89bde6c31d0d83790","exact":false,"compound":false,"near":0.6491,"part":null},{"peer":"adm-study-op-c09-avanzado-op-03-3","peer_hash":"1381d15e9e5b602be1776ce1f6cf5b6d7406d9cf804ab8f8bda12d9ea15f2e63","exact":false,"compound":false,"near":0.6786,"part":null},{"peer":"adm-study-op-c09-avanzado-op-03-5","peer_hash":"13f5d0183462a4f99b305466c8cef18664216843c24ef65040cd96b112e2138e","exact":false,"compound":false,"near":0.6786,"part":null}]},{"id":"adm-study-op-c09-avanzado-op-03-5","hash":"13f5d0183462a4f99b305466c8cef18664216843c24ef65040cd96b112e2138e","compared":685,"signals":[{"peer":"adm-study-op-c09-avanzado-op-03-1","peer_hash":"e97153b0d2bb1b4eca1ace93a73e7fcc095c053f286424910e6fa76a4d7786e3","exact":false,"compound":false,"near":0.6491,"part":null},{"peer":"adm-study-op-c09-avanzado-op-03-2","peer_hash":"d66a46757e4381beea0bc8c9cd265933d2a64f5632d2cbd89bde6c31d0d83790","exact":false,"compound":false,"near":0.6491,"part":null},{"peer":"adm-study-op-c09-avanzado-op-03-3","peer_hash":"1381d15e9e5b602be1776ce1f6cf5b6d7406d9cf804ab8f8bda12d9ea15f2e63","exact":false,"compound":false,"near":0.6491,"part":null},{"peer":"adm-study-op-c09-avanzado-op-03-4","peer_hash":"f81ebb8616b913dd5b464deff096ccb32c91cc9f8e4b69f0c86e34accee0ad8f","exact":false,"compound":false,"near":0.6786,"part":null}]},{"id":"adm-sim-exam-operaciones-avanzado-05","hash":"c4a1c15dc9053b3c93bc342605800aba25d58565b022c1fc0b989be09cd07f7f","compared":685,"signals":[]},{"id":"adm-sim-exam-operaciones-avanzado-06","hash":"b929d007b4a7a752280af9bf9acb09d4b68b660890a5be482aad37b88be42acf","compared":685,"signals":[]},{"id":"adm-sim-exam-operaciones-basico-06","hash":"62e8461e1d1a427f1ac379dc45e2a9d27e94d5def6a847c750247b1000e067f0","compared":685,"signals":[]},{"id":"adm-sim-exam-operaciones-intermedio-06","hash":"45ec1af0799e00b390d703132dd968012225d4fb67abe05328d15b644335dfda","compared":685,"signals":[]}];
 const ids=new Set(screen.map(x=>x.id));const impact={records:bank.map(q=>({id:q.id,content_hash:digest(q),pending:ids.has(q.id)?['H']:[]}))};
 const projection=projectOperationsV111FormRepairs({bank,impact});
 const r=reviewOperationsV111LocalVariants({projection,screen});
 assert.equal(r.distinct_pairs,30);assert.equal(r.screen_only_exam,4);assert.equal(r.full_G_pending,19);assert.equal(r.new_pass,0);
 assert.ok(r.records.filter(x=>x.role==='estudio').every(x=>x.peers.length===4&&x.full_G_pending));
 for(const mutate of [s=>s[0].hash='0'.repeat(64),s=>s[0].signals.pop(),s=>s[0].signals[0].exact=true,s=>s[0].signals[0].peer='unreviewed-peer']){
  const bad=structuredClone(screen);mutate(bad);assert.throws(()=>reviewOperationsV111LocalVariants({projection,screen:bad}));
 }
 for(const q of r.records)console.log('ADM_OPERATIONS_V111_LOCAL_VARIANT '+JSON.stringify(q));
 console.log('ADM_OPERATIONS_V111_LOCAL_VARIANTS '+JSON.stringify({ids:r.records.length,study:15,distinct_pairs:r.distinct_pairs,screen_only_exam:r.screen_only_exam,full_G_pending:r.full_G_pending,new_pass:0}));
});


test('v1.11: preserve three screened exam candidates; repair only the advanced distractor and verify its new visible demand',async()=>{
 const {projectOperationsV111FormRepairs,repairOperationsV111AdvancedExam}=await import('../qa/certification/operations-uni-procedure-links.mjs');
 const {prepareStudyC09Publication}=await import('../qa/certification/operations-study-c09-admission.mjs');
 const {prepareExclusivePublication}=await import('../qa/certification/exclusive-operations-admission.mjs');
 const {digest}=await import('../qa/certification/incremental-index.mjs');
 const bank=[...prepareStudyC09Publication().bank,...prepareExclusivePublication().bank];
 const ids=new Set([...bank.filter(q=>q.bankRole==='estudio'&&q.objective==='OP-03').map(q=>q.id),...['basico-06','intermedio-06','avanzado-05','avanzado-06'].map(s=>'adm-sim-exam-operaciones-'+s)]);
 assert.equal(ids.size,19);
 const projection=projectOperationsV111FormRepairs({bank,impact:{records:bank.map(q=>({id:q.id,content_hash:digest(q),pending:ids.has(q.id)?['H']:[]}))}});
 const r=repairOperationsV111AdvancedExam({projection}),before=new Map(projection.rows.map(q=>[q.id,q]));
 const changed=r.rows.filter(q=>digest(q)!==digest(before.get(q.id)));
 assert.equal(changed.length,1);assert.equal(changed[0].id,'adm-sim-exam-operaciones-avanzado-05');
 const q=changed[0];assert.equal(q.options[q.correct],String(17*28-14*(26-9)));
 assert.deepEqual(q.options,['112','476','187','238']);assert.equal(q.correct,3);
 assert.ok(q.candidateOnly&&q.semantic_status==='REVIEW');assert.equal(r.new_pass,0);assert.equal(r.publication_authorized,false);
 assert.deepEqual(r.change.invalidated,[...'ABCDEFGH']);
 const cases=[
  ['basico-06',8,'62e8461e1d1a427f1ac379dc45e2a9d27e94d5def6a847c750247b1000e067f0','Descontar inscripción y dividir por precio; básico.'],
  ['intermedio-06',5,'45ec1af0799e00b390d703132dd968012225d4fb67abe05328d15b644335dfda','Retirar por bolsa, calcular total y reagrupar; intermedio.'],
  ['avanzado-06',11,'b929d007b4a7a752280af9bf9acb09d4b68b660890a5be482aad37b88be42acf','Reconstruir saldo de piezas, equipos restantes e inscritos; avanzado.']
 ];
 for(const [suffix,key,hash,reason] of cases){
  const item=r.rows.find(q=>q.id==='adm-sim-exam-operaciones-'+suffix);
  assert.equal(digest(item),hash);assert.equal(item.options[item.correct],String(key));
  assert.equal(item.options.filter(x=>x===String(key)).length,1);
  console.log('ADM_OPERATIONS_V111_EXAM_INDIVIDUAL '+JSON.stringify({id:item.id,hash,key,reason,decision:'RETAIN_CANDIDATE_REVIEW',new_pass:0}));
 }
 const stale=structuredClone(projection);stale.rows.find(x=>x.id===q.id).prompt+=' alterado';
 assert.throws(()=>repairOperationsV111AdvancedExam({projection:stale}));
 console.log('ADM_OPERATIONS_V111_EXAM_REPAIR '+JSON.stringify(r.change));
});


test('v1.11 repairs only two Cell Study distractor sets and preserves the other 166 identities',async()=>{
 const {projectCellUniSingleDecisionRepair}=await import('../qa/certification/cell-uni-coverage-repairs.mjs');
 const {projectCellV111DistractorRepairs}=await import('../qa/certification/cell-v111-distractor-repairs.mjs');
 const {digest}=await import('../qa/certification/incremental-index.mjs');
 const base=projectCellUniSingleDecisionRepair(),r=projectCellV111DistractorRepairs({projection:base});
 const before=new Map(base.rows.map(q=>[q.id,q]));
 const changes=r.rows.filter(q=>digest(q)!==digest(before.get(q.id)));
 assert.deepEqual(changes.map(q=>q.id).sort(),['adm-estudio-celula-intermedio-034','adm-estudio-celula-intermedio-048']);
 assert.equal(r.rows.length,168);assert.equal(r.new_pass,0);assert.equal(r.publication_authorized,false);
 const expected={
  'adm-estudio-celula-intermedio-034':'El citosol produce ATP sin la cadena respiratoria; falta cuantificar los aportes en células intactas.',
  'adm-estudio-celula-intermedio-048':'Medir ambos aportes antes y después del tratamiento, manteniendo comparables las condiciones.'
 };
 for(const q of changes){
  const old=before.get(q.id),record=r.distractor_changes.find(x=>x.id===q.id);
  assert.equal(q.correct,old.correct);assert.equal(q.options[q.correct],expected[q.id]);
  assert.equal(q.options.filter(o=>o===expected[q.id]).length,1);assert.equal(new Set(q.options).size,4);
  assert.equal(q.prompt.slice(0,q.prompt.lastIndexOf('¿')),old.prompt.slice(0,old.prompt.lastIndexOf('¿')));
  assert.equal(q.familyId,old.familyId);assert.equal(q.objective,old.objective);
  assert.equal(q.candidateOnly,true);assert.equal(q.semantic_status,'REVIEW');
  assert.equal(q.bankVersion,old.bankVersion+1);
  for(let i=0;i<4;i++)assert.ok(q.optionExplanations[i]&&q.optionExplanations[i].includes(q.explanation));
  assert.equal(record.predecessor_hash,digest(old));assert.equal(record.content_hash,digest(q));
  assert.deepEqual(record.invalidated,[...'ABCDEFGH']);
  console.log('ADM_CELL_V111_DISTRACTOR_REPAIR '+JSON.stringify(record));
 }
 const stale=structuredClone(base);stale.rows[0].prompt+=' alterado';
 assert.throws(()=>projectCellV111DistractorRepairs({projection:stale}),/stale distractor repair scope/);
});

test('v1.11 independently reconstructs both Cell Study decisions from their visible stimuli',async()=>{
 const {projectCellV111DistractorRepairs}=await import('../qa/certification/cell-v111-distractor-repairs.mjs');
 const {reviewVisibleCellV111}=await import('../qa/certification/cell-v111-distractor-oracle.mjs');
 const {digest}=await import('../qa/certification/incremental-index.mjs');
 const p=projectCellV111DistractorRepairs();
 const expected=new Map([
  ['adm-estudio-celula-intermedio-034','f7e4ce1594423c052e80069440f4ab045b714b7ebaca6870dcf511a86e4b5d29'],
  ['adm-estudio-celula-intermedio-048','c9452e8d9703254845d4c6e88fdab9bd8a406f1089a50fa45334e25fd90dc4f6']
 ]);
 for(const [id,hash] of expected){
  const q=p.rows.find(r=>r.id===id);assert.ok(q);assert.equal(digest(q),hash);
  const visible={prompt:q.prompt,options:q.options};
  const r=reviewVisibleCellV111(visible);
  assert.equal(r.answer_index,q.correct);assert.equal(r.decisions.filter(d=>d.supported).length,1);
  assert.equal(r.decisions.filter(d=>!d.supported).length,3);
  const rotated=[...q.options.slice(1),q.options[0]];
  assert.equal(rotated[reviewVisibleCellV111({prompt:q.prompt,options:rotated}).answer_index],q.options[r.answer_index]);
  assert.notEqual(r.answer_index,(q.correct+1)%4);
  assert.throws(()=>reviewVisibleCellV111({...visible,prompt:q.prompt+' dato nuevo'}),/unreviewed stimulus/);
  assert.throws(()=>reviewVisibleCellV111({...visible,options:q.options.map((o,i)=>i===0?'opción no revisada':o)}),/unreviewed alternative/);
  assert.throws(()=>reviewVisibleCellV111({...visible,options:[q.options[0],q.options[0],q.options[2],q.options[3]]}),/invalid visible alternatives/);
  const missingDistractor=[...q.options];
  delete missingDistractor[(q.correct+1)%4];
  assert.throws(()=>reviewVisibleCellV111({...visible,options:missingDistractor}),/invalid visible alternatives/);
  const wrappedAnswer=[...q.options];
  wrappedAnswer[q.correct]=Object(q.options[q.correct]);
  assert.throws(()=>reviewVisibleCellV111({...visible,options:wrappedAnswer}),/invalid visible alternatives/);
  assert.equal(q.semantic_status,'REVIEW');assert.equal(q.candidateOnly,true);
  console.log('ADM_CELL_V111_INDEPENDENT_VISIBLE_ORACLE '+JSON.stringify({id,content_hash:hash,...r,semantic_status:'REVIEW',new_pass:0}));
 }
 assert.equal(p.publication_authorized,false);assert.equal(p.new_pass,0);
});


test('Cell current repaired dossiers reuse native gate and retain only independently evidenced B C D E',async()=>{
 const {reviewCellV111RepairedDossiers}=await import('../qa/certification/cell-v111-distractor-oracle.mjs');
 const {projectCellV111DistractorRepairs}=await import('../qa/certification/cell-v111-distractor-repairs.mjs');
 const p=projectCellV111DistractorRepairs(),r=reviewCellV111RepairedDossiers({projection:p});
 assert.equal(r.records.length,2);assert.equal(r.new_pass,0);assert.equal(r.publication_authorized,false);
 for(const d of r.records){
  assert.deepEqual(Object.keys(d.criteria).sort(),['B','C','D','E']);
  assert.equal(d.criteria.B.oracle_status,'VERIFIED');assert.equal(d.criteria.B.distractors.length,3);
  assert.deepEqual(d.pending,['A','F','G','H']);assert.equal(d.decision,'COMPLETE_CRITERIA');
  assert.equal(d.semantic_status,'REVIEW');assert.equal(d.new_pass,0);
 }
 for(const field of ['prompt','optionExplanations']){
  const mutated=structuredClone(p),q=mutated.rows.find(q=>q.id===r.records[0].id);
  if(field==='prompt')q.prompt+=' alterado';else q.optionExplanations[0]='retroalimentación no revisada';
  assert.throws(()=>reviewCellV111RepairedDossiers({projection:mutated}),/stale repaired Cell dossier/);
 }
 console.log('ADM_CELL_REPAIRED_DOSSIERS '+JSON.stringify(r.records.map(({id,content_hash,pending,decision})=>({id,content_hash,pending,decision,new_pass:0}))));
});


// Consume the existing bilateral workflow's actual native export. Outside that
// workflow the receipt is absent; do not substitute a synthetic inventory.
test('current Cell repaired identities: bilateral screen against the native exported inventory',{skip:!process.env.ADM_CELL_R4_SCALE_ROOT},async()=>{
 const {readFileSync}=await import('node:fs');
 const {execFileSync}=await import('node:child_process');
 const {compareFields}=await import('../scripts/adm-operations-c09-current.mjs');
 const {fingerprintVisible}=await import('../scripts/adm-r140-bilateral-g.mjs');
 const {digest}=await import('../qa/certification/incremental-index.mjs');
 const {projectCellV111DistractorRepairs}=await import('../qa/certification/cell-v111-distractor-repairs.mjs');
 const {reviewCellV111RepairedDossiers}=await import('../qa/certification/cell-v111-distractor-oracle.mjs');
 const exp=JSON.parse(readFileSync('uni-successor-fingerprints.json','utf8'));
 assert.equal(exp.authority,'UNI_SUCCESSOR_CANDIDATE_FINGERPRINTS_NO_PASS');
 assert.equal(exp.checkout,'9edbb4d3add1921b70774e7c05deae72de5a45e2');
 assert.equal(exp.r3.checkout,exp.checkout);
 assert.equal(exp.new_pass,0);
 const games=exp.r3.cell,historical=exp.r3.reserved,delta=exp.delta.filter(d=>d.scope==='cell');
 assert.equal(games.length,450);assert.equal(historical.length,64);
 assert.equal(games.filter(p=>p.individual?.length).length,450);
 const projection=projectCellV111DistractorRepairs(),dossiers=reviewCellV111RepairedDossiers({projection});
 assert.equal(projection.rows.filter(q=>q.bankRole==='estudio').length,150);
 assert.equal(projection.rows.filter(q=>q.bankRole==='simulacro').length,18);
 const bank=projection.rows.map(q=>({id:q.id,kind:q.bankRole==='estudio'?'STUDY_CANDIDATE':'SIMULACRO_COHORT',hash:digest(q),fields:[fingerprintVisible(q.prompt)]}));
 const reports=dossiers.records.map(d=>{
  const focal=bank.find(q=>q.id===d.id);assert.equal(focal.hash,d.content_hash);
  const peers=[...games,...historical,...delta,...bank.filter(p=>p.id!==focal.id)];
  assert.equal(new Set(peers.map(p=>p.id)).size,peers.length);
  assert.equal(peers.length,450+64+delta.length+167);
  assert.ok(compareFields(focal,{...focal,id:'NEGATIVE_DUPLICATE'})?.exact);
  const signals=peers.flatMap(p=>{const whole=compareFields(focal,p),part=p.individual?.length?compareFields(focal,{...p,fields:p.individual}):null;return whole||part?[{peer:p.id,peer_hash:p.hash,kind:p.kind,whole,part}]:[];});
  return {id:focal.id,content_hash:focal.hash,play_checkout:exp.checkout,sim_checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),compared:peers.length,individual_play_peers:450,signals,decision:'REVIEW_MATERIAL',new_pass:0};
 });
 for(const r of reports)console.log('ADM_CELL_CURRENT_REPAIRED_G_SCREEN '+JSON.stringify(r));
 assert.equal(reports.length,2);
});

test('Cell repaired Study: exact R4 foundations support both decisions and the PHUMA analogue covers selection of measurements',{skip:!process.env.ADM_CELL_R4_SCALE_ROOT},async()=>{
 const {readFileSync}=await import('node:fs');
 const {resolve}=await import('node:path');
 const {reviewCellV111StudyAlignment}=await import('../qa/certification/cell-v111-distractor-oracle.mjs');
 const root=process.env.ADM_CELL_R4_SCALE_ROOT;
 const readPlay=path=>readFileSync(resolve(root,path));
 const report=reviewCellV111StudyAlignment({readPlay});
 assert.deepEqual(report.records.map(r=>r.pc.status),['CANDIDATE_SUPPORT_REVIEW','CANDIDATE_SUPPORT_REVIEW']);
 assert.deepEqual(report.records.map(r=>r.pf.status),['FORM_ANALOGUE_REVIEW','FORM_ANALOGUE_REVIEW']);
 assert.deepEqual(report.records[1].pf.physical_pages,[29,74,75]);
 assert.equal(report.c09,'REVIEW');
 assert.equal(report.new_pass,0);
 assert.throws(()=>reviewCellV111StudyAlignment({readPlay:path=>path.endsWith('LearningBridge.tsx')
  ? Buffer.concat([readPlay(path),Buffer.from(' ')]) : readPlay(path)}),/stale Cell alignment dependency/);
 console.log('ADM_CELL_CURRENT_STUDY_PC_PF '+JSON.stringify(report.records));
});

test('Cell Study publication preflight recovers compatible decisions and holds repaired payloads',{skip:!process.env.ADM_CELL_R4_PAGES_ROOT},async()=>{
 const {prepareCellStudyPublicationBatch}=await import('../qa/certification/cell-study-publication-preflight.mjs');
 const preflight=prepareCellStudyPublicationBatch({scaleRoot:process.env.ADM_CELL_R4_PAGES_ROOT});
 assert.equal(preflight.ready.length,4);
 assert.deepEqual(preflight.held.map(record=>record.id),['adm-estudio-celula-intermedio-034','adm-estudio-celula-intermedio-048']);
 assert.ok(preflight.held.every(record=>record.reviewed_content_hash!==record.current_content_hash));
 for(const record of preflight.held){
  assert.equal(record.browser.artifact,16461213579);
  assert.equal(record.browser.fixture_only,true);
  assert.deepEqual(record.browser.all_option_paths,[3,0,1,2]);
 }
 assert.equal(preflight.repaso_checkout,'858c4b5478a2ad4413479cdb3008987f0f93e85a');
 assert.equal(preflight.new_pass,0);
 assert.throws(()=>prepareCellStudyPublicationBatch({}),/Play checkout required/);
});

 
// Local G only. The 18 unchanged decisions keep their individual rationale.
// Compare them with the seven changed tasks, never with a family label alone.
const localPins=new Map(Object.entries({
 "basico-021": "14378b4a60a28a60e53a4b60d796e67c87c6255addb73e2f678404a6758142e7",
 "basico-023": "3f23b2b4f298a653cfb177ef2c5e8573545a3cc95accbf4e27d61832cf10f576",
 "basico-022": "21ae53d0c65ee70dacba0224255ba2df4e472f723c64e853f24691ad64aac9ec",
 "basico-024": "b7b4824c86ff38ba86114b5ab7fc949b8a4e8757640b29743c298936661e1c14",
 "basico-025": "fe79b4dbd457789ae1887efcabc2bbb947fd3e5b6c0e5bf5b901c5439fb277e6",
 "intermedio-003": "4cd08c06b15c0c03ecc631468f5fd2790ddf8fadf101b1f88f4ab1bbc9505ddd",
 "intermedio-001": "73ba71d957759d981f2140225d00e3c2807f6273d646f8e2f7a410e06d4bf7c8",
 "intermedio-002": "5fc14644aa1082f7e45a59ef2da5f00a48e0748d95b882ac564e78dbf763a765",
 "intermedio-004": "2fc8c4f78fea270fcc10a446a57d2fb2dd3cee46ed23568e600928d16a9e4933",
 "intermedio-005": "9db43967b8f47b9fe7a5b2ee116f9112b9a4c18e836700a55fa927c83c4446a6",
 "intermedio-031": "d28f0d99ee07c5f669ed6910d56230280a0cf85efbfff92e3a20d6f69bba353e",
 "intermedio-034": "f7e4ce1594423c052e80069440f4ab045b714b7ebaca6870dcf511a86e4b5d29",
 "intermedio-032": "a2008381f6ff6faeafa9ce1696f51ba0511a0716ccd86404f2f61cb360fa6e2a",
 "intermedio-033": "9ef6e637b734b5cd0d0a82a09d6691c51a7b1dc078401e153837ac74f00176b4",
 "intermedio-035": "490841b0eb215e0e1ae355542ef0cfd2d2c28780b208d611eddc4f51897a3586",
 "intermedio-046": "9be45d0ba887fc4b33b4e11f112e9c18a64787d553696b8c005e3c88256754c6",
 "intermedio-048": "c9452e8d9703254845d4c6e88fdab9bd8a406f1089a50fa45334e25fd90dc4f6",
 "intermedio-047": "c3cb27f9add69f6cac07c099708980681aa4060781296c870ac17d221477545b",
 "intermedio-049": "66d0d4c2f9bd8becf1281db59f62d1c6ac729f433d69b21f6c3f2ee41f7bbb94",
 "intermedio-050": "63512cbddb64641603f37deb41b89b1f6b2e89b281ee0c56f2bdb7c62d91e578",
 "avanzado-027": "d4703c2aab12ca567ac257058727844d9998724f8d08fe053a266fbc70a29522",
 "avanzado-026": "805538dac5dea1f42d7ad5121fe32c2e0cdd51cbbea86b70678773cc659b06a9",
 "avanzado-028": "3161bb7e68ecae439c06e484de222a48209a3ccf8c40c230b18ae8387b2404c5",
 "avanzado-029": "8a24a0ff93d9a1d09ee175d737175db5b8129c8eeaffbc64661946569f8f3b40",
 "avanzado-030": "873c7e20f6acd96d10c0b79e9c393f840c738593778543d5d86de5512f2b847f"
}));
const changedTasks={
 'basico-023':'Deducir modificación química en Golgi a partir de azúcar incorporado a una cadena ya fabricada.',
 'intermedio-001':'Distinguir crecimiento de proliferación mediante tamaño y recuento de dos cultivos.',
 'intermedio-002':'Aislar el efecto de la actividad sobre la función muscular con organización y número constantes.',
 'intermedio-004':'Delimitar la teoría celular ante la presencia de matriz extracelular.',
 'intermedio-034':'Interpretar la inhibición selectiva en dos fracciones sin extrapolar sus aportes a la célula intacta.',
 'intermedio-048':'Escoger mediciones comparables antes y después para separar dos explicaciones del descenso de ATP.',
 'avanzado-026':'Calcular un aporte residual usando la igualdad medida de otra contribución en dos cultivos.'
};
function inspectChangedPair(focal,peer,reason){
 const suffix=id=>id.startsWith('adm-estudio-celula-')?id.slice('adm-estudio-celula-'.length):'';
 const a=suffix(focal.id),b=suffix(peer.id);
 if(!localPins.has(a)||localPins.get(a)!==focal.hash||!localPins.has(b)||localPins.get(b)!==peer.current_hash)return null;
 if(changedTasks[a]||!changedTasks[b]||!reason.trim())return null;
 const group=k=>[k.split('-')[0],Math.floor((Number(k.split('-')[1])-1)/5)].join('/');
 if(group(a)!==group(b))return null;
 return {peer_id:peer.id,decision:'DISTINCT_LOCAL_DECISION',focal_task:reason,peer_task:changedTasks[b],new_pass:0};
}
test('Cell local G binds 22 contrasts to both versions and rejects drift',()=>{
 const rows=[...localPins].map(([k,hash])=>({id:'adm-estudio-celula-'+k,hash,current_hash:hash}));
 const pairs=rows.flatMap(f=>rows.filter(p=>inspectChangedPair(f,p,'control')).map(p=>[f,p]));
 assert.equal(pairs.length,22);
 assert.equal(new Set(pairs.map(([f])=>f.id)).size,18);
 for(const [f,p] of pairs){
  assert.equal(inspectChangedPair({...f,hash:p.hash},p,'control'),null);
  assert.equal(inspectChangedPair(f,{...p,current_hash:f.hash},'control'),null);
 }
});

// R245/R243 individual evidence is recovered by exact ID/hash. Re-evaluate
// every external pair for the current cohort, not just the last two repairs.
// An unchanged local item can still have a changed peer. Never promote G
// solely from a lexical screen or from a family label.
test('Cell current cohort: prioritize all 143 G decisions using native bilateral screen',{skip:!process.env.ADM_CELL_R4_SCALE_ROOT},async()=>{
 const {readFileSync}=await import('node:fs');
 const {execFileSync}=await import('node:child_process');
 const {compareFields}=await import('../scripts/adm-operations-c09-current.mjs');
 const {fingerprintVisible}=await import('../scripts/adm-r140-bilateral-g.mjs');
 const {digest}=await import('../qa/certification/incremental-index.mjs');
 const {recoverCurrentCellStudyCohort}=await import('../qa/certification/cell-study-cohort-recovery.mjs');
 const {projectCellReservedCompositionEvidence}=await import('../qa/certification/cell-reserved-composition-evidence.mjs');
 const {reviewCurrentCellStudyLocalG}=await import('../qa/certification/cell-study-local-g-review.mjs');
 const {readCellR4ScaleSupport}=await import('../qa/certification/cell-uni-procedure-links.mjs');
 const exp=JSON.parse(readFileSync('uni-successor-fingerprints.json','utf8'));
 assert.equal(exp.authority,'UNI_SUCCESSOR_CANDIDATE_FINGERPRINTS_NO_PASS');
 assert.equal(exp.checkout,'9edbb4d3add1921b70774e7c05deae72de5a45e2');
 assert.equal(exp.r3.checkout,exp.checkout);assert.equal(exp.new_pass,0);
 const support=readCellR4ScaleSupport(process.env.ADM_CELL_R4_SCALE_ROOT);
 const games=exp.r3.cell,historical=exp.r3.reserved,delta=exp.delta.filter(q=>q.scope==='cell');
 assert.equal(games.length,450);assert.equal(historical.length,64);
 assert.equal(games.filter(q=>q.individual?.length>=2).length,450);
 const cohort=projectCellReservedCompositionEvidence();
 const recovery=recoverCurrentCellStudyCohort({projection:cohort});
 const local=reviewCurrentCellStudyLocalG(),localBy=new Map(local.records.map(q=>[q.id,q]));
 assert.equal(local.records.length,150);assert.equal(localBy.size,150);assert.equal(local.families.length,30);
 const bank=cohort.rows.map(q=>({id:q.id,kind:q.bankRole,hash:digest(q),fields:[fingerprintVisible(q.prompt)]}));
 assert.equal(bank.length,168);
 const hashes=new Map(bank.map(q=>[q.id,q.hash]));
 const reference=[...games,...historical,...delta,...bank];
 assert.equal(new Set(reference.map(q=>q.id)).size,reference.length);
 // Reuse the loaded cohort and the original export. A lexical zero cannot
 // clear the same underlying observation presented as a Play subdecision.
 const {projectCellTransferSuccessors}=await import('../qa/certification/cell-study-cohort-recovery.mjs');
 // 51cd7618 Play main: exact provider contents only, not UI or release status.
 assert.equal(digest(games.map(q=>[q.id,q.hash]).sort()),'14a11b3296546ae6a1872abaaa43401eff97607eafd1422bb675b15641047bfc','Play game cohort drift');
 const successors=projectCellTransferSuccessors({projection:cohort});
 const replacement=new Map(successors.changes.map(c=>{
  const q=successors.rows.find(row=>row.id===c.id);
  return [q.id,{id:q.id,kind:q.bankRole,hash:digest(q),fields:[fingerprintVisible(q.prompt)]}];
 }));
 const updated=reference.map(q=>replacement.get(q.id)??q);
 for(const c of successors.changes){
  const oldPart=fingerprintVisible(c.peer_stimulus).task_sha256;
  const affected=games.filter(g=>g.individual.some(f=>f.task_sha256===oldPart));
  assert.ok(affected.length>0,'missing reviewed Play subdecision '+c.id);
  const focal=replacement.get(c.id),peers=updated.filter(q=>q.id!==c.id);
  const signals=peers.filter(q=>compareFields(focal,q)||(q.individual?.length&&compareFields(focal,{...q,fields:q.individual})));
  assert.ok(!signals.some(q=>[...q.fields,...(q.individual??[])].some(f=>f.task_sha256===focal.fields[0].task_sha256)));
  console.log('ADM_CELL_TRANSFER_REPAIR '+JSON.stringify({id:c.id,hash:c.content_hash,predecessor:c.predecessor_hash,
   reviewed_part:oldPart,affected:affected.map(g=>g.id),compared:peers.length,signals:signals.map(q=>q.id),
   operation:c.operation,status:'REVIEW',new_pass:0}));
 }
 const eligible=recovery.records.filter(q=>q.next==='REVIEW_BILATERAL_G');
 assert.equal(eligible.length,143);
 const control=bank[0];assert.ok(compareFields(control,{...control,id:'NEGATIVE_DUPLICATE'})?.exact);
 assert.ok(compareFields({...games[0],fields:games[0].individual},{id:'NEGATIVE_PART',kind:'CONTROL',fields:[games[0].individual[0]]})?.exact);
 const records=eligible.map(d=>{
  const focal=bank.find(q=>q.id===d.id),prior=localBy.get(d.id);
  assert.ok(focal&&prior);assert.equal(focal.hash,d.content_hash);assert.equal(prior.content_hash,d.content_hash);
  assert.ok(prior.reason.trim());assert.equal(prior.G.status,'PARTIAL');
  const changedLocalPeers=prior.peers.filter(p=>hashes.get(p.id)!==p.content_hash).map(p=>({id:p.id,old_hash:p.content_hash,current_hash:hashes.get(p.id)}));
  const peers=reference.filter(q=>q.id!==d.id);
  assert.equal(peers.length,reference.length-1);
  const signals=peers.flatMap(q=>{
   const whole=compareFields(focal,q),part=q.individual?.length?compareFields(focal,{...q,fields:q.individual}):null;
   return whole||part?[{id:q.id,hash:q.hash,kind:q.kind,whole,part}]:[];
  });
  const localContrasts=changedLocalPeers.map(peer=>inspectChangedPair(focal,peer,prior.reason));
  const next=signals.length?'REVIEW_SIGNAL':localContrasts.some(x=>!x)?'REVIEW_CHANGED_LOCAL_PEERS':prior.local_decision==='REVIEW_RESERVED_FOCUS'?'REVIEW_RESERVED_FOCUS':'MATERIAL_EXTERNAL_REVIEW';
  return {id:d.id,content_hash:d.content_hash,level:d.level,family:d.family,objective:d.objective,local_decision:prior.local_decision,local_reason:prior.reason,changedLocalPeers,localContrasts,compared:peers.length,signals,next,new_pass:0};
 });
 const counts=Object.fromEntries(['REVIEW_SIGNAL','REVIEW_CHANGED_LOCAL_PEERS','REVIEW_RESERVED_FOCUS','MATERIAL_EXTERNAL_REVIEW'].map(k=>[k,records.filter(r=>r.next===k).length]));
 assert.equal(Object.values(counts).reduce((a,b)=>a+b,0),143);
 for(const r of records)console.log('ADM_CELL_COHORT_G_ID '+JSON.stringify(r));
 console.log('ADM_CELL_COHORT_G_SUMMARY '+JSON.stringify({checkout:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),reference_checkout:exp.checkout,r4_support:support.authority,r4_support_checkout:support.checkout,ids:records.length,comparisons:records.reduce((n,r)=>n+r.compared,0),individual_play_peers:450,counts,new_pass:0,c09:'REVIEW'}));
});

test('STEM-07: even complete totals cannot hide a broken guided link or transfer',async()=>{
 const {matchCellProvider}=await import('../qa/certification/cell-current-parity.mjs');
 const mapping=[1,2,3,4].map(i=>({objective:'CE-0'+i,guided:['fixture-'+i],transfer:1}));
 const coverage=['clasificar','quiz','construir'].flatMap(mode=>[['principiante',30],['intermedio',50],['avanzado',70]].map(pair=>[mode,...pair]));
 const provider={version:3,families:105,plan_sha256:'654b6ffca81205c23d50b422207c29728f0451590286143ddf0c4d37ae322dfa',
  objectives:4,feedback:450,mapping,coverage,checks:{quiz_options:600,construction_choices:1200,classification_statements:450,classification_feedback:150}};
 const records=Array.from({length:150},(_,i)=>({id:'fixture-'+i,level:['basico','intermedio','avanzado'][i%3],
  objective:mapping[i%4].objective,repasoBridge:mapping[i%4].guided}));
 const result=matchCellProvider(provider,records);
 assert.equal(result.matched,150);assert.equal(result.c09_authorized,false);
 for(const change of [r=>r[0].repasoBridge=['unknown'],r=>r[0].id=r[1].id,r=>r[0].objective='other']){
  const copy=structuredClone(records);change(copy);
  assert.throws(()=>matchCellProvider(provider,copy));
 }
 for(const change of [v=>v.checks.classification_feedback--,v=>v.version=2,v=>v.families--,
   v=>v.mapping[0].guided.push(v.mapping[0].guided[0]),v=>v.mapping[0].key=true,v=>v.pass=true]){
  const mutated=structuredClone(provider);change(mutated);
  assert.throws(()=>matchCellProvider(mutated,records));
 }
 const incomplete=structuredClone(provider);incomplete.mapping[0].transfer=0;
 assert.throws(()=>matchCellProvider(incomplete,records),/incomplete objective/);
});
