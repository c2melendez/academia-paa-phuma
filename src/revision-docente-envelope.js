// Browser-side decryption. Private key and decoded questions never leave memory.
const schema='ADM_TEACHER_ENVELOPE_1';
const sha=/^[a-f0-9]{40}$/;
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export async function openTeacherEnvelope(envelope,pem,expectedCheckout){
 if(!sha.test(expectedCheckout)||envelope?.schema!==schema||envelope.checkout!==expectedCheckout||envelope.algorithm!=='RSA-OAEP-3072/SHA-256+AES-256-GCM'||Object.keys(envelope).sort().join(',')!=='algorithm,checkout,ciphertext,iv,schema,wrapped_key')throw Error('Paquete o revisión incorrectos.');
 if(typeof pem!=='string'||pem.length>12000||!/^-----BEGIN PRIVATE KEY-----[\s\S]+-----END PRIVATE KEY-----\s*$/.test(pem))throw Error('Se requiere la clave privada PEM de apertura docente.');
 const keyBytes=bytes(pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,''));
 const iv=bytes(envelope.iv),wrapped=bytes(envelope.wrapped_key),ciphertext=bytes(envelope.ciphertext);
 if(iv.length!==12||wrapped.length!==384||ciphertext.length<17||ciphertext.length>10000000)throw Error('Sobre cifrado inválido.');
 const rsa=await crypto.subtle.importKey('pkcs8',keyBytes,{name:'RSA-OAEP',hash:'SHA-256'},false,['decrypt']);
 const raw=await crypto.subtle.decrypt({name:'RSA-OAEP'},rsa,wrapped);
 const aes=await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['decrypt']);
 const decoded=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(schema+':'+expectedCheckout),tagLength:128},aes,ciphertext);
 const bundle=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decoded));
 if(bundle.checkout!==expectedCheckout)throw Error('Revisión interna incorrecta.');
 return bundle;
}
