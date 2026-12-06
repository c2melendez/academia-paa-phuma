import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recoverCellLocalSuccessor} from '../qa/certification/cell-study-local-evidence.mjs';
test('R239 recover 035 exact A-F and four H paths, no G transfer',()=>{
 const d=recoverCellLocalSuccessor();assert.deepEqual(d.pending,['G']);assert.equal(d.new_pass,0);
 assert.throws(()=>recoverCellLocalSuccessor({reader:path=>path.endsWith('ADM-cell-local-successor-executed.json')?Buffer.concat([readFileSync(path),Buffer.from(' ')]):readFileSync(path)}));
 console.log('ADM_CELL_R239_RECOVERED_035 '+JSON.stringify({id:d.id,content_hash:d.content_hash,pending:d.pending,new_pass:0}));
});
