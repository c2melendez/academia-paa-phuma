// Pages only: never write a plaintext teacher package to dist or log answers.
import assert from 'node:assert/strict';
import {createCipheriv,createPublicKey,publicEncrypt,randomBytes,constants} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {prepareTeacherBundle} from './export-revision-docente.mjs';
import {validateTeacherBundle} from '../src/revision-docente.js';
const schema='ADM_TEACHER_ENVELOPE_1';
export function sealTeacherBundle(bundle,pem){
 validateTeacherBundle(bundle);
 assert.match(bundle.checkout,/^[a-f0-9]{40}$/);
 const publicKey=createPublicKey(pem);
 assert.equal(publicKey.asymmetricKeyType,'rsa');
 assert.equal(publicKey.asymmetricKeyDetails.modulusLength,3072);
 const key=randomBytes(32),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
 cipher.setAAD(Buffer.from(schema+':'+bundle.checkout,'utf8'));
 const ciphertext=Buffer.concat([cipher.update(JSON.stringify(bundle),'utf8'),cipher.final(),cipher.getAuthTag()]);
 const wrapped=publicEncrypt({key:publicKey,padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},key);
 key.fill(0);
 return {schema,algorithm:'RSA-OAEP-3072/SHA-256+AES-256-GCM',checkout:bundle.checkout,iv:iv.toString('base64'),wrapped_key:wrapped.toString('base64'),ciphertext:ciphertext.toString('base64')};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const checkout=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 assert.equal(checkout,process.env.RELEASE_SHA);
 const publicPem=readFileSync(new URL('./revision-docente-public.pem',import.meta.url),'utf8');
 const bundle={...prepareTeacherBundle(),checkout};
 const envelope=sealTeacherBundle(bundle,publicPem);
 writeFileSync('dist/revision-docente-cifrada.json',JSON.stringify(envelope)+'\n',{flag:'wx'});
 console.log('ADM_TEACHER_ENCRYPTED '+JSON.stringify({checkout,rows:bundle.rows.length,algorithm:envelope.algorithm,publication_authorized:false,new_pass:0}));
}
