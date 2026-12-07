// One logical native ledger: immutable historical root + append-only scoped
// segments. Segments are not duplicate ledgers; each contains only new decisions.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../../',import.meta.url);
const defaultRead=p=>readFileSync(new URL(p,root));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export function readNativeAdmissionSegment(scope,role,read=defaultRead){
 if(typeof scope!=='string'||!/^[A-Z]+(?:-[A-Z0-9]+)+$/.test(scope)||!['estudio','simulacro'].includes(role))throw Error('Invalid segment scope');
 const a=JSON.parse(read('qa/certification/evidence/ADM-'+scope+'-'+role+'-native-admissions.json'));
 if(a.scope!==scope||a.repository!=='c2melendez/academia-paa-phuma'||a.base_ledger?.path!=='qa/certification/verified-checks.json'||blob(read(a.base_ledger.path))!==a.base_ledger.git_blob||!Array.isArray(a.records)||a.records.some(r=>!r||typeof r.id!=='string'||!r.id.trim()||r.bank_role!==role)||new Set(a.records.map(r=>r.id)).size!==a.records.length)throw Error('Invalid native segment or historical base');
 // Validate the record identity using the native field, not a coerced hash.
 for(const r of a.records){
  const fields=['reviewed_visible_hash','reviewed_content_hash'].filter(k=>Object.hasOwn(r,k));
  if(fields.length!==1||typeof r[fields[0]]!=='string'||!/^[a-f0-9]{64}$/.test(r[fields[0]])||
     r.oracle_status!=='VERIFIED'||!['ACTIVATION_APPROVED_PENDING_PUBLICATION','ADJUDICATION_ACCEPTED_PENDING_CURRENT_PAIR_PUBLICATION'].includes(r.decision))
   throw Error('Invalid native segment record evidence');
 }
 const base=JSON.parse(read(a.base_ledger.path));
 const old=new Set((base.semantic_admissions?.records??[]).map(r=>r.id));
 if(a.records.some(r=>old.has(r.id)))throw Error('Duplicate native admission across segments');
 return a;
}
