// STEM-05: reviewed, exact compatibility transition of the existing receipts.
// No historical hash rewriting, general path exclusion, new PASS or publication.
// The evidence is the native E1 witness, not an assertion that all future
// changes to a visual renderer are immaterial. Each consumer still checks all
// its other dependencies, individual identities, decisions and gates.
import {createHash} from 'node:crypto';
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const hashRows=rows=>createHash('sha256').update(JSON.stringify(rows.slice().sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0))).digest('hex');
const source='qa/certification/evidence/';
const visual={
 'data/visualBank.js':['0f4b1c711e9d25b943eba626554eb6e217634465','78d99b21c96e1ae9ee0841d34052b39c4b4ec2d7'],
 'src/visualRenderer.js':['b47c440b1d7dc6bafd227880f6260bc6a5fc9970','3b73df410809a2ec30312127abf65f3734f2f0f0']
};
const H=(id,h,r)=>[id,h,r.study_paths,r.exam_review_paths,r.checks];
const rules={
 R89:{path:source+'MAT-ARIT-01-R89-H.json',blob:'db2ffffe128e2f8362d704311e09be9850511683',paths:['src/visualRenderer.js'],check:d=>d.records.length===18&&hashRows(d.records.map(r=>[r.id,r.content_hash]))==='c11fdc2a340c34788237403875d56adb489434419b66940a0ee92e10cca338d9'},
 R106:{path:source+'ADM-R106-disciplinary-individual.json',blob:'d0f574adef36ab0c185895492a1d9f0fc15564aa',paths:['src/visualRenderer.js'],check:d=>d.records.length===32&&d.records.filter(r=>r.repair).map(r=>r.id).sort().join('|')==='spanish-editorial-avanzado-12|spanish-editorial-avanzado-13'&&hashRows(d.records.filter(r=>!r.repair).map(r=>[r.id,r.browser_content_hash]))==='53360a55e10c1bb2eb621abe6ae9667bd632b1efae22fb9a17cbb5899d06d56d'},
 R125:{path:source+'ADM-R125-R116-individual.json',blob:'4cb1014ba01d3ee457e3770695a91ad587eeadcf',paths:Object.keys(visual),check:d=>d.records.length===17&&hashRows(d.records.map(r=>H(r.id,r.content_hash,r.browser)))==='c7ab58b4ea0ea21ac87f96cbb1ccd4efbc0e8505a955a1a2481956d40605a1c0'},
 R143G:{path:source+'ADM-R143-R128-GH-individual.json',blob:'c77d5b6f63073971ae0dce0a09c3b9a300be0f55',paths:['data/visualBank.js'],check:d=>d.records.length===150&&d.records.every(r=>r.G.score===3&&!r.G.local_exact.length&&!r.G.bilateral_exact.length)},
 R143H:{path:source+'ADM-R143-R128-GH-individual.json',blob:'c77d5b6f63073971ae0dce0a09c3b9a300be0f55',paths:Object.keys(visual),check:d=>d.records.length===150&&hashRows(d.records.map(r=>H(r.id,r.browser_hash,r.H)))==='e4ce32b5519ebbbc744c1733a34ad297484ee793414bc20ab2f77c45e7c0eb60'},
 R183:{path:source+'ADM-R183-proportions-AGH-observed.json',blob:'9825a203b5a63031e8af2465a412bef1caf32c6e',paths:['src/visualRenderer.js'],check:d=>d.records.length===150&&hashRows(d.records.map(r=>[r.id,r.content_hash]))==='604d4fd25fc0014bba0485923efb97c9110176bd5dcdabcd25efbbd5ab61eb7b'&&hashRows(d.records.map(r=>[r.id,r.content_hash,r.browser.content_hash,r.browser.study_paths,r.browser.exam_review_paths,r.browser.checks]))==='6483b0d2eb8972a20225e5e4bdd9b14bb09e620b17c31ae115281579f29dc64c'},
 R146:{path:'qa/certification/verified-checks.json',blob:'3e0bb87b8ec0d3b0fd463cd81c8617bb8b6b1bc6',paths:[],select:d=>d.semantic_admissions,check:d=>d.records.length===150},
 R191:{path:source+'ADM-R191-proportions-publication.json',blob:'a518941a971c77f9b8cb8b5a997eea646852b8a5',paths:[],check:d=>d.records.length===150}
};
// Provenance of the reviewed transition, retained without copying historical
// ledgers. R140's G step succeeded before its later admission/build failure.
export const readingVisualWitness=Object.freeze({
 authority:'REVIEWED_SCOPED_DEPENDENCY_COMPATIBILITY_NO_NEW_PASS',
 target:'59b921dc68ad3c8f5cd5a7cd0498032fac28c4a6',
 tree:'77fb2043c2f95960f8b0b9ca72495800442ba047',
 R143G:{run:49132247757,job:151137835692,checkout:'bf7fe5708809ac8fd8ff1d6a8c72aa211f8651b2',ids:150},
 R143H_R125:{run:49132738529,artifact:16684038316,sha256:'32c869fde36f022c04e7a4617279cf21151cf370ce582c0b24c6a7a4ba406073',ids:167},
 R183:{run:49605048515,artifact:16910028478,sha256:'7fde8b4721ea1758a5cdd0e7b4f41e97abf1fd3fbd96ea2198b3af1881258570',ids:150},
 R89_R106:{run:49618046112,artifact:16918275283,sha256:'898cf3a9ec8277cbff86c37dbd06eff535b081c8f89caf2e8db2717561a3ac31',historical_matched:48,historical_review:2}
});
export function reviewedVisualScope(scope,data,read){
 try{
  if(!Object.hasOwn(rules,scope))return false;
  const r=rules[scope],raw=read(r.path);
  if(blob(raw)!==r.blob)return false;
  const stored=JSON.parse(raw);
  if(JSON.stringify(r.select?r.select(stored):stored)!==JSON.stringify(data))return false;
  return Object.entries(visual).every(([p,v])=>blob(read(p))===v[1])&&r.check(data);
 }catch{return false;}
}
export function visualDependencyMatches(scope,data,p,expected,read){
 try{
  const actual=blob(read(p));
  if(actual===expected)return true;
  const r=rules[scope],pair=visual[p];
  return !!r&&!!pair&&r.paths.includes(p)&&expected===pair[0]&&actual===pair[1]&&reviewedVisualScope(scope,data,read);
 }catch{return false;}
}
