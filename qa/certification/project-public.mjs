import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {publicExam,publicAdmissions} from './public-c09.mjs';
import {digest} from './incremental-index.mjs';
import {readNativeAdmissionSegment} from './native-admission-segment-current.mjs';
import {PUBLIC_PROFILE,validateTeacherBundle} from '../../src/revision-docente.js';

const data=path=>JSON.parse(readFileSync(new URL('./public/'+path+'.json',import.meta.url)));
export function catalog(contract){
 const map=new Map();
 for(const area of contract.areas)for(const q of area.subtopics){
  assert.ok(!map.has(q.subtopic)&&q.per_level>0&&q.per_level*contract.levels.length===q.total);
  assert.equal(q.reference_forms.reduce((a,b)=>a+b,0),q.per_level);
  map.set(q.subtopic,{...q,area:area.id});
 }
 assert.equal(map.size,90);
 assert.equal([...map.values()].reduce((n,q)=>n+q.total,0),contract.total);
 return map;
}

export function projectPublic(contract,prior,entries=data('index')){
 const quotas=catalog(contract),bank=[...prior.bank],rows=[...prior.bundle.rows],releases=[],admissions=[];
 const ids=new Set(bank.map(q=>q.id));
 validateTeacherBundle(prior.bundle);
 for(const entry of entries){
  const {scope,subtopic,objectives}=entry;
  assert.match(scope,/^[A-Z]+(?:-[A-Z0-9]+)+$/);
  const quota=quotas.get(subtopic);
  assert.ok(quota&&objectives.length&&new Set(objectives).size===objectives.length);
  const segment=readNativeAdmissionSegment(scope,'simulacro');
  assert.deepEqual([segment.activation,segment.full_exam_enabled,segment.criteria_revision],[false,false,'7.11']);
  const items=data(scope);
  for(const q of items){
   const {id,prompt,level,objective,options,correct,explanation,optionExplanations}=q;
   assert.deepEqual([q.area,q.topic,q.subtopic],[quota.area,quota.topic,subtopic]);
   assert.ok(!ids.has(id)&&!('criteria' in q)&&!('dossier' in q));
   ids.add(id);
   rows.push({id,hash:digest(q),subtopic,level,objective,prompt,options,correct,explanation,optionExplanations,
    role:'simulacro',review_status:'REVIEW_DOCENTE'});
  }
  const verified=publicExam(segment,items,rows,contract,objectives);
  if(scope==='MATEMATICAS-01-PORCENTAJES'){
   const bytes=readFileSync(new URL('./evidence/ADM-MATEMATICAS-01-PORCENTAJES-c09-pages-e1.json',import.meta.url));
   assert.equal(createHash('sha256').update(bytes).digest('hex'),'a67a053e41714857613b1aa76bbeeca6414736cbc30b672e8df11c9bd6216af2');
   const receipt=JSON.parse(bytes);
   assert.deepEqual(receipt.coverage.map(row=>row.objective),objectives);
   admissions.push(...publicAdmissions(segment,verified,receipt));
  }
  bank.push(...items);
  releases.push({subtopic,per_level:quota.per_level});
 }
 const bundle=validateTeacherBundle({...prior.bundle,profile:PUBLIC_PROFILE,releases,rows});
 return {bank,bundle,admissions};
}
