import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

// The owner adopted the v2.2 mandates on December 16. The pinned texts and
// the local operating contracts retain their original Git provenance.
// This witness validates the entry document. Technical migration requires its own evidence.
const PIN='671d1b7951f4e0ee26be3653940dba575722913c';
const ADM92='d1cd4bd1500211ed2c333061e5628bd54d902dfb';
const OLD_PIN='372cce2ff1d16cc8c06756ad954c654c74bf1dcf';
const ACTIVE_PIN='4b81f5c9c0b20b1fa1f68a5def30b14c11750cfe';
const LOCAL_PAA_READER='https://github.com/c2melendez/academia-paa-phuma/blob/68a90fe98960736c01f0f2c5b2c02536ee538f5f/PROMPT_EJECUTOR_REPOSITORIO.md';
const prompt=fileURLToPath(new URL('../PROMPT_EJECUTOR_REPOSITORIO.md',import.meta.url));
const required=new Map([
 ['sistema-maestro/stem/v2.2/PROMPT_MAESTRO.md',[PIN,2]],
 ['sistema-maestro/stem/v2.2/PROMPT_ADM.md',[ADM92,2]],
 ['sistema-maestro/stem/v2.2/PROMPT_UNI.md',[PIN,1]],
 ['sistema-maestro/stem/CORTE_2026-12-14.md',[PIN,1]],
 ['sistema-maestro/stem/pace.py',[ACTIVE_PIN,1]],
 ['sistema-maestro/stem/PROMPT_MAESTRO_STEM.md',[ACTIVE_PIN,1]],
 ['sistema-maestro/stem/PHUMA_PAIR_MASTER.md',[ACTIVE_PIN,1]],
]);

function authorityState(text){
 // Recognize old paths and non-SHA refs too, so an obsolete/moving alias
 // or extra contradictory occurrence cannot be hidden by the regexp.
 const refs=[...text.matchAll(/Academia_Play\/blob\/([^\s/)]+)\/(sistema-maestro\/stem\/(?:v2(?:\.2)?\/PROMPT_(?:MAESTRO|ADM|UNI)\.md|CORTE_2026-12-14\.md|pace\.py|PROMPT_MAESTRO_STEM\.md|PHUMA_PAIR_MASTER\.md))/g)]
  .map(([,pin,path])=>({pin,path}));
 const ownerDecision=text.startsWith('**Decisión del propietario del 16 de diciembre de 2026.** ADM v2.2 y STEM v2.2 son definitivas y vigentes.');
 const precedence=text.includes('Esta decisión prevalece sobre las menciones de candidatura y activación previa de los documentos fijados, incluida STEM §10.')&&
  !/CANDIDATO DE MIGRACIÓN|es candidata hasta §10|Hasta la activación expresa por ámbito/.test(text);
 const localAuthority=text.includes('El [ejecutor operativo fijado]('+LOCAL_PAA_READER+') conserva los mecanismos y contratos locales aplicables durante la migración técnica.');
 const technicalMigration=text.includes('La adaptación de lectores, esquemas y pines exige verificar compatibilidad, impacto y controles nativos antes de sustituir cada mecanismo.')&&
  text.includes('La vigencia normativa por sí sola no concede aceptación ni cambia condiciones de publicación.');
 const exactPins=refs.every(ref=>required.has(ref.path))&&[...required].every(([path,[pin,count]])=>{
  const matches=refs.filter(ref=>ref.path===path);
  return matches.length===count&&matches.every(ref=>ref.pin===pin);
 });
 const publication=['incluidos los ya cerrados','claves de respuesta y explicaciones',
  'Mantener el examen global deshabilitado','Conservar fuera de Pages los expedientes internos']
  .every(clause=>text.includes(clause))&&text.includes('GitHub Pages es el destino actual de despliegue ADM, no Render.')&&
  text.includes('también rige el ejecutor operativo fijado arriba y sus enmiendas')&&
  text.includes('CI nativa SUCCESS, Pages build/deploy SUCCESS y marcador exacto')&&
  text.includes('No disparar despliegues por edición documental aislada.');
 const vigence=text.includes('Aplicar VIGENCIA-STEM-001 con el mismo criterio de UNI y SCI')&&
  text.includes('Mantener enums/ledgers y gates nativos hasta migración técnica verificada')&&
  text.includes('Conservar cierres y recibos históricos; revalidar por impacto transitivo y no por SHA ajeno.');
 const valid=ownerDecision&&precedence&&localAuthority&&technicalMigration&&exactPins&&publication&&vigence;
 return {ownerDecision,precedence,localAuthority,technicalMigration,exactPins,publication,vigence,valid};
}

