import {observedCellStudyPages} from './cell-study-cohort-recovery.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {reviewCurrentCellStudyLocalG} from './cell-study-local-g-review.mjs';
import {digest} from './incremental-index.mjs';
import {auditIdentities,eligibility} from '../../src/certification/identity.js';
import {assembleFreshStudy,measureFiveSessions} from '../../src/certification/freshExam.js';

// Specific decisions for the four published successors whose R243 text expired.
const published=new Map([
 ['basico-023','En Golgi se modifica una proteína ya sintetizada. La unión de azúcares discrimina modificación frente a síntesis y traslado.'],
 ['intermedio-001','La trayectoria de veinte células distingue volumen individual y proliferación. Los recuentos y el volumen medio permiten contrastar los dos grupos.'],
 ['intermedio-002','La recuperación conjunta de contracción y fuerza relaciona función celular y tisular sin cambios del recuento.'],
 ['avanzado-026','La igualdad de un aporte entre cultivos permite trasladar el valor reconstruido de A y hallar el sumando desconocido de B.']
]);
const prefix='adm-estudio-celula-';
// Keep the native selector and its history checks. Prioritize families with
// the most remaining items so that singleton families can span several forms.
export function balancedStudy(bank,scope,history=[],rng=Math.random){
 const available=eligibility(bank,history).eligible.filter(q=>q.area===scope.area&&q.topic===scope.topic&&q.subtopic===scope.subtopic&&q.level===scope.level&&!q.reusedBasic);
 const sizes=new Map();
 for(const q of available)sizes.set(q.familyId,(sizes.get(q.familyId)??0)+1);
 if(sizes.size<=10)return assembleFreshStudy(bank,scope,history,rng);
 const chosen=new Set([...sizes].sort((a,b)=>b[1]-a[1]).slice(0,10).map(([k])=>k));
 const seen=new Set(history);
 return assembleFreshStudy(bank.filter(q=>seen.has(q.id)||chosen.has(q.familyId)),scope,history,rng);
}

// Recheck the four historical identities against the native publisher.
 // A pending publication is independent of the remaining family work.
export function studyPublicationQueue(){
 const receipt=JSON.parse(readFileSync(new URL('./evidence/ADM-NATURALES-01-estudio-pages-receipt.json',import.meta.url)));
 const observe=observedCellStudyPages(receipt);
 return active=>{
  assert.equal(active.source,'EXACT_NATIVE_ADJUDICATION');
  assert.ok(receipt.rows.some(r=>r.id===active.id&&r.reviewed_content_hash===active.content_hash),'foreign Study receipt identity');
  const publication=observe(active);
  assert.deepEqual(active.publication,publication,'unverified Study publication');
  const next=publication?'PUBLICATION_OBSERVED':'RECONCILE_PUBLICATION';
  assert.equal(active.next,next,'inconsistent publication action');
  return next;
 };
}

export function reconcileFamilies({baseline,candidate,cohort,report,delta,history=reviewCurrentCellStudyLocalG()}){
 const publicationQueue=studyPublicationQueue();
 const current=new Map(candidate.rows.map(q=>[q.id,q]));
 const original=new Map(baseline.rows.map(q=>[q.id,digest(q)]));
 const old=new Map(history.records.map(q=>[q.id,q]));
 const repaired=new Map(candidate.repairs.map(q=>[q.id,q]));
 const five=new Map(report.material.records.map(q=>[q.id,q]));
 const screens=new Map(report.records.map(q=>[q.id,q]));
 assert.equal(old.size,150);assert.equal(repaired.size,3);assert.equal(five.size,5);
 assert.equal(current.size,168);assert.equal(original.size,168);
 assert.equal(auditIdentities(candidate.rows).distinctStimuli,168);
 for(const [id,q] of current){
  const r=repaired.get(id);
  if(r)assert.equal(r.predecessor_hash,original.get(id));
  assert.equal(digest(q),r?.content_hash??original.get(id),'unreviewed mutation '+id);
 }
 const sessions=[];
 const records=[];
 for(const level of ['basico','intermedio','avanzado']){
  const study=candidate.rows.filter(q=>q.bankRole==='estudio'&&q.level===level);
  const scope={area:'naturales',topic:'Biología',subtopic:'Célula',level};
  const before=measureFiveSessions(study,(bank,h)=>assembleFreshStudy(bank,scope,h,()=>.41));
  const m=measureFiveSessions(study,(bank,h)=>balancedStudy(bank,scope,h,()=>.41));
  assert.ok(m.complete&&m.distinct===50&&m.forms.length===5);
  for(const [index,ids] of m.forms.entries()){
   assert.equal(ids.length,10);
   assert.equal(new Set(ids.map(id=>current.get(id).familyId)).size,10);
   sessions.push({level,ids,prior_family_count:new Set(before.forms[index].map(id=>current.get(id).familyId)).size,fixture_only:true});
  }
 }
 assert.equal(new Set(sessions.flatMap(s=>s.ids)).size,150);
 const groups=Map.groupBy(candidate.rows.filter(q=>q.bankRole==='estudio'),q=>q.level+'/'+q.familyId);
 for(const members of groups.values()){
  for(const q of members){
   const {id}=q,hash=digest(q),prior=old.get(id),repair=repaired.get(id);
   const publishedNote=published.get(id.slice(prefix.length));
   const active=cohort.records.find(row=>row.id===id);
   assert.equal(active.content_hash,original.get(id));
   const family=history.families.find(f=>f.level===q.level&&f.family===q.familyId);
   assert.equal(q.objective,prior.objective);
   const screen=screens.get(id);
   assert.equal(screen.content_hash,original.get(id));
   const signal=delta.has(id)||(!repair&&(screen.decision!=='REVIEW_MATERIAL'||Object.values(screen.comparison).some(group=>group.matches.length)));
   let reason,source,next;
   if(repair){
    reason=repair.operation;source='ENERGY_SUCCESSOR';next='REVIEW_NEW_PAYLOAD';
   }else if(publishedNote){
    next=publicationQueue(active);
    reason=publishedNote;source=active.publication?'OBSERVED':active.source;
   }else if(five.has(id)){
    const reviewed=five.get(id);
    assert.equal(reviewed.content_hash,hash);
    reason=reviewed.criteria.G?.reason??'Revisar coincidencia';source='MATERIAL_FIVE';next=reviewed.next;
   }else{
    assert.equal(prior.family,q.familyId);
    assert.equal(prior.content_hash,hash,'stale local reason '+id);
    assert.deepEqual(active.pending,['G']);
    assert.ok(prior.afh_observed&&prior.reason.trim());
    reason=prior.reason;source=prior.local_decision;next='REVIEW_CROSS_MODE_MATERIAL';
   }
   records.push({id,content_hash:hash,level:q.level,objective:q.objective,family:q.familyId,
    scope:family?.scope??reason,reason,source,peers:members.filter(m=>m!==q).map(m=>({id:m.id,content_hash:digest(m)})),
    next:signal?'ADJUDICATE_IDENTITY_SIGNAL':next,semantic_status:'REVIEW',new_pass:0});
  }
 }
 assert.equal(records.length,150);assert.equal(new Set(records.map(q=>q.id)).size,150);
 const counts={};
 for(const row of records)counts[row.next]=(counts[row.next]??0)+1;
 return {records,counts,families:groups.size,sessions,fixture_only:true,publication_authorized:false,new_pass:0};
}
