import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const PIN='372cce2ff1d16cc8c06756ad954c654c74bf1dcf';
const ACTIVE_PAA_READER='https://github.com/c2melendez/academia-paa-phuma/blob/68a90fe98960736c01f0f2c5b2c02536ee538f5f/PROMPT_EJECUTOR_REPOSITORIO.md';
const prompt=fileURLToPath(new URL('../PROMPT_EJECUTOR_REPOSITORIO.md',import.meta.url));
const required=[
 'sistema-maestro/stem/v2/PROMPT_MAESTRO.md',
 'sistema-maestro/stem/v2/PROMPT_ADM.md',
 'sistema-maestro/stem/pace.py',
 'sistema-maestro/stem/v2/PROMPT_UNI.md',
];

function authorityState(text){
 const refs=[...text.matchAll(/Academia_Play\/blob\/([0-9a-f]{40})\/(sistema-maestro\/stem\/(?:v2\/PROMPT_(?:MAESTRO|ADM|UNI)\.md|pace\.py))/g)]
   .map(([,pin,path])=>({pin,path}));
 const candidate=text.startsWith('**CANDIDATO DE MIGRACIÓN');
 const nonActivation=text.includes('Esta rama prepara la sustitución, no activa mandatos.');
 const localAuthority=text.includes(`Hasta la activación expresa por ámbito, aplica el [ejecutor operativo PAA y sus enmiendas vigentes](${ACTIVE_PAA_READER}).`);
 const receipt=text.includes('contratos, consumidores, casos positivos/negativos y autorización conforme §10');
 const exactPins=required.every(path=>refs.some(ref=>ref.path===path&&ref.pin===PIN));
 const uniqueTargets=new Set(refs.filter(ref=>ref.pin===PIN).map(ref=>ref.path));
 const eligible=candidate&&nonActivation&&localAuthority&&receipt&&exactPins&&
   required.every(path=>uniqueTargets.has(path));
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