test('STEM ADM v2.2: la decisión vigente conserva pines y exige evidencia de migración técnica',()=>{
 const base='# Academia PAA + PHUMA — ejecutor autónomo v1.0 candidato\nLeer el contrato común PHUMA Pair v1.0 y verificar SHA remoto al continuar.\n';
 const current=readFileSync(prompt,'utf8');
 assert.equal(authorityState(base).valid,false,'la base observada no consume el pin integrado');
 assert.equal(authorityState(current.replace('ADM v2.2 y STEM v2.2','ADM v2.1 y STEM v2.1')).valid,false);
 assert.deepEqual(authorityState(current),{
  ownerDecision:true,precedence:true,localAuthority:true,technicalMigration:true,
  exactPins:true,publication:true,vigence:true,valid:true,
 });
});

test('STEM ADM v2.2: rechaza pines, precedencia, migración, publicación y vigencia incompatibles',()=>{
 const current=readFileSync(prompt,'utf8');
 const variants=[
  current.replace('incluidos los ya cerrados','solo los futuros'),
  current.replace('claves de respuesta y explicaciones','solo huellas'),
  current.replace('Mantener el examen global deshabilitado','Activar el examen'),
  current.replace('Conservar fuera de Pages los expedientes internos','Publicar expedientes'),
  current.replace(PIN,'0000000000000000000000000000000000000000'),
  current.replace(PIN,'main'),
  current.replace(ACTIVE_PIN,PIN),
  current.replace('blob/'+PIN+'/sistema-maestro/stem/v2.2/PROMPT_UNI.md','blob/'+OLD_PIN+'/sistema-maestro/stem/v2/PROMPT_UNI.md'),
  current.replace('blob/'+ADM92+'/sistema-maestro/stem/v2.2/PROMPT_ADM.md','blob/'+OLD_PIN+'/sistema-maestro/stem/v2.2/PROMPT_ADM.md'),
  current+'\nhttps://github.com/c2melendez/Academia_Play/blob/'+PIN+'/sistema-maestro/stem/pace.py',
  current+'\nhttps://github.com/c2melendez/Academia_Play/blob/main/sistema-maestro/stem/v2.2/PROMPT_ADM.md',
  current+'\nhttps://github.com/c2melendez/Academia_Play/blob/'+OLD_PIN+'/sistema-maestro/stem/v2/PROMPT_MAESTRO.md',
  current.replace('GitHub Pages es el destino actual de despliegue ADM, no Render.','Render es el destino actual de despliegue ADM.'),
  current.replace('también rige el ejecutor operativo fijado arriba y sus enmiendas','solo rige el candidato'),
  current.replace('CI nativa SUCCESS, Pages build/deploy SUCCESS y marcador exacto','Pages SUCCESS'),
  current.replace('No disparar despliegues por edición documental aislada.','Desplegar toda edición.'),
  current.replace('verificar compatibilidad, impacto y controles nativos','revisar los contratos'),
  current.replace('son definitivas y vigentes','siguen como candidatas'),
  current.replace('Esta decisión prevalece sobre las menciones de candidatura y activación previa de los documentos fijados, incluida STEM §10.','STEM §10 condiciona la vigencia.'),
  current+'\nLa versión ADM v2.2 es candidata hasta §10.',
  current.replace('La vigencia normativa por sí sola no concede aceptación ni cambia condiciones de publicación.','La vigencia normativa concede aceptación.'),
  current.replace('conserva los mecanismos y contratos locales aplicables durante la migración técnica','solo sirve como antecedente'),
  current.replace(LOCAL_PAA_READER,LOCAL_PAA_READER.replace(/blob\/[0-9a-f]{40}\//,'blob/main/')),
  current.replace(LOCAL_PAA_READER,LOCAL_PAA_READER.replace(/blob\/[0-9a-f]{40}\//,'blob/71596a4468e73032c478561c53f6c4614bd3234c/')),
  current.replace('Aplicar VIGENCIA-STEM-001 con el mismo criterio de UNI y SCI','Ignorar VIGENCIA-STEM-001'),
  current.replace('Mantener enums/ledgers y gates nativos hasta migración técnica verificada','Cambiar enums y gates de inmediato'),
  current.replace('Conservar cierres y recibos históricos; revalidar por impacto transitivo y no por SHA ajeno.','Reabrir por SHA nuevo.'),
 ];
 for(const [i,variant] of variants.entries()){
  assert.notEqual(variant,current,'mutante '+i+' no aplicado');
  const result=authorityState(variant);
  assert.equal(result.valid,false,'mutante '+i);
 }
});
