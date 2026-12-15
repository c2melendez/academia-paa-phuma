// Use the same isolated browser adapter for this exact cohort. No changes
// to the original harness or its recorded dependencies.
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {focusTransfer,verifyFocus} from '../qa/certification/cell-focus-transfer.mjs';
const p=focusTransfer();
verifyFocus(p);
const path='scripts/audit-cell-v111-distractor-browser.mjs';
const bytes=readFileSync(path);
assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),'81c90f1f003f7e9d259a60ebafb37ff848c96b88');
const source=bytes.toString().replace(/const pins=new Map\([\s\S]*?const p=projectCellTransferSuccessors\(\);/,
 "const p=JSON.parse(readFileSync(0,'utf8'));const pins=new Map(p.repairs.map(r=>[r.id,r.content_hash]));")
 .replace('assert.equal(ids.size,5)','assert.equal(ids.size,8)')
 .replaceAll('CELL_CURRENT_FIVE','CELL_FOCUS_EIGHT').replaceAll('five reviewed','eight reviewed')
 .replaceAll('v111-distractor','focus').replaceAll('V111_DISTRACTOR','FOCUS');
const temp='scripts/.focus-'+process.pid+'.mjs';
writeFileSync(temp,source,{flag:'wx'});
try{execFileSync(process.execPath,[temp],{input:JSON.stringify(p),stdio:['pipe','inherit','inherit']});}
finally{unlinkSync(temp)}
