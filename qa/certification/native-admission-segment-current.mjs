// One logical native ledger: immutable historical root + append-only scoped
// segments. Segments are not duplicate ledgers; each contains only new decisions.
import {readFileSync} from 'node:fs';
const root=new URL('../../',import.meta.url);
const defaultRead=p=>readFileSync(new URL(p,root));
import {readNativeAdmissionSegment as readHistoricalSegment} from './native-admission-segment.mjs';
export function readNativeAdmissionSegment(scope,role,read=defaultRead){
 if(typeof scope!=='string'||!/^[A-Z]+(?:-[A-Z0-9]+)+$/.test(scope)||!['estudio','simulacro'].includes(role))throw Error('Invalid segment scope');
 const a=readHistoricalSegment(scope,role,read);
 if(a.records.some(r=>!r||typeof r.id!=='string'||!r.id.trim()))throw Error('Invalid native segment record ID');
 // Validate the record identity using the native field, not a coerced hash.
 for(const r of a.records){
  const fields=['reviewed_visible_hash','reviewed_content_hash'].filter(k=>Object.hasOwn(r,k));
  if(fields.length!==1||typeof r[fields[0]]!=='string'||!/^[a-f0-9]{64}$/.test(r[fields[0]])||
     r.oracle_status!=='VERIFIED'||!['ACTIVATION_APPROVED_PENDING_PUBLICATION','ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION'].includes(r.decision))
   throw Error('Invalid native segment record evidence');
 }
 return a;
}

/** Read-only validation of explicitly registered segment set, not a publication gate. */
export function observeNativeSegments(registry,read=defaultRead){
 if(!Array.isArray(registry)||!registry.length)throw Error('Invalid native segment registry');
 const scopes=new Set(),ids=new Set(),segments=[];
 for(const {scope,role} of registry){
  const key=JSON.stringify([scope,role]);
  if(scopes.has(key))throw Error('Duplicate native segment scope');
  scopes.add(key);
  const a=readNativeAdmissionSegment(scope,role,read);
  for(const row of a.records){
   if(ids.has(row.id))throw Error('Duplicate native admission across registered segments');
   ids.add(row.id);
  }
  segments.push({scope,role,records:a.records.length});
 }
 return {authority:'REGISTERED_SEGMENT_OBSERVATION_ONLY_NO_PASS_NO_REUSE',segments,distinct_ids:ids.size,new_pass:0};
}


// Advisory consumer: isolate malformed scopes and cross-scope collisions.
// The strict reader above remains available for callers requiring complete evidence.
export function observeNativeSegmentsIsolated(registry,read=defaultRead){
 if(!Array.isArray(registry)||!registry.length)throw Error('Invalid native segment registry');
 const keys=new Set(),owners=new Map(),rows=[];
 for(const {scope,role} of registry){
  const key=JSON.stringify([scope,role]);
  if(keys.has(key))throw Error('Duplicate native segment scope');
  keys.add(key);
  const row={scope,role,status:'UNKNOWN',records:null};
  rows.push(row);
  try{
   const segment=readNativeAdmissionSegment(scope,role,read);
   row.status='OBSERVED';row.records=segment.records.length;
   for(const record of segment.records){
    const list=owners.get(record.id)??[];
    list.push(row);owners.set(record.id,list);
   }
  }catch(error){
   row.reason='Native segment evidence unavailable or invalid';
  }
 }
 for(const list of owners.values())if(list.length>1)for(const row of list){
  row.status='UNKNOWN';row.records=null;row.reason='Cross-segment identity collision';
 }
 const complete=rows.every(row=>row.status==='OBSERVED');
 return {authority:'REGISTERED_SEGMENT_OBSERVATION_ONLY_NO_PASS_NO_REUSE',
  status:complete?'OBSERVED':'PARTIAL_UNKNOWN',scope_complete:complete,segments:rows,
  distinct_ids:complete?owners.size:null,
  observed_nonconflicting_records:rows.filter(row=>row.status==='OBSERVED').reduce((n,row)=>n+row.records,0),new_pass:0};
}
