import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const PIN='372cce2ff1d16cc8c06756ad954c654c74bf1dcf';
const ACTIVE_PAA_READER='https://github.com/c2melendez/academia-paa-phuma/blob/68a90fe98960736c01f0f2c5b2c02536ee538f5f/PROMPT_EJECUTOR_REPOSITORIO.md';
const prompt=fileURLToPath(new URL('../PROMPT_EJECUTOR_REPOSITORIO.md',import.meta.url));
// The candidate revisions are scoped: only ADM and the operational diagnostic
// changed since the original migration. None of these pins activates v2.1.
const ADM_PIN='71f3b17fc27d2d28fdc274918f0e204afd662229';
const ACTIVE_PIN='4b81f5c9c0b20b1fa1f68a5def30b14c11750cfe';
const required=new Map([
 ['sistema-maestro/stem/v2/PROMPT_MAESTRO.md',PIN],
 ['sistema-maestro/stem/v2/PROMPT_ADM.md',ADM_PIN],
 ['sistema-maestro/stem/pace.py',ACTIVE_PIN],
 ['sistema-maestro/stem/v2/PROMPT_UNI.md',PIN],
 ['sistema-maestro/stem/PROMPT_MAESTRO_STEM.md',ACTIVE_PIN],
 ['sistema-maestro/stem/PHUMA_PAIR_MASTER.md',ACTIVE_PIN],
]);

function authorityState(text){
 const refs=[...text.matchAll(/Academia_Play\/blob\/([0-9a-f]{40})\/(sistema-maestro\/stem\/(?:v2\/PROMPT_(?:MAESTRO|ADM|UNI)\.md|pace\.py|PROMPT_MAESTRO_STEM\.md|PHUMA_PAIR_MASTER\.md))/g)]
   .map(([,pin,path])=>({pin,path}));
 const candidate=text.startsWith('**CANDIDATO DE MIGRACIÓN');
 const nonActivation=text.includes('Esta rama prepara la sustitución, no activa mandatos.');
 const localAuthority=text.includes(`Hasta la activación expresa por ámbito, aplica el [ejecutor operativo PAA y sus enmiendas vigentes](${ACTIVE_PAA_READER}).`);
 const receipt=text.includes('contratos, consumidores, casos positivos/negativos y autorización conforme §10');
 const exactPins=[...required].every(([path,pin])=>{
  const matches=refs.filter(ref=>ref.path===path);
  return matches.length===1&&matches[0].pin===pin;
 });
 const publication=text.includes('GitHub Pages es el destino actual de despliegue ADM, no Render.')&&
   text.includes('también rige el ejecutor operativo fijado arriba y sus enmiendas')&&
   text.includes('CI nativa SUCCESS, Pages build/deploy SUCCESS y marcador exacto')&&
   text.includes('Esta corrección documental no activa el candidato ADM v2.1.');
 const eligible=candidate&&nonActivation&&localAuthority&&receipt&&exactPins&&publication;
 return {candidate,nonActivation,localAuthority,receipt,exactPins,eligible,active:false};
}

test('STEM ADM v2.1: base roja, candidato verde y guardia sin activación',()=>{
 const base='# Academia PAA + PHUMA — ejecutor autónomo v1.0 candidato\n'+
   'Leer el contrato común PHUMA Pair v1.0 y verificar SHA remoto al continuar.\n';
 const current=readFileSync(prompt,'utf8');
 assert.equal(authorityState(base).eligible,false,'la base observada no consume el pin integrado');
 assert.deepEqual(authorityState(current),{
   candidate:true,nonActivation:true,localAuthority:true,receipt:true,
   exactPins:true,eligible:true,active:false,
 });
});

test('STEM ADM v2.1: negativos de pin, recibo, guardia y precedencia nunca activan',()=>{
 const current=readFileSync(prompt,'utf8');
 const variants=[
  current.replace(PIN,'0000000000000000000000000000000000000000'),
  current.replace(ADM_PIN,PIN),
  current.replace(ACTIVE_PIN,PIN),
  current+'\nhttps://github.com/c2melendez/Academia_Play/blob/'+PIN+'/sistema-maestro/stem/pace.py',
  current.replace('GitHub Pages es el destino actual de despliegue ADM, no Render.','Render es el destino actual de despliegue ADM.'),
  current.replace('también rige el ejecutor operativo fijado arriba y sus enmiendas','solo rige el candidato'),
  current.replace('contratos, consumidores, casos positivos/negativos y autorización conforme §10',
                  'contratos y consumidores'),
  current.replace('**CANDIDATO DE MIGRACIÓN','**MIGRACIÓN'),
  current.replace('Hasta la activación expresa por ámbito, aplica el',
                  'Como antecedente, consulta el'),
  current.replace(ACTIVE_PAA_READER, ACTIVE_PAA_READER.replace(/blob\/[0-9a-f]{40}\//, 'blob/main/')),
  current.replace(ACTIVE_PAA_READER, ACTIVE_PAA_READER.replace(/blob\/[0-9a-f]{40}\//,
                  'blob/71596a4468e73032c478561c53f6c4614bd3234c/')),
 ];
 for(const variant of variants){
  const result=authorityState(variant);
  assert.equal(result.eligible,false);
  assert.equal(result.active,false);
 }
});
