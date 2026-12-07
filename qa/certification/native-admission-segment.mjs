// One logical native ledger: immutable historical root + append-only scoped
// segments. Segments are not duplicate ledgers; each contains only new decisions.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../../',import.meta.url);
const defaultRead=p=>readFileSync(new URL(p,root));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export function readNativeAdmissionSegment(scope,role,read=defaultRead){
 if(!/^[A-Z]+(?:-[A-Z0-9]+)+$/.test(scope)||!['estudio','simulacro'].includes(role))throw Error('Invalid segment scope');
 const a=JSON.parse(read('qa/certification/evidence/ADM-'+scope+'-'+role+'-native-admissions.json'));
 if(a.scope!==scope||a.repository!=='c2melendez/academia-paa-phuma'||a.base_ledger?.path!=='qa/certification/verified-checks.json'||blob(read(a.base_ledger.path))!==a.base_ledger.git_blob||!Array.isArray(a.records)||new Set(a.records.map(r=>r.id)).size!==a.records.length||a.records.some(r=>r.bank_role!==role))throw Error('Invalid native segment or historical base');
 const base=JSON.parse(read(a.base_ledger.path));
 const old=new Set((base.semantic_admissions?.records??[]).map(r=>r.id));
 if(a.records.some(r=>old.has(r.id)))throw Error('Duplicate native admission across segments');
 return a;
}
