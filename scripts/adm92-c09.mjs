import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest} from '../qa/certification/incremental-index.mjs';
import {notation} from '../src/notation.mjs';

function mathSignal(q){
  function scan(x){
    if(typeof x==='string'){
      const parts=notation(x);
      assert.equal(parts.map(p=>p.raw).join(''),x,q.id);
      return parts.some(p=>p.math);
    }
    return !!x&&typeof x==='object'&&Object.values(x).map(scan).some(Boolean);
  }
  return scan([q.prompt,q.explanation,q.formula,q.assertions,q.assertionExplanations,q.steps,
    q.options,q.optionExplanations,q.stepOptionExplanations,q.feedbackConcept,q.causalFeedback]);
}
const byId=([a],[b])=>a<b?-1:a>b?1:0;
const pair=JSON.parse(readFileSync(new URL('../qa/certification/adm92-c09.json',import.meta.url)));
const view=q=>[q.prompt,q.options,q.correct,q.explanation,q.optionExplanations??{}];
export function reconcile(items,bundle){
  const rows=new Map(bundle.rows.map(r=>[r.id,r]));
  assert.equal(rows.size,bundle.rows.length);
  const live=new Map(items.map(q=>[q.id,q]));
  assert.equal(items.length,516);
  assert.equal(live.size,516);
  const variants=[];
  for(const [topic,spec] of Object.entries(pair.topics)){
    for(const role of ['estudio','simulacro']){
      const index=[],families=[],math=[], coverage={};
      for(const q of items){
        if(q.subtopic!==topic || (q.bankRole==='simulacro'?'simulacro':'estudio')!==role) continue;
        const t=rows.get(q.id);
        assert.deepEqual([t.subtopic,t.role,t.level],[topic,role,q.level]);
        if(digest(view(t))!==digest(view(q))) variants.push(t);
        const obj=topic==='Proporciones' && role==='estudio'?pair.proportions_study[q.familyId]:q.objective;
        assert(spec.objectives[obj]?.lessons.length && spec.objectives[obj].transfer_positions.length);
        coverage[obj]=(coverage[obj]??0)+1;
        families.push([q.id,q.familyId??q.operation,q.level,[obj]]);
        if(mathSignal(q))math.push(q.id);
        index.push([q.id,digest(q),q.level,[obj]]);
      }
      assert.deepEqual(Object.keys(coverage).sort(),Object.keys(spec.objectives).sort());
      assert.deepEqual({size:index.length,index:digest(index.sort(byId)),coverage,
        family_level_index:digest(families.sort(byId)),math_ids:digest(math.sort())},spec.banks[role]);
    }
  }
  // Review-only successors cannot inherit the admitted version's evidence.
  const delta=variants.map(t=>[t.id,digest(view(t))]).sort(([a],[b])=>a<b?-1:1);
  assert.equal(digest(delta),'b8e03ef460061d9dbe7a3ed6702bcc6dc6ad734ef79efb5a8b9ce2bc4dbaccf1');
  for(const t of variants)t.adm92_review_variant=true;
  const cell=live.get('adm-estudio-celula-intermedio-031');
  const [,oxygen,atp,treatedOxygen,treatedAtp]=cell.prompt.match(/consume (\d+) unidades de oxígeno y produce (\d+) de ATP.*consume (\d+) y produce (\d+)/u).map(Number);
  assert((oxygen-treatedOxygen)*atp>(atp-treatedAtp)*oxygen);
  assert(!notation(cell.prompt).some(p=>p.math));
  assert.match(cell.options[cell.correct],/ATP disminuye en una proporción menor/);
  assert.deepEqual(notation(cell.explanation).filter(p=>p.math).map(p=>p.raw),['4/6','7/18']);
  const loom=live.get('adm-simulacro-proporciones-avanzado-rendimiento-meta');
  // The unknown is the number of looms. The five-day deadline is fixed.
  const [,goal,days,stock,rate]=loom.prompt.match(/entregar (\d+) metros de tela en (\d+) días.*tiene (\d+) metros.*telar produce (\d+) metros por día/u).map(Number);
  assert.match(loom.prompt,/cuántos telares como mínimo/);
  assert(!notation(loom.prompt).some(p=>p.math));
  const n=Math.ceil((goal-stock)/(rate*days));
  assert.equal(Number(loom.options[loom.correct]),n);
  assert(stock+(n-1)*rate*days<goal && stock+n*rate*days>=goal);
  assert.deepEqual(notation(loom.explanation).filter(p=>p.math).map(p=>p.raw),['1800 − 300','50 × 5','1500 ÷ 250']);
  console.log('ADM92_C09_PAA', {live:live.size,variants:variants.length,new_pass:0});
}

