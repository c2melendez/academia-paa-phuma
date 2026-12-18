import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {fractionsR208Candidates as cohort} from '../data/fractionsR208Candidates.js';
import {digest} from '../qa/certification/incremental-index.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const lineage=read('../qa/certification/evidence/ADM-R208-FV1-fractions-visible-form-successors.json');
const anchors=read('../qa/certification/evidence/ADM-arithmetic-review-anchors.json');
const pins=Object.assign({},...anchors.plans.Fracciones.groups.map(g=>g.review_hashes));
const familyHash=pairs=>digest(pairs);

export function checkLineage(rows,ev){
 const byId=new Map(rows.map(q=>[q.id,q]));
 const changed=new Set();
 for(const [family,f] of Object.entries(ev.families)){
  const fam=rows.filter(q=>q.familyId===family);
  assert.equal(f.items.length,10,family);
  assert.deepEqual(f.items.map(i=>i.id),fam.map(q=>q.id),'lineage order '+family);
  // Las huellas anteriores reconstruyen exactamente la huella anclada de la familia.
  assert.equal(familyHash(f.items.map(i=>[i.id,i.predecessor_hash])),pins[family],'predecessor not anchored '+family);
  assert.equal(f.predecessor_review_hash,pins[family],'predecessor pin '+family);
  for(const i of f.items){
   const q=byId.get(i.id);assert.ok(q,'missing '+i.id);
   assert.equal(digest(q),i.successor_hash,'successor drift '+i.id);
   assert.equal(i.changed,i.predecessor_hash!==i.successor_hash,'changed flag '+i.id);
   if(i.changed)changed.add(i.id);
  }
  assert.equal(familyHash(fam.map(q=>[q.id,digest(q)])),f.successor_review_hash,'successor family '+family);
 }
 // Las familias sin sucesor conservan la huella anclada.
 for(const [family,pin] of Object.entries(pins)){
  if(ev.families[family])continue;
  const fam=rows.filter(q=>q.familyId===family);
  assert.equal(familyHash(fam.map(q=>[q.id,digest(q)])),pin,'untouched family drift '+family);
 }
 return changed;
}

test('R208-FV1: 16 ID modificados con huellas ancladas; 134 intactos',()=>{
 assert.equal(cohort.length,150);
 assert.equal(lineage.new_pass,0);assert.equal(lineage.authority,'REVIEW_ONLY_NO_ADMISSION');
 assert.equal(Object.keys(pins).length,15);
 const changed=checkLineage(cohort,lineage);
 const expected=[...[1,2,4,5,7,8].map(k=>'adm-r208-fracciones-basico-2-'+k),
  ...[0,1,2,3,4,5,6,7,8,9].map(k=>'adm-r208-fracciones-basico-4-'+k)];
 assert.deepEqual([...changed].sort(),expected.sort());
 const intact=cohort.filter(q=>!changed.has(q.id));
 assert.equal(intact.length,134);
 assert.ok(cohort.every(q=>q.candidateOnly===true&&q.reviewStatus==='REVIEW'));
 console.log('ADM_R208_FV1_LINEAGE '+JSON.stringify({changed:changed.size,intact:intact.length,families_pinned:15,new_pass:0}));
});

test('R208-FV1: rechaza deriva de un ID intacto, de un sucesor o de una huella anterior',()=>{
 const intact=cohort.findIndex(q=>q.familyId==='r208-producto');
 const a=structuredClone(cohort);a[intact].prompt+=' ';
 assert.throws(()=>checkLineage(a,lineage),/untouched family drift/);
 const keep=cohort.findIndex(q=>q.id==='adm-r208-fracciones-basico-2-0');
 const b=structuredClone(cohort);b[keep].prompt+=' ';
 assert.throws(()=>checkLineage(b,lineage),/successor drift/);
 const succ=cohort.findIndex(q=>q.id==='adm-r208-fracciones-basico-4-4');
 const c=structuredClone(cohort);c[succ].options=[...c[succ].options].reverse();
 assert.throws(()=>checkLineage(c,lineage),/successor drift/);
 const ev=structuredClone(lineage);ev.families['r208-comparacion'].items[0].predecessor_hash='0'.repeat(64);
 assert.throws(()=>checkLineage(cohort,ev),/predecessor not anchored/);
 const ev2=structuredClone(lineage);ev2.families['r208-simplificacion'].items[0].changed=true;
 assert.throws(()=>checkLineage(cohort,ev2),/changed flag/);
});
