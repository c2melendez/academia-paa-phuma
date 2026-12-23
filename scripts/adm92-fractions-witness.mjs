// The historical diversity screen compares stimuli, not response options.
// Verify the 28 short forms before reconstructing the prior 100-row projection.
// Never replace the actual teacher bundle or reuse the old response review.
import assert from 'node:assert/strict';
import {fractionsR208Candidates} from '../data/fractionsR208Candidates.js';
import {digest} from '../qa/certification/incremental-index.mjs';
import {compareFields} from './adm-operations-c09-current.mjs';
import {fingerprintVisible} from './adm-r140-bilateral-g.mjs';

import {reviewedStudy} from '../qa/certification/fractions-r208-teacher.mjs';
import {studyProjection} from '../qa/certification/fractions-r208-dossiers.mjs';
import {readNativeAdmissionSegment} from '../qa/certification/native-admission-segment-current.mjs';

export function verifyFractionDelta(input,current,receipt){
 const segment=readNativeAdmissionSegment('MATEMATICAS-01-FRACCIONES','estudio');
 const short=segment.records.slice(100,128);
 assert.equal(digest(short),'d0de8b1fda9ecb03c505e4c1182ffb1307d1a5eac2aa0d73a3ddec4c9a66ffad');
 const pending=new Map(short.map(r=>[r.id,r.reviewed_content_hash]));
 const reviewed=new Map(studyProjection().map(q=>[q.id,q]));
 const originals=new Map(fractionsR208Candidates.map(q=>[q.id,q]));
 // Compare the real 22 successors before rebuilding the historical input.
 const finalBank=new Map(reviewedStudy(segment).map(q=>[q.id,q]));
 const last=new Set(segment.records.slice(128).map(r=>r.id));
 const restored=input.map(row=>{
  if(!last.has(row.id))return row;
  const q=finalBank.get(row.id),prior=originals.get(row.id);
  const visible=x=>[x.prompt,x.options,x.correct,x.explanation,x.optionExplanations];
  assert.deepEqual([row.hash,...visible(row)],[digest(q),...visible(q)],'unexpected teacher inventory');
  last.delete(row.id);
  return {...row,hash:digest(prior),prompt:prior.prompt,options:prior.options,correct:prior.correct,
   explanation:prior.explanation,optionExplanations:prior.optionExplanations??{}};
 });
 assert.equal(last.size,0,'unexpected teacher inventory');
 const rows=restored.map(row=>{
  if(!pending.has(row.id))return row;
  const q=reviewed.get(row.id),prior=originals.get(row.id);
  assert.equal(digest(q),pending.get(row.id));
  assert.deepEqual([row.hash,row.options,row.optionExplanations],
   [digest(q),q.options,q.optionExplanations],'unexpected teacher inventory');
  assert.equal(q.options[q.correct],prior.options[prior.correct]);
  pending.delete(row.id);
  return {...row,hash:digest(prior),options:prior.options,optionExplanations:prior.optionExplanations??{}};
 });
 assert.equal(pending.size,0,'unexpected teacher inventory');
 assert.equal(digest(rows),'a127bb5b73013d2a3eb241a9c34fc4be2b8290baf9385ee8ecc332bb8a8af219','unexpected teacher inventory');
 const base=new Map(fractionsR208Candidates.filter(q=>q.familyId==='r208-equivalencia').map(q=>[q.id,q]));
 assert.equal(base.size,10);
 const targets=[...current.values()].map(q=>({id:q.id,fields:[fingerprintVisible(q.prompt)]}));
 assert.equal(targets.length,41);
 let compared=0;
 for(const record of segment.records.slice(128)){
  const peer={id:record.id,fields:[fingerprintVisible(finalBank.get(record.id).prompt)]};
  for(const target of targets){
   assert.equal(compareFields(target,peer),null,peer.id);
   assert.equal(compareFields(peer,target),null,target.id);
   compared++;
  }
 }
 assert.equal(compared,902);
 console.log('ADM92_FR_FINAL',compared,'pairs, both directions, new_pass=0');
 compared=0;
 for(const record of short){
  const peer={id:record.id,fields:[fingerprintVisible(reviewed.get(record.id).prompt)]};
  for(const target of targets){
   assert.equal(compareFields(target,peer),null,peer.id);
   assert.equal(compareFields(peer,target),null,target.id);
   compared++;
  }
 }
 assert.equal(compared,1148);
 console.log('ADM92_FR_SHORT',compared,'pairs, both directions, new_pass=0');
 compared=0;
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
