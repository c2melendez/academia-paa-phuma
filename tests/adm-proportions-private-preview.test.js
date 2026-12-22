import test from 'node:test';
import assert from 'node:assert/strict';
import {privateRows} from '../scripts/adm-proportions-private-preview.mjs';
test('Private Proporciones preview rejects missing, malformed or unbound records without echoing private input',()=>{
 const row=JSON.stringify({item:{id:'TEST_PRIVATE',candidateOnly:true,semantic_status:'REVIEW'}});
 for(const s of ['TEST_PRIVATE',row,Array(24).fill(row).join('\n')]){
  assert.throws(()=>privateRows(s),e=>e instanceof Error&&!e.message.includes('TEST_PRIVATE'));
 }
});
