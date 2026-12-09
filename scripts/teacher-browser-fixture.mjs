// Ephemeral test key only. Never use production key or write plaintext into the served tree.
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {writeFileSync,readFileSync} from 'node:fs';
import {join,resolve,relative,isAbsolute} from 'node:path';
import {prepareTeacherBundle} from './export-revision-docente.mjs';
import {sealTeacherBundle} from './seal-revision-docente.mjs';
const root=resolve(process.argv[2]), privateFolder=resolve(process.argv[3]);
const rel=relative(root,privateFolder);
assert.ok(rel.startsWith('..')||isAbsolute(rel),'Private key must be outside served root');
const checkout=readFileSync(join(root,'revision-docente.txt'),'utf8').trim();
assert.equal(checkout,process.env.RELEASE_SHA);
const keys=generateKeyPairSync('rsa',{modulusLength:3072,publicKeyEncoding:{type:'spki',format:'pem'},privateKeyEncoding:{type:'pkcs8',format:'pem'}});
writeFileSync(join(root,'revision-docente-cifrada.json'),JSON.stringify(sealTeacherBundle({...prepareTeacherBundle(),checkout},keys.publicKey)));
writeFileSync(join(privateFolder,'ephemeral.pem'),keys.privateKey,{mode:0o600,flag:'wx'});
