import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {readNativeAdmissionSegment} from '../qa/certification/native-admission-segment-current.mjs';
import {publicFingerprints,verifyPublication,admitPrivateC09} from '../qa/certification/private-c09.mjs';

for(const name of ['Fracciones','Porcentajes']){
 const a=readNativeAdmissionSegment('MATEMATICAS-01-'+name.toUpperCase(),'simulacro');
 test(name+' public commitment binds all reserved identities',()=>{
  const hashes=publicFingerprints(name);
  assert.deepEqual(hashes,a.records.map(x=>x.reviewed_content_hash).sort());
  assert.equal(new Set(hashes).size,24);
  for(const edit of [s=>s.activation=true,s=>s.new_pass=24,s=>s.records.pop(),
   s=>s.records[0].reviewed_content_hash='a'.repeat(64),
   s=>s.records[0].dossier_sha256=s.records[1].dossier_sha256,
   s=>s.records[0].semantic_status='PASS_SEMANTIC']){
   const copy=structuredClone(a);
   edit(copy);
   assert.throws(()=>publicFingerprints(name,copy));
  }
 });
 test(name+' neither public commitments nor arbitrary private bytes grant admission',t=>{
  const dir=mkdtempSync(join(tmpdir(),'adm-c09-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const checkout='a'.repeat(40),hashes=publicFingerprints(name);
  writeFileSync(join(dir,'revision-docente.txt'),checkout);
  for(const data of [hashes.slice(1),hashes.reverse(),[...hashes,{correct:0}]]){
   writeFileSync(join(dir,name.toLowerCase()+'-simulacro-huellas.json'),JSON.stringify(data)+'\n');
   assert.throws(()=>verifyPublication(name,dir,checkout),/Public projection mismatch/);
  }
  assert.throws(()=>verifyPublication(name,dir,'b'.repeat(40)));
  for(const data of [hashes,a,{},'private sentinel']){
   assert.throws(()=>admitPrivateC09(name,Buffer.from(JSON.stringify(data)),{}),/Evidence drift/);
  }
 });
}
