import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {energyTransfer} from '../qa/certification/cell-energy-transfer.mjs';

const p=energyTransfer();
const expected=['67f04f6f49350f863df8e7b9949c352f2db38cc8165a412602e1e77c64d141b9',
 'e0c53e393aff19139f51420a56f4a0cc0e571adc562ffb49b923f6017ff889f6',
 '2a112b6b8300f8d47fc23e4e9a3e1bc3745c4a044313073aa5e25b3f92b8a21d'];
assert.deepEqual(p.repairs.map(r=>r.content_hash),expected);
// Resolve from visible evidence first. No generator answer keys in the resolver.
function resolve({prompt,options}){
 const values=prompt.match(/\d+/g)?.map(Number);
 if(prompt.includes('raíz')){
  const [o,a,t,b]=values;
  assert.deepEqual(values,[6,18,2,11]);
  return options.findIndex(x=>x.includes(b*o>t*a?'menor':'mayor'));
 }
 if(prompt.includes('azúcares')){
  const [light,dark]=values;
  assert.deepEqual(values,[14,2]);
  return options.findIndex(x=>x.includes((light-dark)+' unidades adicionales'));
 }
 assert.ok(prompt.includes('se detectan mitocondrias')&&prompt.includes('registro del músculo se perdió'));
 return options.findIndex(x=>x.includes('faltan datos para comparar'));
}
for(const r of p.repairs){
 const q=p.rows.find(x=>x.id===r.id);
 assert.equal(resolve(q),q.correct);
 assert.equal(resolve({...q,options:q.options.toReversed()}),3-q.correct);
}
// The original five-item runner is part of a signed historical dependency set.
// Supply a separate data snapshot and keep its UI and response assertions intact.
const path='scripts/audit-cell-v111-distractor-browser.mjs';
const bytes=readFileSync(path);
assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),'81c90f1f003f7e9d259a60ebafb37ff848c96b88');
const source=bytes.toString().replace(/const pins=new Map\([\s\S]*?const p=projectCellTransferSuccessors\(\);/,
 "const p=JSON.parse(readFileSync(0,'utf8'));const pins=new Map(p.repairs.map(r=>[r.id,r.content_hash]));")
 .replace('assert.equal(ids.size,5)','assert.equal(ids.size,3)')
 .replaceAll('CELL_CURRENT_FIVE','CELL_ENERGY_THREE').replaceAll('five reviewed','three reviewed')
 .replaceAll('v111-distractor','energy').replaceAll('V111_DISTRACTOR','ENERGY');
const temp='scripts/.energy-'+process.pid+'.mjs';
writeFileSync(temp,source,{flag:'wx'});
try{execFileSync(process.execPath,[temp],{input:JSON.stringify(p),stdio:['pipe','inherit','inherit']});}
finally{unlinkSync(temp)}
