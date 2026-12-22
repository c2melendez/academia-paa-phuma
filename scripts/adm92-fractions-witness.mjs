// The historical diversity screen compares stimuli, not response options.
// Reconstruct its exact input only for the ten reviewed equivalence rows.
// Never replace the actual teacher bundle or reuse the old response review.
import assert from 'node:assert/strict';
import {fractionsR208Candidates} from '../data/fractionsR208Candidates.js';
import {digest} from '../qa/certification/incremental-index.mjs';
import {compareFields} from './adm-operations-c09-current.mjs';
import {fingerprintVisible} from './adm-r140-bilateral-g.mjs';

export function verifyFractionDelta(rows,current,receipt){
 assert.equal(digest(rows),'a127bb5b73013d2a3eb241a9c34fc4be2b8290baf9385ee8ecc332bb8a8af219','unexpected teacher inventory');
 const base=new Map(fractionsR208Candidates.filter(q=>q.familyId==='r208-equivalencia').map(q=>[q.id,q]));
 assert.equal(base.size,10);
 const targets=[...current.values()].map(q=>({id:q.id,fields:[fingerprintVisible(q.prompt)]}));
 assert.equal(targets.length,41);
 let compared=0;
 const historical=rows.map(row=>{
  const prior=base.get(row.id);
  if(!prior)return row;
  base.delete(row.id);
  assert.deepEqual([row.candidate_only,row.role,row.subtopic,row.prompt,row.correct,row.explanation],
   [true,'estudio','Fracciones',prior.prompt,prior.correct,prior.explanation]);
  assert.equal(row.options[row.correct],prior.options[prior.correct]);
  const peer={id:row.id,fields:[fingerprintVisible(row.prompt)]};
  for(const target of targets){
   assert.equal(compareFields(target,peer),null,row.id);
   assert.equal(compareFields(peer,target),null,target.id);
   compared++;
  }
  return {...row,hash:digest(prior),options:prior.options,optionExplanations:prior.optionExplanations};
 });
 assert.equal(base.size,0);
 assert.equal(compared,410);
 assert.equal(digest(historical),receipt.teacher,'historical inventory drift');
 console.log('ADM92_FR_EQUIVALENCE',compared,'pairs, both directions, new_pass=0');
 return historical;
}
