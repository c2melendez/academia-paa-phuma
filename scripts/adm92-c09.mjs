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
  assert((6-2)*18>(18-11)*6);
  assert.match(cell.options[cell.correct],/ATP disminuye en una proporción menor/);
  assert.deepEqual(notation(cell.explanation).filter(p=>p.math).map(p=>p.raw),['4/6','7/18']);
  const loom=live.get('adm-simulacro-proporciones-avanzado-rendimiento-meta');
  const n=Math.ceil((1800-300)/(50*5));
  assert.equal(Number(loom.options[loom.correct]),n);
  assert(300+(n-1)*50*5<1800 && 300+n*50*5>=1800);
  assert(notation(loom.explanation).some(p=>p.math));
  console.log('ADM92_C09_PAA', {live:live.size,variants:variants.length,new_pass:0});
}
