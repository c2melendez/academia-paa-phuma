// Incremental candidate-only observation. Reuse native R5/R3 exporters and
// compareFields. Historical admissions, contracts and receipts are immutable.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const sha=x=>createHash('sha256').update(x).digest('hex');
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const checkout=()=>execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const expectedPlay='1b81bff41ef83441ffb72284d51787ebb0754a1a';
const objectives=['OP-01','OP-02','OP-03','OP-04','CE-01','CE-02','CE-03','CE-04'];
const [mode,...args]=process.argv.slice(2);
if(mode==='--export'){
 const [r5path,r3path,out]=args;
 const {fingerprintVisible}=await import('../../scripts/adm-r140-bilateral-g.mjs');
 const ts=(await import('typescript')).default;
 const r5=read(r5path),r3=read(r3path),head=checkout();
 assert.equal(head,expectedPlay);assert.equal(r5.checkout,head);assert.equal(r3.checkout,head);
 assert.equal(r5.authority,'OPERATIONS_R5_FINGERPRINTS_ONLY');assert.equal(r3.authority,'FINGERPRINTS_ONLY_NO_PASS');
 assert.equal(r3.revision,'CELL_R3_NATIVE_CANDIDATE');
 assert.equal(r5.rows.filter(x=>x.kind==='PLAY').length,450);assert.equal(r5.rows.filter(x=>x.kind!=='PLAY').length,46);
 assert.equal(r3.cell.length,450);assert.equal(r3.reserved.length,64);
 const paths=['src/components/review/LearningBridge.tsx','src/components/review/CellReviewR4.tsx','src/components/review/OperationsReviewR6.tsx'];
 const dependencies=Object.fromEntries(paths.map(p=>[p,sha(readFileSync(p))]));
 const source=p=>ts.createSourceFile(p,readFileSync(p,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 const declaration=(f,name)=>{
  const ds=f.statements.filter(ts.isVariableStatement).flatMap(s=>[...s.declarationList.declarations]).filter(d=>d.name.getText(f)===name);
  assert.equal(ds.length,1,'missing unique native declaration '+name);return ds[0].initializer;
 };
 const props=n=>{assert.ok(ts.isObjectLiteralExpression(n));return new Map(n.properties.map(p=>{assert.ok(ts.isPropertyAssignment(p));return [ts.isStringLiteral(p.name)?p.name.text:p.name.getText(),p.initializer];}));};
 const str=n=>{assert.ok(n&&ts.isStringLiteral(n),'nonliteral stimulus');return n.text;};
 const project=(id,scope,kind,objective,parts)=>{
  const values=[...new Set(parts.map(x=>x.trim()).filter(x=>x.length>0))];assert.ok(values.length);
  return {id,scope,kind,objective,hash:sha(JSON.stringify(values)),fields:values.map(fingerprintVisible)};
 };
 const bridge=source(paths[0]),bs=props(declaration(bridge,'LEARNING_BRIDGES'));
 assert.deepEqual([...bs.keys()].sort(),[...objectives].sort());
 const delta=[];
 for(const [id,n] of bs){
  const b=props(n);
  for(const key of ['foundation','rule','example'])delta.push(project(id+'-UNI-'+key,id.startsWith('OP')?'operations':'cell','BRIDGE_'+key.toUpperCase(),id,[str(b.get(key))]));
 }
 const cell=source(paths[1]),arr=declaration(cell,'CELL_R4_TRANSFER');
 assert.ok(ts.isArrayLiteralExpression(arr));assert.equal(arr.elements.length,2);
 assert.ok(ts.isSpreadElement(arr.elements[0]));assert.equal(arr.elements[0].expression.getText(cell),'CELL_R2_TRANSFER');
 assert.ok(ts.isSpreadElement(arr.elements[1])&&ts.isArrayLiteralExpression(arr.elements[1].expression));
 const transfers=arr.elements[1].expression.elements.map(n=>{const p=props(n),ids=p.get('objectiveIds');assert.ok(ts.isArrayLiteralExpression(ids)&&ids.elements.length===1);return project(str(p.get('id')),'cell','TRANSFER',str(ids.elements[0]),[str(p.get('prompt'))]);});
 assert.deepEqual(transfers.map(x=>x.id),['CE-T5-R4','CE-T6-R4']);delta.push(...transfers);
 // Observe source-bound visible static fragments of the two new models. Dynamic
 // values and semantic equivalence still require the existing M4 and review.
 for(const [name,id] of [['EvidenceModel','CE-01'],['EnergyModel','CE-03']]){
  const fn=bridge.statements.filter(ts.isFunctionDeclaration).find(x=>x.name?.text===name);assert.ok(fn?.body);
  const fragments=[];
  // Only rendered prose, conditional text and accessible names are stimuli.
  // CSS classes, ids, role/type and non-rendered implementation literals are not.
  const collect=(node)=>{
   const visible=[];
   function walk(n){
    if(ts.isJsxAttribute(n)){
     const attr=n.name.getText();
     if(!['aria-label','title','alt'].includes(attr))return;
    }
    if(ts.isJsxText(n)){
     const t=n.text.trim();if(t.length>=12)visible.push(t);
    }else if(ts.isStringLiteral(n)){
     let p=n.parent;
     while(p&&!ts.isJsxExpression(p)&&!ts.isJsxAttribute(p)&&!ts.isStatement(p))p=p.parent;
     if(p&&(ts.isJsxExpression(p)||ts.isJsxAttribute(p))){
      const t=n.text.trim();if(t.length>=12)visible.push(t);
     }
    }
    ts.forEachChild(n,walk);
   }
   walk(node);return visible;
  };
  const probe=ts.createSourceFile('probe.tsx','const x=<section className="space-y-2 rounded border p-3" aria-label="Nombre accesible real"><p>Texto visible real</p>{true?"Condición visible real":"Alternativa visible real"}</section>;',ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(collect(probe),['Nombre accesible real','Texto visible real','Condición visible real','Alternativa visible real'],'visible fragment extraction regression');
  function walk(n){fragments.push(...collect(n));}
  walk(fn.body);assert.ok(fragments.length>=4);
  delta.push(project(id+'-UNI-'+name,'cell','MODEL_STATIC_FRAGMENTS',id,[fragments.join(' '),...fragments]));
 }
 assert.equal(delta.length,28);assert.equal(new Set(delta.map(x=>x.id)).size,28);
 writeFileSync(out,JSON.stringify({authority:'UNI_SUCCESSOR_CANDIDATE_FINGERPRINTS_NO_PASS',checkout:head,dependencies,delta,r5,r3,new_pass:0},null,2)+'\n');
}else if(mode==='--compare'){
 const [input,out]=args,exp=read(input);
 const {compareFields}=await import('./adm-operations-c09-current.mjs');
 const {fingerprintVisible}=await import('./adm-r140-bilateral-g.mjs');
 const {digest}=await import('../qa/certification/incremental-index.mjs');
 const {prepareStudyC09Publication}=await import('../qa/certification/operations-study-c09-admission.mjs');
 const {prepareExclusivePublication}=await import('../qa/certification/exclusive-operations-admission.mjs');
 const {projectCellCompositionRepair}=await import('../qa/certification/cell-study-composition-repair.mjs');
 assert.equal(exp.authority,'UNI_SUCCESSOR_CANDIDATE_FINGERPRINTS_NO_PASS');assert.equal(exp.checkout,expectedPlay);
 assert.equal(exp.r5.checkout,expectedPlay);assert.equal(exp.r3.checkout,expectedPlay);
 assert.equal(exp.new_pass,0);assert.equal(Object.keys(exp.dependencies).length,3);
 assert.ok(Object.values(exp.dependencies).every(x=>/^[a-f0-9]{64}$/.test(x)));
 assert.equal(exp.delta.length,28);assert.equal(new Set(exp.delta.map(x=>x.id)).size,28);
 const projected=(q,kind)=>({id:q.id,kind,hash:digest(q),objective:q.objective,level:q.level,fields:[fingerprintVisible(q.prompt)]});
 const opStudy=prepareStudyC09Publication().bank.map(q=>projected(q,'STUDY')),opExam=prepareExclusivePublication().bank.map(q=>projected(q,'SIMULACRO'));
 const {projectCellUniLocalRepair}=await import('../qa/certification/cell-uni-local-repair.mjs');
 const original=projectCellCompositionRepair().rows,repair=projectCellUniLocalRepair();
 const cells=repair.rows,ceStudy=cells.filter(q=>q.bankRole==='estudio').map(q=>projected(q,'STUDY_CANDIDATE')),ceExam=cells.filter(q=>q.bankRole==='simulacro').map(q=>projected(q,'SIMULACRO_COHORT'));
 assert.deepEqual([opStudy.length,opExam.length,ceStudy.length,ceExam.length],[150,24,150,18]);
 const games={operations:exp.r5.rows.filter(q=>q.kind==='PLAY'),cell:exp.r3.cell};
 const historical={operations:exp.r5.rows.filter(q=>q.kind!=='PLAY'),cell:exp.r3.reserved};
 assert.deepEqual([games.operations.length,games.cell.length,historical.operations.length,historical.cell.length],[450,450,46,64]);
 const banks={operations:[...opStudy,...opExam],cell:[...ceStudy,...ceExam]};
 const result=exp.delta.map(d=>{
  assert.ok(objectives.includes(d.objective)&&d.fields.length&&/^[a-f0-9]{64}$/.test(d.hash));
  const peers=[...games[d.scope],...banks[d.scope],...historical[d.scope],...exp.delta.filter(x=>x.scope===d.scope&&x.id!==d.id)];
  assert.ok(peers.every(p=>p.id!==d.id),'duplicate ID across native scopes '+d.id);
  const signals=peers.flatMap(p=>{
   const hit=compareFields(d,p);
   const part=p.individual?.length?compareFields(d,{...p,fields:p.individual}):null;
   return hit||part?[{peer:p.id,peer_hash:p.hash,whole:hit,part}]:[];
  });
  return {id:d.id,hash:d.hash,scope:d.scope,objective:d.objective,kind:d.kind,compared:peers.length,signals,decision:signals.length?'REVIEW_SIGNAL':'SCREEN_CLEAR_NOT_PASS',new_pass:0};
 });
 // Actual native fingerprint duplicated into negative control must be detected.
 const q=exp.delta.find(x=>x.kind==='TRANSFER');assert.ok(q);
 assert.ok(compareFields(q,{...q,id:'NEGATIVE_CONTROL'})?.exact);
 // The exact six retained reserved records and the corrected Study item get
 // their own exhaustive comparisons, including individual Play decisions.
 const heldSet=new Set(repair.held.map(q=>q.id));
 const focus=[...ceExam.filter(q=>heldSet.has(q.id)),...ceStudy.filter(q=>q.id===repair.changes[0].id)];
 assert.equal(focus.length,7);
 const focused=focus.map(q=>{
  const peers=[...games.cell,...historical.cell,...exp.delta.filter(d=>d.scope==='cell'),...banks.cell.filter(p=>p.id!==q.id)];
  assert.equal(new Set(peers.map(p=>p.id)).size,peers.length);
  const signals=peers.flatMap(p=>{
   const whole=compareFields(q,p),part=p.individual?.length?compareFields(q,{...p,fields:p.individual}):null;
   return whole||part?[{peer:p.id,peer_hash:p.hash,kind:p.kind,whole,part}]:[];
  });
  const expected=450+64+exp.delta.filter(d=>d.scope==='cell').length+167;
  assert.equal(peers.length,expected);
  return {id:q.id,hash:q.hash,role:q.kind,objective:q.objective,level:q.level,compared:peers.length,individual_play_peers:games.cell.filter(p=>p.individual?.length).length,signals,decision:'REVIEW_MATERIAL',new_pass:0};
 });
 assert.equal(focused.filter(q=>heldSet.has(q.id)).length,6);
 for(const q of focused)console.log('ADM_CELL_UNI_FOCUS '+JSON.stringify(q));
 const prior=original.find(q=>q.id===repair.changes[0].id),successor=cells.find(q=>q.id===prior.id);
 assert.equal(digest(prior),repair.changes[0].predecessor_hash);assert.equal(digest(successor),repair.changes[0].content_hash);
 const coverage=Object.fromEntries(Object.entries(banks).map(([scope,rows])=>[scope,Object.fromEntries(objectives.filter(o=>o.startsWith(scope==='cell'?'CE':'OP')).map(o=>[o,rows.filter(q=>q.objective===o).length]))]));
 for(const row of result.filter(x=>x.signals.length))console.log('ADM_UNI_BILATERAL_SIGNAL '+JSON.stringify(row));
 const report={authority:'UNI_SUCCESSOR_INCREMENTAL_BILATERAL_SCREEN_NO_PASS',play_checkout:exp.checkout,sim_checkout:checkout(),dependencies:exp.dependencies,counts:{operations:{games:450,study:150,simulacro:24,prior_repaso:46},cell:{games:450,study:150,simulacro:18,prior_repaso:64},new_review_stimuli:result.length},coverage,signal_ids:result.filter(x=>x.signals.length).length,records:result,focused_cell:focused,study_repair:repair.changes,new_pass:0,c09:'REVIEW',limits:'Candidate-only lexical/exact screen of new static foundations, rules, examples, model fragments and two transfers. Cell cohort contains candidates and already admitted items. Dynamic model states, material adjudication, full objective-family-level coverage and public route acceptance require native evidence. No answer keys exported or PASS transferred.'};
 writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log('ADM_UNI_BILATERAL '+JSON.stringify({play_checkout:report.play_checkout,sim_checkout:report.sim_checkout,counts:report.counts,signal_ids:report.signal_ids,focused_ids:focused.length,focused_signal_ids:focused.filter(q=>q.signals.length).length,study_changed:repair.changes.length,c09:report.c09,new_pass:0}));
}else throw Error('usage: --export r5 r3 out | --compare input out');
