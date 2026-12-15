import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reviewedVisualScope,visualDependencyMatches} from '../qa/certification/reading-visual-compatibility.mjs';
import {readHReceipt} from '../qa/certification/browser-h-receipts.mjs';
import {readDisciplinaryReview,readSuccessorReview} from '../qa/certification/disciplinary-adjudication.mjs';
import {readR128GH} from '../qa/certification/r128-gh-receipts.mjs';
import {prepareProportions} from '../qa/certification/proportions-r183-admission.mjs';
const read=p=>readFileSync(p);
const e=name=>JSON.parse(read('qa/certification/evidence/'+name+'.json'));
const gh=e('ADM-R143-R128-GH-individual'),r89=e('MAT-ARIT-01-R89-H'),r106=e('ADM-R106-disciplinary-individual'),r125=e('ADM-R125-R116-individual'),r183=e('ADM-R183-proportions-AGH-observed');
test('exact scoped visual successor preserves individual native receipts without changing historical data',()=>{
 for(const [scope,d] of [['R89',r89],['R106',r106],['R125',r125],['R143G',gh],['R143H',gh],['R183',r183]])assert.equal(reviewedVisualScope(scope,d,read),true,scope);
 assert.deepEqual(readR128GH().current,{G:true,H:true});
 assert.equal(readHReceipt().current,true);assert.equal(readDisciplinaryReview().current,true);assert.equal(readSuccessorReview().current,true);
 assert.equal(prepareProportions().new_pass,0);
});
test('compatibility fails closed for any new visual, forged historical identity, wrong scope or unrelated input',()=>{
 const changed=path=>p=>p===path?Buffer.concat([read(p),Buffer.from('\n// mutation')]):read(p);
 for(const p of ['data/visualBank.js','src/visualRenderer.js']){
  assert.equal(reviewedVisualScope('R143H',gh,changed(p)),false);
  assert.equal(readR128GH(gh,changed(p)).current.H,false);
 }
 const wrong=structuredClone(gh);wrong.records[0].canonical_hash='0'.repeat(64);
 assert.equal(reviewedVisualScope('R143G',wrong,read),false);
 assert.equal(readR128GH(wrong,read).current.G,false);
 assert.equal(visualDependencyMatches('UNKNOWN',gh,'src/visualRenderer.js',gh.H.dependencies['src/visualRenderer.js'],read),false);
 assert.equal(visualDependencyMatches('R143H',gh,'src/visualRenderer.js','0'.repeat(40),read),false);
 assert.equal(readR128GH(gh,changed('src/feedback.js')).current.H,false);
 assert.throws(()=>prepareProportions({read:changed('src/main.js')}),/stale dependency/);
 assert.throws(()=>prepareProportions({read:changed('qa/certification/reading-visual-compatibility.mjs')}),/stale dependency/);
});
