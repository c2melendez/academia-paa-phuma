import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';

const playCheckout = '012450e94a4c5893da130d65866907fec3151854';
const pinnedStudy = new Map([
  ['adm-estudio-celula-intermedio-028', '1c0e905582b2fbf327c0a283e24f25ea78d72b89af0ba78b9b3a01d22340863a'],
  ['adm-estudio-celula-intermedio-049', '12798bb7c73b93f51b47b0ee8e90513858dd29520789dcf6db7b3e91b2d0cd6b'],
]);
const sha = value => createHash('sha256').update(value).digest('hex');
const checkout = () => execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
const read = path => readFileSync(path, 'utf8');
const [mode, path, destination] = process.argv.slice(2);

const parts = [
  /^Registro A: (.+)\. Registro B: (.+)\. Construye dos conclusiones independientes\.$/,
  /^Tres registros independientes de .+?: A\) (.+); B\) (.+); C\) (.+)\. Clasifica cada atribución como verdadera o falsa\.$/,
  /^Caso A: (.+)\. Caso B: (.+)\. ¿Qué interpretación explica cada caso, en ese orden\?$/,
];

if (mode === '--export-play') {
  assert.equal(checkout(), playCheckout);
  const {fingerprintVisible} = await import('../../scripts/adm-r140-bilateral-g.mjs');
  const {scienceCE01FullCandidatePool} = await import('../src/lib/science-cell-ce01-provider.ts');
  const {SCIENCE_LEVELS, SCIENCE_MODES} = await import('../src/lib/science-m1.ts');
  const {CELL_R2_LESSONS, CELL_R2_TRANSFER} = await import('../src/lib/rdg/cell-review-r2.ts');
  const row = (id, kind, stimuli) => {
    const visible = [...new Set(stimuli.filter(text => typeof text === 'string' && text.trim()))];
    assert.ok(visible.length, 'no visible stimulus: ' + id);
    return {id, kind, fields: visible.map(fingerprintVisible)};
  };
  const gamesRoute = read('src/routes/naturales.tsx');
  assert.equal(gamesRoute.split('scienceCE01FullCandidatePool(topic,subtema,nivel,modo)').length, 3);
  const selection = ['CE01', 'R230'].flatMap(name =>
    JSON.parse(read('qa/certification/rdg/selections/NATURALES-01-' + name + '.json')).items);
  const selected = new Map(selection.map(q => [q.id, q.content_sha256]));
  assert.equal(selected.size, 450);
  const games = SCIENCE_LEVELS.flatMap(level => SCIENCE_MODES.flatMap(gameMode =>
    scienceCE01FullCandidatePool('Biología', 'Célula', level, gameMode).map(q => {
      assert.equal(sha(JSON.stringify(q)), selected.get(q.id), 'native Play payload drift: ' + q.id);
      const split = parts.map(pattern => pattern.exec(q.prompt ?? '')).find(Boolean);
      assert.ok(split, 'unrecognized compound game '+q.id);
      assert.equal(split.length,gameMode==='clasificar'?4:3);
      const fields = [q.prompt, q.passage, q.question, q.text, ...(split?.slice(1) ?? []),
        ...(q.assertions ?? []).map(assertion => assertion.text)];
      return {...row(q.id, 'PLAY_GAME', fields), level, game_mode: gameMode, content_hash: selected.get(q.id)};
    })));
  assert.equal(games.length, 450);
  assert.equal(new Set(games.map(q => q.id)).size, 450);

  const routePath = 'src/components/review/CellReviewR4.tsx';
  const labPath = 'src/components/review/CellApplicationLab.tsx';
  const source = read(routePath);
  assert.match(read('src/routes/index.tsx'), /return <CellReviewR4 back=\{back\}/);
  const transferSource = source.slice(source.indexOf('export const CELL_R4_TRANSFER'),
    source.indexOf('export const CELL_R4_STAGES'));
  const addedTransfers = [...transferSource.matchAll(/"id":\s*"(CE-T[56]-R4)"[\s\S]*?"prompt":\s*("(?:[^"\\]|\\.)*")/g)];
  assert.deepEqual(addedTransfers.map(match => match[1]), ['CE-T5-R4', 'CE-T6-R4']);
  const replaced = /id: "CE-T4-R4",[\s\S]*?prompt: ("[^"]+")/.exec(source);
  assert.ok(replaced);
  const currentTransfers = CELL_R2_TRANSFER.map(q => q.id === 'CE-T4'
    ? row('CE-T4-R4', 'REPASO_TRANSFER', [JSON.parse(replaced[1])])
    : row(q.id, 'REPASO_TRANSFER', [q.prompt]));
  for (const [, id, prompt] of addedTransfers) {
    currentTransfers.push(row(id, 'REPASO_TRANSFER', [JSON.parse(prompt)]));
  }
  const guided = CELL_R2_LESSONS.map(q => row(q.id, 'REPASO_GUIDED', [q.prompt]));
  const ts = (await import('typescript')).default;
  const lab = ts.createSourceFile(labPath, read(labPath), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const labDeclaration = lab.statements.filter(ts.isVariableStatement)
    .flatMap(statement => [...statement.declarationList.declarations])
    .find(declaration => declaration.name.getText(lab) === 'CELL_APPLICATIONS');
  let applications = labDeclaration?.initializer;
  while (applications && (ts.isAsExpression(applications) || ts.isSatisfiesExpression(applications))) {
    applications = applications.expression;
  }
  assert.ok(applications && ts.isArrayLiteralExpression(applications));
  for (const [index, entry] of applications.elements.entries()) {
    assert.ok(ts.isArrayLiteralExpression(entry) && ts.isStringLiteral(entry.elements[1]));
    guided.push(row('CE-R4-APP-' + index, 'REPASO_GUIDED', [entry.elements[1].text]));
  }
  const bridges = [...source.matchAll(/label:"(Ósmosis y turgencia|Transporte selectivo)",structure:"([^"]+)",normal:"([^"]+)",change:"([^"]+)",limit:"([^"]+)"/g)]
    .map(([, title, ...text]) => row('CE-03 ' + title, 'REPASO_BRIDGE', text));
  assert.deepEqual([guided.length, currentTransfers.length, bridges.length], [14, 6, 2]);
  writeFileSync(path, JSON.stringify({authority: 'CE03_VISIBLE_FINGERPRINTS', checkout: playCheckout,
    route_hash: sha(source), games, guided, transfer: currentTransfers, bridges}) + '\n');
} else if (mode === '--compare') {
  const {projectCellTransferSuccessors,recoverCurrentCellStudyCohort} = await import('../qa/certification/cell-study-cohort-recovery.mjs');
  const {digest} = await import('../qa/certification/incremental-index.mjs');
  const {fingerprintVisible} = await import('./adm-r140-bilateral-g.mjs');
  const {compareFields} = await import('./adm-operations-c09-current.mjs');
  const play = JSON.parse(read(path));
  assert.equal(play.authority, 'CE03_VISIBLE_FINGERPRINTS');
  assert.equal(play.checkout, playCheckout);
  assert.equal(play.route_hash, 'b3b54c6bc3a244b3f37bd5fecef1994b471c589832d1f7bd4ffd696510b39da7');
  assert.deepEqual([play.games.length, play.guided.length, play.transfer.length, play.bridges.length], [450, 14, 6, 2]);
  const native = projectCellTransferSuccessors();
  const project = q => ({id: q.id, kind: q.bankRole, content_hash: digest(q),
    fields: [fingerprintVisible(q.prompt)]});
  const study = native.rows.filter(q => q.bankRole === 'estudio').map(project);
  const exam = native.rows.filter(q => q.bankRole === 'simulacro').map(project);
  assert.deepEqual([study.length, exam.length], [150, 18]);
  const groups = {play_games: play.games, play_guided: play.guided, play_transfer: play.transfer,
    play_bridges: play.bridges, paa_study: study, paa_exam_candidates: exam};
  for(const [id,hash] of pinnedStudy)assert.equal(study.find(q=>q.id===id)?.content_hash,hash);
  const allPeers=Object.values(groups).flat();
  assert.equal(allPeers.length,640);
  assert.equal(new Set(allPeers.map(q=>q.id)).size,640);
  for(const game of play.games){
    const count=game.game_mode==='clasificar'?3:2;
    assert.ok(game.fields.length>=count+1,'missing subdecision '+game.id);
    for(const field of game.fields.slice(1,count+1)){
      const control={id:'COPY_PART',kind:'CONTROL',fields:[field]};
      assert.ok(compareFields(control,game)?.exact&&compareFields(game,control)?.exact);
    }
  }
  const records = study.map(({id,content_hash:expectedHash}) => {
    const target = study.find(q => q.id === id);
    assert.equal(target?.content_hash, expectedHash, 'successor bytes changed: ' + id);
    const copy = {...target, id: 'COPY_CONTROL'};
    assert.ok(compareFields(target, copy)?.exact && compareFields(copy, target)?.exact, 'copy must be detected');
    const comparison = Object.fromEntries(Object.entries(groups).map(([group, peers]) => {
      const matches = [];
      let pairs = 0;
      for (const peer of peers) {
        if (peer.id === id) continue;
        pairs++;
        const forward = compareFields(target, peer);
        const reverse = compareFields(peer, target);
        assert.deepEqual(forward && [forward.exact, forward.near, forward.compound],
          reverse && [reverse.exact, reverse.near, reverse.compound], 'directional mismatch: ' + peer.id);
        if (forward) matches.push({id: peer.id, content_hash: peer.content_hash,
          exact: forward.exact, near: forward.near, compound: forward.compound});
      }
      return [group, {pairs_per_direction: pairs, matches}];
    }));
    const checks=Object.values(comparison);
    assert.equal(checks.reduce((n,g)=>n+g.pairs_per_direction,0),639);
    const signals=checks.flatMap(g=>g.matches);
    const decision=signals.some(x=>x.exact||x.compound)?'HOLD_IDENTITY':signals.length?'REVIEW_SIGNAL':'REVIEW_MATERIAL';
    return {id, content_hash: expectedHash, comparison, criterion:'G', decision, new_pass:0};
  });
  const report = {authority: 'CE03_BILATERAL_G_SCREEN_NO_PASS', checkout: checkout(),
    play_checkout: play.checkout, play_fingerprints_sha256: sha(read(path)), records,
    new_pass: 0, publication_authorized: false};
  report.summary={study:records.length,pairs_per_direction:records.length*(allPeers.length-1),
    subdecisions:play.games.reduce((n,g)=>n+(g.game_mode==='clasificar'?3:2),0),
    counts:Object.fromEntries(['HOLD_IDENTITY','REVIEW_SIGNAL','REVIEW_MATERIAL'].map(k=>[k,records.filter(r=>r.decision===k).length]))};
  assert.equal(report.summary.subdecisions,1050);
  console.log('ADM_CELL_FULL_STUDY_G '+JSON.stringify(report.summary));
  for(const r of records.filter(x=>x.decision!=='REVIEW_MATERIAL'))console.log('ADM_CELL_G_SIGNAL '+JSON.stringify(r));
  const {contrastFive}=await import('../qa/certification/cell-five-material-g.mjs');
  const cohort=recoverCurrentCellStudyCohort({projection:native,includeDossier:true});
  const material=contrastFive({native,report,cohort});
  const held=structuredClone(report);
  const first=material.records[0];
  held.records.find(q=>q.id===first.id).comparison.play_games.matches.push({exact:true});
  const blocked=contrastFive({native,report:held,cohort}).records[0];
  assert.equal(blocked.next,'ADJUDICATE_IDENTITY_SIGNAL');
  assert.deepEqual(blocked.pending,['G']);
  const changed=structuredClone(native);
  changed.rows.at(-1).prompt+='!';
  assert.throws(()=>contrastFive({native:changed,report,cohort}),/changed peer universe/);
  report.material=material;
  const {energyTransfer}=await import('../qa/certification/cell-energy-transfer.mjs');
  const {reconcileFamilies}=await import('../qa/certification/cell-family-reconciliation.mjs');
  const candidate=energyTransfer(native);
  function compareChanged(candidate,peers){
    const ids=new Set(candidate.repairs.map(q=>q.id));
    const replacements=new Map(candidate.rows.filter(q=>ids.has(q.id)).map(q=>[q.id,project(q)]));
    const updated=peers.map(q=>replacements.get(q.id)??q);
    const delta=new Set(),hits=[];
    let comparisons=0;
    for(const target of replacements.values()){
     for(const peer of updated){
      if(peer.id===target.id||(ids.has(peer.id)&&peer.id<target.id))continue;
      const a=compareFields(target,peer),b=compareFields(peer,target);
      assert.deepEqual(a&&[a.exact,a.near,a.compound],b&&[b.exact,b.near,b.compound]);
      comparisons+=2;
      if(a){
       delta.add(target.id);delta.add(peer.id);
       hits.push({id:target.id,peer:peer.id,exact:a.exact,near:a.near,compound:a.compound});
      }
     }
    }
    return {updated,delta,hits,comparisons};
  }
  const {updated,delta,hits,comparisons}=compareChanged(candidate,allPeers);
  assert.equal(comparisons,2*(3*639-3));
  const successor=reconcileFamilies({baseline:native,candidate,cohort,report,delta});
  report.energy={...successor,repairs:candidate.repairs,hits,comparisons};
  const {reviewEnergy}=await import('../qa/certification/cell-energy-dossiers.mjs');
  const evidence={candidate,energy:report.energy,play:file=>readFileSync('play-reference/'+file)};
  const dossiers=reviewEnergy(evidence);
  assert.equal(dossiers.length,3);
  assert.ok(dossiers.every(d=>d.new_pass===0&&!d.publication_authorized&&d.semantic_status==='REVIEW'));
  const drift=reviewEnergy({...evidence,readSource:file=>file==='src/main.js'?Buffer.from('drift'):readFileSync(file)});
  assert.ok(drift.every(d=>d.pending.includes('H')));
  const copySignal=reviewEnergy({...evidence,energy:{...report.energy,hits:[{id:dossiers[0].id}]}});
  assert.equal(copySignal[0].decision,'ADJUDICATE_IDENTITY_SIGNAL');
  assert.deepEqual(copySignal.slice(1),dossiers.slice(1));
  const stale=structuredClone(candidate);
  stale.rows.find(q=>q.id===dossiers[0].id).prompt+='!';
  assert.throws(()=>reviewEnergy({...evidence,candidate:stale}),/stale energy item/);
  report.energy.dossiers=dossiers;
  const {materialReview}=await import('../qa/certification/cell-material-contrasts.mjs');
  const scoped=materialReview({cohort,candidate,report});
  const shadow=structuredClone(report);
  const reviewed=scoped.find(r=>r.decision==='SUBMIT_NATIVE_ADJUDICATION');
  if(reviewed){
   shadow.energy.hits.push({id:reviewed.id});
   const test=materialReview({cohort,candidate,report:shadow});
   assert.equal(test.find(r=>r.id===reviewed.id).decision,'ADJUDICATE_IDENTITY_SIGNAL');
   assert.deepEqual(test.filter(r=>r.id!==reviewed.id),scoped.filter(r=>r.id!==reviewed.id));
  }
  report.cross_mode=scoped;
  const summary={};
  for(const r of scoped)summary[r.decision]=(summary[r.decision]??0)+1;
  console.log('ADM_CELL_CROSS_MODE '+JSON.stringify({summary,focused:scoped.filter(r=>r.warning).length,new_pass:0}));
  console.log('ADM_ENERGY_DOSSIERS '+JSON.stringify(dossiers.map(({id,decision,pending,new_pass})=>({id,decision,pending,new_pass}))));
  console.log('ADM_CELL_ENERGY '+JSON.stringify({counts:successor.counts,families:successor.families,
   sessions:successor.sessions.length,comparisons,hits:hits.length,new_pass:0}));
  const submitted=material.records.filter(q=>q.next==='SUBMIT_NATIVE_ADJUDICATION');
  assert.ok(submitted.every(q=>q.semantic_status==='REVIEW'&&q.new_pass===0&&q.pending.length===0));
  console.log('ADM_CELL_MATERIAL_G '+JSON.stringify({reviewed:material.records.length,submitted:submitted.length,new_pass:0}));
  const {focusTransfer}=await import('../qa/certification/cell-focus-transfer.mjs');
  const {reconcileFinalStudy}=await import('../qa/certification/cell-focus-dossiers.mjs');
  const final=focusTransfer(candidate);
  const changes=compareChanged(final,updated);
  const h=JSON.parse(read('reports/adm-cell-focus-study-browser.json'));
  assert.equal(h.run_id,process.env.GITHUB_RUN_ID);
  const args={final,report,h,checkout:checkout(),hits:changes.hits,comparisons:changes.comparisons,
   routeHash:sha(read('play-reference/src/lib/rdg/cell-review-r3.ts'))};
  const reconciled=reconcileFinalStudy(args);
  const staleH=structuredClone(h);
  staleH.records[0].content_hash='0'.repeat(64);
  assert.throws(()=>reconcileFinalStudy({...args,h:staleH}),assert.AssertionError);
  const probe=final.repairs[0].id;
  const clash=reconcileFinalStudy({...args,hits:[...changes.hits,{id:probe,peer:'COPY'}]});
  assert.equal(clash.records.find(r=>r.id===probe).decision,'ADJUDICATE_IDENTITY_SIGNAL');
  assert.deepEqual(clash.records.filter(r=>r.id!==probe),reconciled.records.filter(r=>r.id!==probe));
  for(const pending of cohort.records.filter(row=>row.next==='RECONCILE_PUBLICATION')){
   const row=reconciled.records.find(r=>r.id===pending.id);
   assert.equal(row.content_hash,pending.content_hash);
   assert.ok(['REVIEW','ADJUDICATE_IDENTITY_SIGNAL'].includes(row.decision));
   assert.equal(row.new_pass,0);
  }
  report.final_study=reconciled;
  const {reservedSix,reviewReserved}=await import('../qa/certification/cell-six-reserved.mjs');
  const six=reservedSix(final);
  const examDelta=compareChanged({repairs:six,rows:six},changes.updated);
  const examEvidence=JSON.parse(read('reports/adm-cell-reserved-six.json'));
  report.reserved=reviewReserved({base:final,cohort:six,h:examEvidence,checkout:checkout(),
   hits:examDelta.hits,comparisons:examDelta.comparisons});
  console.log('ADM_CELL_RESERVED '+JSON.stringify({ids:six.length,changed:report.reserved.records.filter(q=>q.changed).length,
   paths:examEvidence.summary.paths,hits:examDelta.hits.length,comparisons:examDelta.comparisons,new_pass:0}));
  console.log('ADM_CELL_FINAL_STUDY '+JSON.stringify({counts:reconciled.counts,comparisons:changes.comparisons,
   hits:changes.hits.length,sessions:reconciled.sessions.length,new_pass:0,publication_authorized:false}));
  const {traceCellRoute,tracePlayProfiles}=await import('../qa/certification/cell-current-parity.mjs');
  const route=JSON.parse(read('reports/adm-current-cell-route.json'));
  const liveUI=read('play-current/src/components/review/CellReviewR4.tsx');
  const originalUI=read('play-reference/src/components/review/CellReviewR4.tsx');
  for(const [file,hash] of Object.entries(route.pins)){
   assert.equal(sha(read('play-current/'+file)),hash);
   // The old provider predates extraction of review-support. Bind both
   // dispatchers independently and preserve the Cell selection in each.
   const prior='play-reference/'+file;
   if(file==='src/lib/rdg/review-support.ts'){
    assert.equal(existsSync(prior),false);
   }else if(file==='src/routes/index.tsx'){
    assert.equal(sha(read(prior)),'f5abb7d712ff306f44c967986f01cac7d0a778e3006a86190f8c87805cff669b');
    const cell='if(selected.area==="naturales"&&selected.tema==="Biología"&&selected.subtema==="Célula")return <CellReviewR4 back={back}/>;';
    for(const tree of ['play-reference','play-current'])assert.ok(read(tree+'/'+file).includes(cell));
   }else if(file.endsWith('/CellReviewR4.tsx')){
    assert.equal(sha(read(prior)),'b3b54c6bc3a244b3f37bd5fecef1994b471c589832d1f7bd4ffd696510b39da7');
   }else assert.equal(sha(read(prior)),hash);
  }
  const transfer=s=>s.split('"id": "CE-T5-R4"')[1].split('"id": "CE-T6-R4"')[0];
  assert.equal(liveUI.replace(transfer(liveUI),''),originalUI.replace(transfer(originalUI),''));
  for(const key of ['prompt','answer','explanation']){
   const field=s=>transfer(s).split('"'+key+'": ')[1].split('\n')[0];
   assert.ok(field(liveUI));assert.equal(field(liveUI),field(originalUI));
  }
  const combined=final.rows.map(q=>six.find(r=>r.id===q.id)??q);
  const coverage=traceCellRoute({route,play,rows:combined});
  const bad=structuredClone(route);bad.games[0].objectives=[];
  assert.throws(()=>traceCellRoute({route:bad,play,rows:combined}),/orphan game/);
  const missing=structuredClone(route);missing.chapters[0].transfer=[];
  assert.throws(()=>traceCellRoute({route:missing,play,rows:combined}),/route drift/);
  const orphan=structuredClone(combined);orphan[0].repasoBridge=['unknown'];
  assert.throws(()=>traceCellRoute({route,play,rows:orphan}),/orphan assessment/);
  const profiles=r=>tracePlayProfiles(r,p=>read('play-current/'+p));
  const observed=profiles(route);
  for(const mutate of [r=>delete r.profiles,r=>r.profiles.reverse(),
   r=>r.profiles[0].checkout='0'.repeat(40),r=>r.profiles[0].report.sha256='0'.repeat(64),
   r=>r.profiles[0].report.uni=[]]){
   const altered=structuredClone(route);mutate(altered);assert.throws(()=>profiles(altered));
  }
  assert.deepEqual(observed.map(p=>p.same_component),[true,false]);
  assert.ok(observed.every(p=>p.status==='REVIEW'&&!p.same_plan&&p.new_pass===0));
  assert.throws(()=>tracePlayProfiles(route,p=>p==='src/routes/index.tsx'?'':read('play-current/'+p)),/dispatch drift/);
  const staleRoute=structuredClone(route);
  staleRoute.checkout='5566cdf1a7d753e06b17ffa113208b034b092af0';
  for(const profile of staleRoute.profiles)profile.checkout=staleRoute.checkout;
  assert.throws(()=>profiles(staleRoute),/validator revision drift/);
  report.play_profiles=observed;
  console.log('ADM_PLAY_PROFILE_TRACE '+JSON.stringify(observed));
  report.current_route=coverage;
  console.log('ADM_CURRENT_ROUTE '+JSON.stringify({checkout:route.checkout,games:coverage.game_count,
   assessment:coverage.forward.length,objectives:coverage.reverse.map(c=>({id:c.id,study:c.study,exam:c.exam,
    guided:c.guided.length,transfer:c.transfer.length})),status:coverage.status,new_pass:0}));
  writeFileSync(destination, JSON.stringify(report, null, 2) + '\n');
  console.log('CE03 G screen: ' + records.map(record => record.id + ' ' +
    Object.values(record.comparison).reduce((sum, group) => sum + group.pairs_per_direction, 0) +
    ' pairs per direction').join('; '));
} else {
  throw Error('usage: --export-play fingerprints.json | --compare fingerprints.json report.json');
}
