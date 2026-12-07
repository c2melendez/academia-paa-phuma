import test from 'node:test';
import assert from 'node:assert/strict';
import {projectCellUniLocalRepair,heldIds} from '../qa/certification/cell-uni-local-repair.mjs';
import {projectCellCompositionRepair} from '../qa/certification/cell-study-composition-repair.mjs';
import {digest} from '../qa/certification/incremental-index.mjs';
test('UNI repairs the exact basic Study conflict, retains all exam identities and fails closed on stale input',()=>{
 const old=projectCellCompositionRepair(),p=projectCellUniLocalRepair(),by=new Map(old.rows.map(q=>[q.id,q]));
 assert.deepEqual(p.summary,{study:150,exam:18,changed:1,unchanged_study:149,unchanged_exam:18,new_pass:0});
 assert.deepEqual(p.held.map(q=>q.id).sort(),[...heldIds].sort());
 assert.equal(p.publication_authorized,false);
 const changed=p.rows.filter(q=>digest(q)!==digest(by.get(q.id)));assert.equal(changed.length,1);
 const q=changed[0];assert.equal(q.id,'adm-estudio-celula-basico-023');assert.equal(q.correct,by.get(q.id).correct);
 assert.equal(q.options[q.correct],'Modificar químicamente una proteína que ya se ha fabricado');
 assert.equal(Object.keys(q.optionExplanations).length,4);
 assert.deepEqual(p.changes[0].invalidated,[...'ABCDEFGH']);
 assert.ok(p.rows.filter(q=>q.bankRole==='simulacro').every(q=>digest(q)===digest(by.get(q.id))));
 const stale=structuredClone(old);stale.rows.find(q=>q.bankRole==='simulacro').prompt+=' cambio';
 assert.throws(()=>projectCellUniLocalRepair({projection:stale}),/stale successor identity/);
});
