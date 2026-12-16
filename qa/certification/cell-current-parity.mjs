import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {digest} from './incremental-index.mjs';

const links={
 'CE-01':['La célula como unidad funcional, continuidad de linaje y niveles de organización','Separar observación puntual de seguimiento y distinguir número de células de tamaño.','CE-T1','CE-T5-R4'],
 'CE-02':['ADN, ribosomas y envoltura nuclear','Localizar el material genético. Distinguir ausencia comprobada de una observación incompleta.','CE-T2'],
 'CE-03':['Síntesis, modificación, destino, intercambio y balance de aportes','Relacionar un cambio con el paso afectado. Reconstruir aportes sin confundir una medición global con su causa.','CE-T3','CE-T6-R4'],
 'CE-04':['Comparación de tejidos, pared, membrana y estructuras compartidas','Distinguir rasgo anatómico y actividad medida. Limitar generalizaciones a la evidencia.','CE-T4-R4']
};
const levels=['basico','intermedio','avanzado'];
const modes=['clasificar','quiz','construir'];
const sorted=a=>[...a].sort();

// Curricular trace, not a native admission. A complete path can still need
// individual adjudication of stimulus form, difficulty and procedural support.
export function traceCellRoute({route,play,rows}){
 assert.equal(route.checkout,'5566cdf1a7d753e06b17ffa113208b034b092af0');
 assert.deepEqual(sorted(route.chapters.map(c=>c.id)),Object.keys(links));
 const old=new Map(play.games.map(q=>[q.id,q]));
 assert.equal(old.size,450);
 assert.equal(route.games.length,450);
 assert.equal(new Set(route.games.map(q=>q.id)).size,450);
 for(const q of route.games){
  const r=old.get(q.id);
  assert.ok(r&&q.hash===r.content_hash&&q.level===r.level&&q.mode===r.game_mode,'game identity drift');
  assert.ok(q.objectives.length&&q.objectives.every(o=>Object.hasOwn(links,o)),'orphan game');
 }
 for(const [i,level] of ['principiante','intermedio','avanzado'].entries())for(const mode of modes)
  assert.equal(route.games.filter(q=>q.level===level&&q.mode===mode).length,[30,50,70][i]);
 for(const field of ['guided','transfer']){
  const ids=route.chapters.flatMap(c=>c[field]);
  assert.deepEqual(sorted(ids),sorted(play[field].map(q=>q.id)),'route drift '+field);
 }
 assert.equal(rows.length,168);assert.equal(new Set(rows.map(q=>q.id)).size,168);
 const forward=rows.map(q=>{
  const chapter=route.chapters.find(c=>c.id===q.objective);
  assert.ok(chapter&&q.repasoBridge.some(id=>chapter.guided.includes(id)),'orphan assessment '+q.id);
  assert.ok(levels.includes(q.level)&&['estudio','simulacro'].includes(q.bankRole));
  assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);
  assert.ok(q.prompt.trim()&&q.options[q.correct]?.trim());
  return {id:q.id,content_hash:digest(q),role:q.bankRole,level:q.level,objective:q.objective,
   family:q.familyId,bridge:q.repasoBridge,form:'FOUR_OPTIONS_ONLY_NOT_PF_ACCEPTANCE'};
 });
 const reverse=route.chapters.map(c=>{
  const [foundation,operation,...targets]=links[c.id];
  assert.deepEqual(sorted(c.transfer),sorted(targets));
  assert.ok(c.guided.length>0&&c.transfer.length>0);
  const practice=forward.filter(q=>q.objective===c.id);
  const games=route.games.filter(q=>q.objectives.includes(c.id));
  const study=levels.map(level=>practice.filter(q=>q.role==='estudio'&&q.level===level).length);
  const exam=levels.map(level=>practice.filter(q=>q.role==='simulacro'&&q.level===level).length);
  assert.ok([...study,...exam].every(n=>n>0),'unassessed chapter');
  const perMode=modes.map(mode=>['principiante','intermedio','avanzado'].map(level=>games.filter(q=>q.level===level&&q.mode===mode).length));
  assert.ok(perMode.flat().every(n=>n>0),'missing game practice');
  return {...c,foundation_hash:c.foundation,foundation,operation,study,exam,game_ids:games.map(q=>q.id),perMode};
 });
 for(const [role,quota] of [['estudio',50],['simulacro',6]])for(const l of levels)
  assert.equal(forward.filter(q=>q.role===role&&q.level===l).length,quota);
 return {forward,reverse,levels,modes,route_checkout:route.checkout,game_count:route.games.length,
  status:'C09_REVIEW',publication_authorized:false,new_pass:0};
}

// Read-only projection verified against the live provider by Play's native index test.
// No import of executable code, route contents, item identities or decisions.
const providerRevision='1ffd8434270ce96da39cb43e1ea6b0a8a5e88699';
const providerDigest='9ac1209dc07f87f99a152b62a177318aec88708c895947c0a772a7bd731c9b52';
export async function observePlayCellProvider(request=fetch){
 const source='https://raw.githubusercontent.com/c2melendez/desafio-gramatical/'+providerRevision+'/qa/stem/cell-provider.json';
 const observation={repository:'c2melendez/desafio-gramatical',checkout:providerRevision,
  authority:'CAPABILITY_OBSERVATION_ONLY',publication_authorized:false,new_pass:0};
 try{
  const response=await request(source,{redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!response.ok)return {...observation,status:'REVIEW',reason:'HTTP_'+response.status};
  const bytes=await response.text();
  if(createHash('sha256').update(bytes).digest('hex')!==providerDigest)
   return {...observation,status:'REVIEW',reason:'DIGEST_MISMATCH'};
  const {version,plan_sha256,coverage,objectives,families,feedback}=JSON.parse(bytes);
  assert.equal(version,1);assert.equal(objectives,Object.keys(links).length);
  assert.equal(coverage.length,modes.length*levels.length);
  for(const mode of modes)assert.deepEqual(coverage.filter(c=>c[0]===mode).map(c=>c[2]),[30,50,70]);
  assert.equal(feedback,coverage.reduce((sum,c)=>sum+c[2],0));
  return {...observation,status:'OBSERVED',digest:providerDigest,plan_sha256,
   modes:modes.length,objectives,families,feedback};
 }catch{return {...observation,status:'REVIEW',reason:'PROVIDER_UNAVAILABLE_OR_INCOMPATIBLE'};}
}