// Only the private PR check reads the paired checkout. Never execute peer code.
export function verifyPlay(root){
  const read=path=>JSON.parse(readFileSync(root+'/'+path));
  assert.deepEqual(read('qa/certification/adm92-c09.json'),pair);
  const {fronts}=read('qa/certification/rdg/continuity-v242.json');
  for(const [name,spec] of Object.entries(pair.topics)){
    const matches=fronts.filter(f=>f.scope.subtopic===name);
    assert.equal(matches.length,1);
    const [front]=matches;
    assert.equal(front.c09,'PASS');
    assert.equal(front.rdg_status,'RDG_READY');
    assert.equal(digest(front.c09_integral_receipt),spec.receipt_sha256);
  }
  console.log('ADM92_PAIRED_RECEIPTS',Object.keys(pair.topics),{new_pass:0});
}

// Incremental C09 revalidation: identity changes only where a version was
// explicitly adjudicated. The earlier nine indices stay immutable.
export function revalidateVersions(previous,next,changed){
 const prior=new Map(previous.map(q=>[q.id,q])),remaining=new Set(changed.keys());
 assert.equal(prior.size,516);
 assert.equal(next.length,516);
 const indices={};
 for(const [topic,spec] of Object.entries(pair.topics)){
  for(const role of ['estudio','simulacro']){
   const before=[],after=[],families=[],coverage={},math=[];
   for(const q of next.filter(r=>r.subtopic===topic&&(r.bankRole??'estudio')===role)){
     const base=prior.get(q.id);
     assert(prior.delete(q.id));
     const objective=topic==='Proporciones'&&role==='estudio'?pair.proportions_study[q.familyId]:q.objective;
     const route=spec.objectives[objective];
     assert(route.lessons.length&&route.transfer_positions.length);
     for(const k of ['area','topic','subtopic','level','bankRole','familyId','objective'])assert.equal(q[k],base[k]);
     if(remaining.delete(q.id)){
       const {admission}=changed.get(q.id);
       assert.equal(admission.prior_hash,digest(base));
       assert.equal(admission.content_hash,digest(q));
       assert.equal(admission.semantic_status,'PASS_SEMANTIC');
       assert.equal(admission.oracle_status,'VERIFIED');
       const link=admission.criteria.A.evidence[0];
       assert.deepEqual(link.transfer,route.transfer_positions);
       assert(route.lessons.includes(link.lesson)||(objective==='CE-03'&&['CE-A4','CE-R2-APP-6'].includes(link.lesson)
          &&Object.values(spec.objectives).some(v=>v.lessons.includes(link.lesson))));
     }else assert.equal(digest(base),digest(q));
     before.push([q.id,digest(base),q.level,[objective]]);
     after.push([q.id,digest(q),q.level,[objective]]);
     families.push([q.id,q.familyId??q.operation,q.level,[objective]]);
     coverage[objective]=(coverage[objective]??0)+1;
     if(mathSignal(q))math.push(q.id);
   }
   const original=spec.banks[role];
   assert.equal(before.length,original.size);
   assert.equal(digest(before.sort(byId)),original.index);
   assert.equal(digest(families.sort(byId)),original.family_level_index);
   assert.deepEqual(coverage,original.coverage);
   indices[topic+'/'+role]={count:after.length,index:digest(after.sort(byId)),math_ids:digest(math.sort()),
    family_level_index:original.family_level_index,prior:original.index,receipt:spec.receipt_sha256};
  }
 }
 assert.equal(prior.size+remaining.size,0);
 return indices;
}
