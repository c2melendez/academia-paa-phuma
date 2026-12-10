// Incremental candidate-only observation. Reuse native R5/R3 exporters and
// compareFields. Historical admissions, contracts and receipts are immutable.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const sha=x=>createHash('sha256').update(x).digest('hex');
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const checkout=()=>execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const expectedPlay='9edbb4d3add1921b70774e7c05deae72de5a45e2';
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
 // R6 candidate adds four independent transfer prompts to the R5 prefix.
 // Bind them to the exact native plan; do not export answer options or keys.
 const operations=source(paths[2]),opArr=declaration(operations,'R6_TRANSFER');
 assert.ok(ts.isArrayLiteralExpression(opArr));assert.equal(opArr.elements.length,5);
 assert.ok(ts.isSpreadElement(opArr.elements[0]));assert.equal(opArr.elements[0].expression.getText(operations),'R5_TRANSFER');
 const opTransfers=opArr.elements.slice(1).map(n=>{const p=props(n),ids=p.get('objectiveIds');assert.ok(ts.isArrayLiteralExpression(ids)&&ids.elements.length===1);return project(str(p.get('id')),'operations','TRANSFER',str(ids.elements[0]),[str(p.get('prompt'))]);});
 assert.deepEqual(opTransfers.map(x=>[x.id,x.objective]),[['T35-R6','OP-02'],['T36-R6','OP-01'],['T37-R6','OP-03'],['T38-R6','OP-04']]);
 const opPlanPath='qa/certification/rdg/plans/MAT-ARIT-01-R6-UNI-candidate.json',opPlan=read(opPlanPath).route_specs[0];
 assert.equal(opPlan.transfer_tasks.length,17);
 for(const [i,q] of opTransfers.entries()){const t=opPlan.transfer_tasks[13+i];assert.deepEqual(t.objective_ids,[q.objective]);assert.equal(q.fields[0].task_sha256,fingerprintVisible(t.prompt).task_sha256,'R6 native prompt drift '+q.id);}
 dependencies[opPlanPath]=sha(readFileSync(opPlanPath));delta.push(...opTransfers);
 // Native procedure support, including worked/guided task bytes, not objective labels alone.
 const {R5_LESSONS}=await import('../src/lib/rdg/operations-r5.ts');
 const opSupport=opPlan.activities.map(a=>{const task=R5_LESSONS.find(q=>q.id===a.id);assert.ok(task,'missing native Operations guided '+a.id);assert.equal(task.prompt,a.prompt,'Operations plan drift '+a.id);assert.deepEqual([...task.objectiveIds],[...a.objective_ids]);assert.ok(task.explanation&&task.options.length===4);return {id:a.id,objective_ids:a.objective_ids,hash:sha(JSON.stringify(task))};});
 assert.equal(opSupport.length,25);assert.equal(new Set(opSupport.map(q=>q.id)).size,25);
 const op3=props(bs.get('OP-03')),inverseRule=str(op3.get('rule')),inverseExample=str(op3.get('example'));
 assert.match(inverseRule,/Si el divisor es desconocido y el cociente es distinto de cero/);
 assert.match(inverseRule,/verifica que el divisor obtenido no sea cero/);
 assert.match(inverseExample,/56 ÷ \(6 \+ 2\) = 7/);assert.match(inverseExample,/Si el cociente es cero, no uses esa división inversa/);
 opSupport.push({id:'OP-03-UNI-inverse-divisor',objective_ids:['OP-03'],hash:sha(JSON.stringify([inverseRule,inverseExample]))});
 const identityFoundation=str(op3.get('foundation'));
 assert.match(identityFoundation,/Una identidad conserva el mismo valor para cualquier número permitido/);
 assert.match(inverseRule,/Probar un solo número no demuestra una identidad/);
 assert.match(inverseExample,/basta probar □ = 0 para detectar el error/);
 opSupport.push({id:'OP-03-UNI-identity',objective_ids:['OP-03'],hash:sha(JSON.stringify([identityFoundation,inverseRule,inverseExample]))});
 const {mathM3R197CandidatePool}=await import('../src/lib/math-m3.ts');
 const {MATH_LEVELS,MATH_MODES}=await import('../src/lib/math-m1.ts');
 const {R123_IDS}=await import('../src/lib/math-operations-r123-candidate.ts');
 const {R119_IDS}=await import('../src/lib/math-operations-r119-candidate.ts');
 const {R37_IDS}=await import('../src/lib/math-operations-r37-candidate.ts');
 const {reconstructOperationsGameBasicIntermediate,reconstructOperationsGameCalculation,reconstructOperationsGameRational,reconstructOperationsGameRationalAssertion,reconstructOperationsGameAdvanced,reconstructOperationsGameNumericClaim}=await import('../src/lib/rdg/operations-game-pc.ts');
 const op2=props(bs.get('OP-02')),operandRule=str(op2.get('rule')),operandExample=str(op2.get('example'));
 assert.match(operandRule,/si aumenta el sustraendo, disminuye la diferencia/);
 assert.match(operandRule,/si retiras del total, descuéntalo una sola vez/);
 assert.match(operandExample,/retirar 2 de cada caja/);
 assert.match(operandExample,/retirar solo 2 del total/);
 opSupport.push({id:'OP-02-UNI-operands',objective_ids:['OP-02'],hash:sha(JSON.stringify([operandRule,operandExample]))});
 const opGameReviewSource=sha(readFileSync('src/lib/rdg/operations-game-pc.ts'));
 const priorOp=new Map(r5.rows.filter(q=>q.kind==='PLAY').map(q=>[q.id,q.hash]));
 const opGames=MATH_LEVELS.flatMap(level=>MATH_MODES.flatMap(mode=>mathM3R197CandidatePool('Aritmética','Operaciones',level,mode).map(q=>{
  const hash=sha(JSON.stringify(q));assert.equal(priorOp.get(q.id),hash,'native game drift '+q.id);
  assert.equal(q.level,level);assert.equal(q.mode,mode);assert.ok(q.family);
  const decisions=[];
  if(R123_IDS.includes(q.id)){
   const claims=q.assertions.filter(a=>a.text.includes(' equivale para todo entero □ a '));
   if(claims.length){assert.equal(claims.length,1);assert.equal(level,'avanzado');assert.equal(mode,'clasificar');assert.match(claims[0].text,/^En otro cálculo, la expresión .+ equivale para todo entero □ a .+\.$/);
    decisions.push({kind:'UNIVERSAL_EQUIVALENCE_ASSERTION',hash:sha(claims[0].text),node:'OP-03-UNI-identity'});}
  }
  if(R119_IDS.includes(q.id)){
   assert.equal(level,'avanzado');assert.match(q.prompt,/^Completa .+\. El mismo entero sustituye ambos cuadros\. ¿Cuál es\?$/);
   decisions.push({kind:'EQUATION_PRIMARY_PROMPT',hash:sha(q.prompt),node:'A23-R5'});
  }
  if(R37_IDS.includes(q.id)){
   assert.equal(mode,'clasificar');assert.ok(['principiante','intermedio'].includes(level));
   assert.equal(q.assertions.length,3);
   for(const [index,a] of q.assertions.entries()){
    const x=reconstructOperationsGameBasicIntermediate(a.text);
    assert.ok(x,'unmapped native assertion '+q.id+' '+index);
    assert.equal(x.value===x.claimed,a.truth,'independent visible reconstruction '+q.id+' '+index);
    assert.equal(x.objective,level==='principiante'?'OP-01':'OP-02');
    decisions.push({kind:'BASIC_INTERMEDIATE_ASSERTION',hash:sha(a.text),index,objective:x.objective,nodes:x.nodes,procedure:x.procedure,review_source_hash:opGameReviewSource});
   }
  }
  if(level!=='avanzado'&&mode!=='clasificar'){
   const x=reconstructOperationsGameCalculation(q.prompt);
   if(x){
    assert.equal(q.options[q.answerIndex],String(x.value),'visible calculation '+q.id);
    const witness={objective:x.objective,nodes:[x.node],procedure:x.procedure,review_source_hash:opGameReviewSource};
    decisions.push({kind:'CALCULATION_RESULT',hash:sha(q.prompt),...witness});
    if(mode==='construir'){
     assert.equal(q.steps.length,2);assert.equal(q.steps[1].label,'Resultado final');
     assert.equal(q.steps[1].choices[q.steps[1].answerIndex],String(x.value),'visible final step '+q.id);
     if(q.steps[0].label===x.stepLabel){
      assert.equal(q.steps[0].choices[q.steps[0].answerIndex],String(x.intermediate),'visible intermediate step '+q.id);
      decisions.push({kind:'CALCULATION_INTERMEDIATE',hash:sha(JSON.stringify([q.prompt,q.steps[0].label])),...witness});
     }
    }
   }
  }
  if(level==='intermedio'&&mode!=='clasificar'&&!decisions.length){
   const x=reconstructOperationsGameRational(q.prompt);assert.ok(x,'unmapped intermediate calculation '+q.id);
   assert.equal(q.options[q.answerIndex],x.value,'visible rational calculation '+q.id);
   const witness={objective:x.objective,nodes:x.nodes,procedure:x.procedure,review_source_hash:opGameReviewSource};
   decisions.push({kind:'RATIONAL_RESULT',hash:sha(q.prompt),...witness});
   if(mode==='construir'){
    assert.equal(q.steps.length,2);assert.equal(q.steps[0].label,x.stepLabel);assert.equal(q.steps[1].label,x.finalLabel);
    assert.equal(q.steps[0].choices[q.steps[0].answerIndex],x.intermediate,'visible rational intermediate '+q.id);
    assert.equal(q.steps[1].choices[q.steps[1].answerIndex],x.value,'visible rational final '+q.id);
    decisions.push({kind:'RATIONAL_INTERMEDIATE',hash:sha(JSON.stringify([q.prompt,q.steps[0].label])),...witness});
   }
  }
  if(mode==='clasificar'&&(q.modeOperation==='evaluar-tres-decisiones-racionales-r17'||(level==='intermedio'&&q.operation==='cociente-de-diferencia-racional-con-raiz'))){
   assert.equal(decisions.length,0);assert.equal(q.assertions.length,3);
   for(const [index,a] of q.assertions.entries()){
    const x=reconstructOperationsGameRationalAssertion(q.prompt,a.text);assert.ok(x,'unmapped rational assertion '+q.id+' '+index);
    assert.equal(x.truth,a.truth,'visible rational truth '+q.id+' '+index);
    decisions.push({kind:'RATIONAL_ASSERTION',hash:sha(JSON.stringify([q.prompt,a.text])),index,objective:x.objective,nodes:x.nodes,procedure:x.procedure,review_source_hash:opGameReviewSource});
   }
  }
  if(level==='avanzado'&&mode!=='clasificar'){
   const x=reconstructOperationsGameAdvanced(q.prompt,q.steps[0].label);
   if(R119_IDS.includes(q.id))assert.ok(x,'unmapped R119 '+q.id);
   if(x){
    assert.equal(q.options[q.answerIndex],x.value,'visible advanced result '+q.id);
    assert.equal(q.steps.length,2);assert.equal(q.steps[0].label,x.stepLabel);assert.equal(q.steps[1].label,x.finalLabel);
    assert.equal(q.steps[0].choices[q.steps[0].answerIndex],x.intermediate,'visible advanced intermediate '+q.id);
    assert.equal(q.steps[1].choices[q.steps[1].answerIndex],x.value,'visible advanced final '+q.id);
    const witness={objective:x.objective,nodes:x.nodes,procedure:x.procedure,review_source_hash:opGameReviewSource};
    if(R119_IDS.includes(q.id))Object.assign(decisions[0],witness);
    else {assert.equal(decisions.length,0);decisions.push({kind:'ADVANCED_RESULT',hash:sha(q.prompt),...witness});}
    if(mode==='construir')decisions.push({kind:'ADVANCED_INTERMEDIATE',hash:sha(JSON.stringify([q.prompt,q.steps[0].label])),...witness});
   }
  }
  const numeric_decisions=[];
  if(mode==='clasificar'&&decisions.length<3){
   for(const [index,a] of q.assertions.entries()){
    const x=reconstructOperationsGameNumericClaim(a.text);if(!x)continue;
    assert.equal(x.truth,a.truth,'visible numeric assertion '+q.id+' '+index);
    assert.ok(q.assertionExplanations?.[a.text],'missing assertion explanation '+q.id);
    numeric_decisions.push({kind:'NUMERIC_ASSERTION',index,hash:sha(a.text),objective:x.objective,nodes:x.nodes,procedure:x.procedure,review_source_hash:opGameReviewSource});
   }
  }
  return {id:q.id,hash,level,mode,family:q.family,operation:q.operation??null,decisions,numeric_decisions};
 })));
 assert.equal(opGames.length,450);assert.equal(new Set(opGames.map(q=>q.id)).size,450);
 const calculations=opGames.filter(q=>q.decisions.some(d=>d.kind==='CALCULATION_RESULT'));
 assert.equal(calculations.length,142);assert.equal(new Set(calculations.map(q=>q.level+'/'+q.mode)).size,4);
 const rationalCalculations=opGames.filter(q=>q.decisions[0]?.kind==='RATIONAL_RESULT');
 const rationalAssertions=opGames.filter(q=>q.decisions[0]?.kind==='RATIONAL_ASSERTION');
 assert.equal(rationalCalculations.length,18);assert.equal(rationalAssertions.length,9);
 assert.equal(rationalCalculations.filter(q=>q.mode==='construir'&&q.decisions.length===2).length,9);
 assert.equal(rationalAssertions.flatMap(q=>q.decisions).length,27);
 const advanced=opGames.filter(q=>q.level==='avanzado'&&q.mode!=='clasificar'&&q.decisions.length);
 assert.equal(advanced.length,140);assert.ok(opGames.filter(q=>q.numeric_decisions.length).length>=30);assert.equal(advanced.filter(q=>q.decisions[0].kind==='EQUATION_PRIMARY_PROMPT').length,3);assert.ok(advanced.every(q=>q.decisions.length===(q.mode==='construir'?2:1)));

 // Observe source-bound visible static fragments of the two new models. Dynamic
 // values and semantic equivalence still require the existing M4 and review.
 for(const [name,id] of [['EvidenceModel','CE-01'],['EnergyModel','CE-03'],['FractionEvidence','CE-03']]){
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
 assert.equal(delta.length,33);assert.equal(new Set(delta.map(x=>x.id)).size,33);
 // C09 metadata is derived from the exact provider, not inferred from ID or
 // allocated by an objective quota. Keep the prior native exporter immutable.
 const {scienceCE01FullCandidatePool}=await import('../src/lib/science-cell-ce01-provider.ts');
 const {SCIENCE_LEVELS,SCIENCE_MODES}=await import('../src/lib/science-m1.ts');
 const {CELL_CHAPTERS,CELL_R2_LESSONS,CELL_R2_TRANSFER}=await import('../src/lib/rdg/cell-review-r2.ts');
 const selectionPaths=['qa/certification/rdg/selections/NATURALES-01-CE01.json','qa/certification/rdg/selections/NATURALES-01-R230.json'];
 const selections=selectionPaths.flatMap(p=>read(p).items),selected=new Map(selections.map(x=>[x.id,x]));
 assert.equal(selected.size,450);assert.equal(selections.length,450);
 const exportedGames=new Map(r3.cell.map(x=>[x.id,x]));
 const nativeGames=SCIENCE_LEVELS.flatMap(level=>SCIENCE_MODES.flatMap(mode=>scienceCE01FullCandidatePool('Biología','Célula',level,mode).map(q=>{
  const h=sha(JSON.stringify(q)),s=selected.get(q.id),e=exportedGames.get(q.id);
  assert.ok(s&&e&&h===s.content_sha256&&h===e.hash,'native identity drift '+q.id);
  assert.equal(q.level,level);assert.equal(q.mode,mode);
  assert.ok(typeof q.family==='string'&&q.family&&typeof q.operation==='string'&&q.operation);
  const objective_ids=[...new Set(s.objective_ids)];assert.ok(objective_ids.length&&objective_ids.every(o=>objectives.includes(o)&&o.startsWith('CE-')));
  return {id:q.id,hash:h,level,mode,family:q.family,procedure:q.operation,objective_ids};
 })));
 assert.equal(nativeGames.length,450);assert.equal(new Set(nativeGames.map(q=>q.id)).size,450);
 const planPath='qa/certification/rdg/plans/NATURALES-01-Celula-R4-UNI-candidate.json',plan=read(planPath).route_specs[0];
 assert.equal(plan.activities.length,14);assert.equal(plan.transfer_tasks.length,6);
 const reserved=new Map(r3.reserved.map(x=>[x.id,x]));
 const nodes=plan.activities.map(a=>{
  const lab=/^CE-R2-APP-(\d+)$/.exec(a.id),nativeId=lab?'CE-LAB-'+(Number(lab[1])+1):a.id;
  const r=reserved.get(nativeId),p=fingerprintVisible(a.prompt);
  assert.ok(r&&r.fields.some(x=>x.task_sha256===p.task_sha256),'guided native prompt mismatch '+a.id);
  const objective_ids=a.objective_ids;assert.ok(objective_ids.length===1);
  const owner=CELL_CHAPTERS.find(ch=>ch.id===objective_ids[0]);assert.ok(owner);
  if(lab)assert.ok(owner.applications.includes(Number(lab[1])));else assert.ok(CELL_R2_LESSONS.some(q=>q.id===a.id&&q.objectiveIds.includes(owner.id)));
  return {id:a.id,hash:r.hash,kind:'GUIDED',objective_ids};
 });
 const nativeTransfers=[...CELL_R2_TRANSFER.map(q=>({id:q.id,objective:q.objectiveIds[0],hash:reserved.get(q.id)?.hash,fields:reserved.get(q.id)?.fields})),...transfers];
 assert.equal(nativeTransfers.length,6);
 for(const [i,q] of nativeTransfers.entries()){
  const t=plan.transfer_tasks[i],f=fingerprintVisible(t.prompt);assert.ok(q.hash&&q.fields.some(x=>x.task_sha256===f.task_sha256),'transfer native prompt mismatch '+q.id);
  assert.deepEqual(t.objective_ids,[q.objective]);
  nodes.push({id:q.id,hash:q.hash,kind:'TRANSFER',objective_ids:[q.objective]});
 }
 assert.equal(new Set(nodes.map(q=>q.id)).size,20);
 const {CELL_R3_WORKED}=await import('../src/lib/rdg/cell-review-r3.ts');
 const worked=CELL_R3_WORKED['CE-03'];assert.ok(worked.steps.some(([label,detail])=>label==='Golgi'&&/modifica y clasifica/.test(detail)));assert.match(worked.rule,/Fabricar, modificar y transportar son procesos distintos/);
 const chapterNodes=CELL_CHAPTERS.map(q=>({id:q.id,hash:sha(JSON.stringify(q)),kind:'CHAPTER',objective_ids:[q.id],...(q.id==='CE-03'?{worked_example_hash:sha(JSON.stringify(worked))}:{})}));
 // Bind actual taught prose, not chapter labels. Export only a feature witness and hash.
 const supportChecks=[
 ['growth','CE-01','rule',/Crecimiento individual es aumento de tamaño; proliferación es aumento del número de células/],
 ['tissue','CE-01','rule',/función de un tejido depende de la actividad de sus células/],
 ['modification','CE-03','foundation',/Golgi puede modificar químicamente proteínas ya fabricadas/],
 ['fraction','CE-03','rule',/fracción aislada.*no cuantifica su contribución en la célula intacta/],
 ['separate','CE-03','rule',/Compara cada aporte antes y después en condiciones equivalentes/],
 ['balance','CE-03','example',/recupera el otro por resta/]
 ];
 const pc_support=supportChecks.map(([id,objective,key,anchor])=>{const text=str(props(bs.get(objective)).get(key));assert.match(text,anchor);const d=delta.find(x=>x.id===objective+'-UNI-'+key);assert.ok(d);return {id,objective,bridge_id:d.id,hash:d.hash};});
 assert.equal(pc_support.length,6);
 const nativeCell={pc_support,games:nativeGames,nodes:[...chapterNodes,...nodes],source_dependencies:Object.fromEntries([...selectionPaths,planPath,'src/lib/science-cell-ce01-provider.ts','src/lib/rdg/cell-review-r2.ts','src/lib/rdg/cell-review-r3.ts'].map(p=>[p,sha(readFileSync(p))]))};

 writeFileSync(out,JSON.stringify({authority:'UNI_SUCCESSOR_CANDIDATE_FINGERPRINTS_NO_PASS',checkout:head,dependencies,delta,r5,r3,nativeCell,opSupport,opGames,new_pass:0},null,2)+'\n');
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
 assert.equal(exp.new_pass,0);assert.equal(Object.keys(exp.dependencies).length,4);
 assert.ok(Object.values(exp.dependencies).every(x=>/^[a-f0-9]{64}$/.test(x)));
 assert.equal(exp.delta.length,33);assert.equal(new Set(exp.delta.map(x=>x.id)).size,33);
 const projected=(q,kind)=>({id:q.id,kind,hash:digest(q),objective:q.objective,level:q.level,fields:[fingerprintVisible(q.prompt)]});
 const studyPublication=prepareStudyC09Publication(),examPublication=prepareExclusivePublication(),studyOperations=studyPublication.bank,opStudy=studyOperations.map(q=>projected(q,'STUDY')),reservedOperations=examPublication.bank,opExam=reservedOperations.map(q=>projected(q,'SIMULACRO'));
 const {reviewOperationsV111Parity,reviewOperationsStudyV111Parity,reviewOperationsGameV111Parity,revalidateOperationsV111,projectOperationsV111FormRepairs}=await import('../qa/certification/operations-uni-procedure-links.mjs');
 const operationsParity=reviewOperationsV111Parity({bank:reservedOperations,support:exp.opSupport,play_checkout:exp.checkout});
 for(const q of operationsParity.records)console.log('ADM_OPERATIONS_V111_PARITY '+JSON.stringify(q));
 console.log('ADM_OPERATIONS_V111_SUMMARY '+JSON.stringify({...operationsParity,records:undefined}));
 const studyParity=reviewOperationsStudyV111Parity({bank:studyOperations,support:exp.opSupport,play_checkout:exp.checkout});
 for(const q of studyParity.records)console.log('ADM_OPERATIONS_STUDY_V111_PARITY '+JSON.stringify(q));
 console.log('ADM_OPERATIONS_STUDY_V111_SUMMARY '+JSON.stringify({...studyParity,records:undefined}));
 const {activateReviewedR128,readActivation,reconcileR128Publication}=await import('../qa/certification/r128-admission.mjs');
 const {BANK}=await import('../data/questionBank.js');
 const activation=readActivation(),legacy=activateReviewedR128(activation),legacyPublished=reconcileR128Publication(activation,[...BANK,...legacy.map(q=>q.live)]);
 const retainedIds=new Set(studyPublication.retained.map(q=>q.id));
 const historicalAdmissions=[...legacyPublished.records.filter(q=>retainedIds.has(q.id)),...studyPublication.admissions,...examPublication.admissions];
 assert.deepEqual([legacyPublished.semantic_pass,studyPublication.admissions.length,examPublication.admissions.length,historicalAdmissions.length],[150,45,24,174]);
 const impact=revalidateOperationsV111({bank:[...studyOperations,...reservedOperations],parity:[...studyParity.records,...operationsParity.records],historical:historicalAdmissions,play_checkout:exp.checkout});
 for(const q of impact.records)console.log('ADM_OPERATIONS_V111_IMPACT '+JSON.stringify({id:q.id,hash:q.content_hash,pending:q.pending,decision:q.decision,previous:q.historical_semantic_status,new_pass:q.new_pass}));
 console.log('ADM_OPERATIONS_V111_IMPACT_SUMMARY '+JSON.stringify({...impact,records:undefined}));
 const gameParity=reviewOperationsGameV111Parity({games:exp.opGames,native:exp.r5.rows.filter(q=>q.kind==='PLAY'),support:exp.opSupport,play_checkout:exp.checkout});
 console.log('ADM_OPERATIONS_GAME_V111_SUMMARY '+JSON.stringify({inventory:gameParity.inventory,focal_ids:gameParity.focal_ids,identity_claims:gameParity.identity_claims,equation_prompts:gameParity.equation_prompts,basic_ids:gameParity.basic_ids,intermediate_ids:gameParity.intermediate_ids,basic_intermediate_claims:gameParity.basic_intermediate_claims,all_classification_decisions_linked:gameParity.all_classification_decisions_linked,calculation_ids:gameParity.calculation_ids,construction_intermediate:gameParity.construction_intermediate,calculation_buckets:gameParity.calculation_buckets,rational_calculation_ids:gameParity.rational_calculation_ids,rational_construction_intermediate:gameParity.rational_construction_intermediate,rational_classification_ids:gameParity.rational_classification_ids,rational_classification_decisions:gameParity.rational_classification_decisions,all_calculation_buckets:gameParity.all_calculation_buckets,advanced_calculation_ids:gameParity.advanced_calculation_ids,advanced_construction_intermediate:gameParity.advanced_construction_intermediate,advanced_new_ids:gameParity.advanced_new_ids,advanced_unmatched_ids:gameParity.advanced_unmatched_ids,numeric_ids:gameParity.numeric_ids,numeric_claims:gameParity.numeric_claims,numeric_new_ids:gameParity.numeric_new_ids,numeric_all_three:gameParity.numeric_all_three,unreviewed_ids:gameParity.unreviewed_ids,full_item_pc:0,pf:gameParity.pf,new_pass:0,c09:'REVIEW'}));
 const {projectCellUniLocalRepair}=await import('../qa/certification/cell-uni-local-repair.mjs');
 const original=projectCellCompositionRepair().rows,repair=projectCellUniLocalRepair();
 const {projectCellUniCoverageRepairs,projectCellUniSingleDecisionRepair}=await import('../qa/certification/cell-uni-coverage-repairs.mjs');
 const coverageRepair=projectCellUniCoverageRepairs({projection:repair});
 const cells=coverageRepair.rows,ceStudy=cells.filter(q=>q.bankRole==='estudio').map(q=>projected(q,'STUDY_CANDIDATE')),ceExam=cells.filter(q=>q.bankRole==='simulacro').map(q=>projected(q,'SIMULACRO_COHORT'));
 assert.deepEqual([opStudy.length,opExam.length,ceStudy.length,ceExam.length],[150,24,150,18]);
 const games={operations:exp.r5.rows.filter(q=>q.kind==='PLAY'),cell:exp.r3.cell};
 const historical={operations:exp.r5.rows.filter(q=>q.kind!=='PLAY'),cell:exp.r3.reserved};
 assert.deepEqual([games.operations.length,games.cell.length,historical.operations.length,historical.cell.length],[450,450,46,64]);
 const banks={operations:[...opStudy,...opExam],cell:[...ceStudy,...ceExam]};
 const formRepairs=projectOperationsV111FormRepairs({bank:[...studyOperations,...reservedOperations],impact});
 const formIds=new Set(formRepairs.changes.map(q=>q.id));
 const formBank=formRepairs.rows.map(q=>projected(q,q.bankRole==='simulacro'?'SIMULACRO':'STUDY'));
 const formScreen=formBank.filter(q=>formIds.has(q.id)).map(q=>{
  const peers=[...games.operations,...historical.operations,...exp.delta.filter(d=>d.scope==='operations'),...formBank.filter(p=>p.id!==q.id)];
  const signals=peers.flatMap(p=>{const whole=compareFields(q,p),part=p.individual?.length?compareFields(q,{...p,fields:p.individual}):null;return whole||part?[{peer:p.id,peer_hash:p.hash,whole,part}]:[];});
  return {id:q.id,hash:q.hash,compared:peers.length,signals,decision:'REVIEW_MATERIAL',new_pass:0};
 });
 assert.equal(formScreen.length,19);
 for(const q of formScreen)console.log('ADM_OPERATIONS_V111_FORM_REPAIR '+JSON.stringify(q));
 console.log('ADM_OPERATIONS_V111_FORM_REPAIR_SUMMARY '+JSON.stringify({study:15,simulacro:4,changed:19,oracle_subchecks:19,signal_ids:formScreen.filter(x=>x.signals.length).length,new_pass:0}));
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
 const focus=[...ceExam.filter(q=>heldSet.has(q.id)),...ceStudy.filter(q=>[repair.changes[0].id,...coverageRepair.coverage_changes.map(x=>x.id)].includes(q.id))];
 assert.equal(focus.length,6+1+coverageRepair.coverage_changes.length);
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
 // Separate current successor from the immutable historical comparison.
 const single=projectCellUniSingleDecisionRepair({projection:coverageRepair});
 const change=single.single_decision_changes[0],current=single.rows.find(q=>q.id===change.id);
 assert.equal(change.content_hash,'805538dac5dea1f42d7ad5121fe32c2e0cdd51cbbea86b70678773cc659b06a9');
 assert.equal(digest(current),change.content_hash);
 const focal=projected(current,'STUDY_CANDIDATE');
 const peers=[...games.cell,...historical.cell,...exp.delta.filter(d=>d.scope==='cell'),...single.rows.filter(p=>p.id!==current.id).map(p=>projected(p,p.bankRole==='estudio'?'STUDY_CANDIDATE':'SIMULACRO_COHORT'))];
 assert.equal(new Set(peers.map(p=>p.id)).size,peers.length);
 assert.equal(peers.length,450+64+exp.delta.filter(d=>d.scope==='cell').length+167);
 const signals=peers.flatMap(p=>{const whole=compareFields(focal,p),part=p.individual?.length?compareFields(focal,{...p,fields:p.individual}):null;return whole||part?[{peer:p.id,peer_hash:p.hash,kind:p.kind,whole,part}]:[];});
 assert.equal(focal.hash,change.content_hash);assert.ok(compareFields(focal,{...focal,id:'SINGLE_DECISION_NEGATIVE_CONTROL'})?.exact);
 const singleDecisionScreen={id:focal.id,hash:focal.hash,predecessor_hash:change.predecessor_hash,compared:peers.length,individual_play_peers:games.cell.filter(p=>p.individual?.length).length,signals,decision:'REVIEW_MATERIAL',new_pass:0};
 console.log('ADM_CELL_UNI_SINGLE_DECISION_SCREEN '+JSON.stringify(singleDecisionScreen));
 const prior=original.find(q=>q.id===repair.changes[0].id),successor=cells.find(q=>q.id===prior.id);
 assert.equal(digest(prior),repair.changes[0].predecessor_hash);assert.equal(digest(successor),repair.changes[0].content_hash);

 const {reviewCellUniLocalPairs}=await import('../qa/certification/cell-uni-focused-review.mjs');
 const localReview=reviewCellUniLocalPairs({projection:repair});
 for(const q of localReview.records){
  const f=focused.find(x=>x.id===q.id);assert.ok(f&&f.hash===q.content_hash);
  console.log('ADM_CELL_UNI_LOCAL_REVIEW '+JSON.stringify(q));
 }
 // Structural bidirectional C09 crosswalk. Family and level are preserved
 // from native payloads. A chapter link is a candidate association, not a
 // statement of procedure-specific equivalence. No automatic closure.
 const n=exp.nativeCell;assert.equal(n.games.length,450);assert.equal(n.nodes.length,24);
 const nativeHashes=new Map(games.cell.map(q=>[q.id,q.hash]));
 const chapterSet=new Set(n.nodes.filter(q=>q.kind==='CHAPTER').map(q=>q.id));
 assert.equal(chapterSet.size,4);assert.equal(new Set(n.nodes.map(q=>q.id)).size,24);
 const forward=n.games.map(q=>{
  assert.equal(nativeHashes.get(q.id),q.hash,'crosswalk game hash drift');
  assert.ok(q.objective_ids.every(o=>chapterSet.has(o)));
  return {...q,role:'juegos',links:q.objective_ids,link_status:'OBJECTIVE_ASSOCIATION_REVIEW'};
 });
 for(const q of single.rows){
  const links=[...new Set(q.repasoBridge)];
  assert.ok(links.length&&links.every(id=>n.nodes.some(v=>v.id===id&&v.objective_ids.includes(q.objective))),'unmapped native bridge '+q.id);
  assert.ok(q.familyId&&q.reasoningDepth&&chapterSet.has(q.objective));
  forward.push({id:q.id,hash:digest(q),role:q.bankRole,family:q.familyId,level:q.level,procedure:q.reasoningDepth,procedure_status:'DEPTH_ONLY_REVIEW',objective_ids:[q.objective],links:[q.objective,...links],link_status:'NATIVE_BRIDGE_REVIEW'});
 }
 assert.equal(forward.length,618);assert.equal(new Set(forward.map(q=>q.id)).size,618);
 const {cellProcedureLinks,currentCellProcedureLinks,summarizeCellProcedureCoverage,reviewCellV111Parity}=await import('../qa/certification/cell-uni-procedure-links.mjs');
 const historicalProcedureLinks=cellProcedureLinks({projection:coverageRepair,nodes:n.nodes});
 const procedureLinks=currentCellProcedureLinks({historical:coverageRepair,projection:single,nodes:n.nodes,scaleRoot:process.env.ADM_CELL_R4_SCALE_ROOT});
 if(process.env.ADM_CELL_R4_SCALE_ROOT)assert.equal(procedureLinks.reserved_pending.length,0);
 for(const link of procedureLinks.records){
  const q=forward.find(x=>x.id===link.id);assert.ok(q&&q.hash===link.content_hash&&q.objective_ids.includes(link.objective));
  q.procedure_links??=[];q.procedure_links.push({node:link.node,status:link.status,procedure:link.procedure,limit:link.limit});
 }
 console.log('ADM_CELL_PROCEDURE_LINKS '+JSON.stringify({verified:procedureLinks.records.map(q=>({node:q.node,id:q.id,status:q.status})),unmatched:procedureLinks.unmatched,gaps:procedureLinks.gaps,c09:'REVIEW',new_pass:0}));
 const reverse=n.nodes.map(q=>({id:q.id,hash:q.hash,kind:q.kind,objective_ids:q.objective_ids,explicit_ids:forward.filter(x=>x.links.includes(q.id)).map(x=>x.id),objective_ids_related:forward.filter(x=>x.objective_ids.some(o=>q.objective_ids.includes(o))).map(x=>x.id),procedure_ids:procedureLinks.records.filter(x=>x.node===q.id).map(x=>x.id),status:'REVIEW'}));
 for(const q of forward)for(const link of q.procedure_links??[])assert.ok(reverse.some(x=>x.id===link.node&&x.procedure_ids.includes(q.id)),'missing reverse procedure link');
 for(const q of forward)for(const link of q.links)assert.ok(reverse.some(x=>x.id===link&&x.explicit_ids.includes(q.id)),'missing reverse link');
 const forwardProcedureCoverage=summarizeCellProcedureCoverage(forward,procedureLinks.records);
 const repairedStudyIds=[...repair.changes,...coverageRepair.coverage_changes].map(q=>q.id);assert.equal(repairedStudyIds.length,6);const repairedStudyMissing=repairedStudyIds.filter(id=>forwardProcedureCoverage.unlinked_ids.includes(id));assert.deepEqual(repairedStudyMissing,[],'repaired Study procedure gap');
 const parity=reviewCellV111Parity({projection:coverageRepair,links:historicalProcedureLinks.records,support:n.pc_support,delta:exp.delta,play_checkout:exp.checkout});
 for(const q of parity.records)console.log('ADM_CELL_V111_PARITY '+JSON.stringify(q));
 const crosswalk={parity_v111:parity,parity_v111_scope:'HISTORICAL_COVERAGE_REPAIR_PROJECTION_NOT_CURRENT_SINGLE_DECISION',current_study_projection:'SINGLE_DECISION_REPAIR',forward_procedure_coverage:forwardProcedureCoverage,repaired_study_missing:repairedStudyMissing,authority:'CELL_R4_NATIVE_IDENTITY_CROSSWALK_NO_PASS',source_dependencies:n.source_dependencies,forward,reverse,procedure_links:procedureLinks,counts:{games:450,study:150,exam:18,repaso_nodes:24},missing_procedure_specific_reverse:reverse.filter(x=>x.kind!=='CHAPTER'&&!procedureLinks.records.some(p=>p.node===x.id&&p.status==='PROCEDURE_REVIEW')).map(x=>x.id),c09:'REVIEW',new_pass:0,limits:'Native objective associations and focal procedure links; full per-item material adjudication and cross-mode admission remain open.'};
 console.log('ADM_CELL_UNI_C09_MAP '+JSON.stringify({counts:crosswalk.counts,missing_procedure_specific_reverse:crosswalk.missing_procedure_specific_reverse,forward_procedure_linked:forwardProcedureCoverage.linked,forward_procedure_total:forwardProcedureCoverage.total,repaired_study_missing:repairedStudyMissing,c09:crosswalk.c09,new_pass:0}));
 const coverage=Object.fromEntries(Object.entries(banks).map(([scope,rows])=>[scope,Object.fromEntries(objectives.filter(o=>o.startsWith(scope==='cell'?'CE':'OP')).map(o=>[o,rows.filter(q=>q.objective===o).length]))]));
 for(const row of result.filter(x=>x.signals.length))console.log('ADM_UNI_BILATERAL_SIGNAL '+JSON.stringify(row));
 const report={authority:'UNI_SUCCESSOR_INCREMENTAL_BILATERAL_SCREEN_NO_PASS',play_checkout:exp.checkout,sim_checkout:checkout(),dependencies:exp.dependencies,counts:{operations:{games:450,study:150,simulacro:24,prior_repaso:46},cell:{games:450,study:150,simulacro:18,prior_repaso:64},new_review_stimuli:result.length},coverage,signal_ids:result.filter(x=>x.signals.length).length,records:result,focused_cell:focused,single_decision_screen:singleDecisionScreen,local_review:localReview,c09_crosswalk:crosswalk,operations_parity_v111:operationsParity,operations_study_parity_v111:studyParity,operations_game_parity_v111:gameParity,operations_impact_v111:impact,operations_form_repairs_v111:{changes:formRepairs.changes,screen:formScreen,publication_authorized:false,new_pass:0},study_repair:[...repair.changes,...coverageRepair.coverage_changes],new_pass:0,c09:'REVIEW',limits:'Candidate-only lexical/exact screen of new static foundations, rules, examples, model fragments and six transfers (four Operations, two Cell). Cell cohort contains candidates and already admitted items. Dynamic model states, material adjudication, full objective-family-level coverage and public route acceptance require native evidence. No answer keys exported or PASS transferred.'};
 writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log('ADM_UNI_BILATERAL '+JSON.stringify({play_checkout:report.play_checkout,sim_checkout:report.sim_checkout,counts:report.counts,signal_ids:report.signal_ids,focused_ids:focused.length,focused_signal_ids:focused.filter(q=>q.signals.length).length,study_changed:repair.changes.length+coverageRepair.coverage_changes.length,c09:report.c09,new_pass:0}));
}else throw Error('usage: --export r5 r3 out | --compare input out');
