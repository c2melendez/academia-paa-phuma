import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

// Migration witness only. The historical v2.1 assertions remain in Git;
// v2.2 pins refer to the reviewed PR #295 tree (same blobs in merged main).
// The active local reader and operational contracts are NOT promoted.
const PIN='ba4666a5089d04dafd6d1309e2ecab790452e775';
const OLD_PIN='372cce2ff1d16cc8c06756ad954c654c74bf1dcf';
const ACTIVE_PIN='4b81f5c9c0b20b1fa1f68a5def30b14c11750cfe';
const ACTIVE_PAA_READER='https://github.com/c2melendez/academia-paa-phuma/blob/68a90fe98960736c01f0f2c5b2c02536ee538f5f/PROMPT_EJECUTOR_REPOSITORIO.md';
const prompt=fileURLToPath(new URL('../PROMPT_EJECUTOR_REPOSITORIO.md',import.meta.url));
const required=new Map([
 ['sistema-maestro/stem/v2.2/PROMPT_MAESTRO.md',[PIN,2]],
 ['sistema-maestro/stem/v2.2/PROMPT_ADM.md',[PIN,2]],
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
 const candidate=text.startsWith('**CANDIDATO DE MIGRACIÓN — revisión coordinada STEM v2.2 / ADM v2.2.**');
 const nonActivation=text.includes('Esta rama prepara la sustitución, no activa mandatos.');
 const localAuthority=text.includes('Hasta la activación expresa por ámbito, aplica el [ejecutor operativo PAA y sus enmiendas vigentes]('+ACTIVE_PAA_READER+').');
 const receipt=text.includes('contratos, consumidores, casos positivos/negativos y autorización conforme §10');
 const exactPins=refs.every(ref=>required.has(ref.path))&&[...required].every(([path,[pin,count]])=>{
  const matches=refs.filter(ref=>ref.path===path);
  return matches.length===count&&matches.every(ref=>ref.pin===pin);
 });
 const publication=text.includes('GitHub Pages es el destino actual de despliegue ADM, no Render.')&&
  text.includes('también rige el ejecutor operativo fijado arriba y sus enmiendas')&&
  text.includes('CI nativa SUCCESS, Pages build/deploy SUCCESS y marcador exacto')&&
  text.includes('Esta corrección documental no activa el candidato ADM v2.2.')&&
  text.includes('No disparar despliegues por edición documental aislada.');
 const vigence=text.includes('Aplicar VIGENCIA-STEM-001 con el mismo criterio de UNI y SCI')&&
  text.includes('Mantener enums/ledgers y gates nativos hasta migración técnica verificada')&&
  text.includes('Conservar cierres y recibos históricos; revalidar por impacto transitivo y no por SHA ajeno.');
 const eligible=candidate&&nonActivation&&localAuthority&&receipt&&exactPins&&publication&&vigence;
 return {candidate,nonActivation,localAuthority,receipt,exactPins,publication,vigence,eligible,active:false};
}

test('STEM ADM v2.2: base y revisión anterior no elegibles, candidato exacto sin activación',()=>{
 const base='# Academia PAA + PHUMA — ejecutor autónomo v1.0 candidato\nLeer el contrato común PHUMA Pair v1.0 y verificar SHA remoto al continuar.\n';
 const current=readFileSync(prompt,'utf8');
 assert.equal(authorityState(base).eligible,false,'la base observada no consume el pin integrado');
 assert.equal(authorityState(current.replace('STEM v2.2 / ADM v2.2.','STEM v2.1 / ADM v2.1.')).eligible,false);
 assert.deepEqual(authorityState(current),{
  candidate:true,nonActivation:true,localAuthority:true,receipt:true,
  exactPins:true,publication:true,vigence:true,eligible:true,active:false,
 });
});

test('STEM ADM v2.2: negativos de pin, recibo, guardia, publicación y vigencia nunca activan',()=>{
 const current=readFileSync(prompt,'utf8');
 const variants=[
  current.replace(PIN,'0000000000000000000000000000000000000000'),
  current.replace(PIN,'main'),
  current.replace(ACTIVE_PIN,PIN),
  current.replace('blob/'+PIN+'/sistema-maestro/stem/v2.2/PROMPT_UNI.md','blob/'+OLD_PIN+'/sistema-maestro/stem/v2/PROMPT_UNI.md'),
  current.replace('blob/'+PIN+'/sistema-maestro/stem/v2.2/PROMPT_ADM.md','blob/'+OLD_PIN+'/sistema-maestro/stem/v2.2/PROMPT_ADM.md'),
  current+'\nhttps://github.com/c2melendez/Academia_Play/blob/'+PIN+'/sistema-maestro/stem/pace.py',
  current+'\nhttps://github.com/c2melendez/Academia_Play/blob/main/sistema-maestro/stem/v2.2/PROMPT_ADM.md',
  current+'\nhttps://github.com/c2melendez/Academia_Play/blob/'+OLD_PIN+'/sistema-maestro/stem/v2/PROMPT_MAESTRO.md',
  current.replace('GitHub Pages es el destino actual de despliegue ADM, no Render.','Render es el destino actual de despliegue ADM.'),
  current.replace('también rige el ejecutor operativo fijado arriba y sus enmiendas','solo rige el candidato'),
  current.replace('CI nativa SUCCESS, Pages build/deploy SUCCESS y marcador exacto','Pages SUCCESS'),
  current.replace('No disparar despliegues por edición documental aislada.','Desplegar toda edición.'),
  current.replace('contratos, consumidores, casos positivos/negativos y autorización conforme §10','contratos y consumidores'),
  current.replace('**CANDIDATO DE MIGRACIÓN','**MIGRACIÓN'),
  current.replace('Esta rama prepara la sustitución, no activa mandatos.','Activar el mandato.'),
  current.replace('Hasta la activación expresa por ámbito, aplica el','Como antecedente, consulta el'),
  current.replace(ACTIVE_PAA_READER,ACTIVE_PAA_READER.replace(/blob\/[0-9a-f]{40}\//,'blob/main/')),
  current.replace(ACTIVE_PAA_READER,ACTIVE_PAA_READER.replace(/blob\/[0-9a-f]{40}\//,'blob/71596a4468e73032c478561c53f6c4614bd3234c/')),
  current.replace('Aplicar VIGENCIA-STEM-001 con el mismo criterio de UNI y SCI','Ignorar VIGENCIA-STEM-001'),
  current.replace('Mantener enums/ledgers y gates nativos hasta migración técnica verificada','Cambiar enums y gates de inmediato'),
  current.replace('Conservar cierres y recibos históricos; revalidar por impacto transitivo y no por SHA ajeno.','Reabrir por SHA nuevo.'),
 ];
 for(const [i,variant] of variants.entries()){
  assert.notEqual(variant,current,'mutante '+i+' no aplicado');
  const result=authorityState(variant);
  assert.equal(result.eligible,false,'mutante '+i);
  assert.equal(result.active,false,'mutante '+i);
 }
});
