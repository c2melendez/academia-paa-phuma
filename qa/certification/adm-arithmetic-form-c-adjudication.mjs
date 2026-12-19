// Decisión individual de las 20 señales de forma C de R207/R208.
// Registra REVIEW_NO_PASS por ID; no repara generadores ni concede PASS.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const ROOT=fileURLToPath(new URL('../..',import.meta.url));
export const OBSERVED_PATH='qa/certification/evidence/ADM-arithmetic-rank-C-observed.json';
export const EVIDENCE_PATH='qa/certification/evidence/ADM-arithmetic-form-C-adjudication.json';
export const AUTHORITY='INDIVIDUAL_FORM_C_ADJUDICATION_NO_PASS';
const readJson=path=>JSON.parse(readFileSync(join(ROOT,path),'utf8'));
const sha=value=>createHash('sha256').update(typeof value==='string'?value:JSON.stringify(value)).digest('hex');

const lengthFact=(values,key)=>{
 const lens=values.map(v=>String(v).length);
 const keyLen=String(key).length;
 const others=lens.filter((_,i)=>values[i]!==key);
 return {option_lengths:lens,key_length:keyLen,other_lengths:others,
  key_is_unique_longest:others.every(n=>keyLen>n),
  key_is_unique_shortest:others.every(n=>keyLen<n)};
};

function reasonOf(rec,length){
 const parts=[];
 if(rec.unique_length_extreme){
  const way=length.key_is_unique_longest?'más larga':'más corta';
  parts.push(`La clave ${rec.key} es la opción única ${way} en caracteres (${length.key_length} frente a ${length.other_lengths.join(', ')}; opciones ${rec.option_values.join(', ')}).`);
 }
 if(rec.unique_format_class){
  const keyFmt=rec.format_classes[rec.key_index];
  parts.push(`La clave ${rec.key} es la única opción con formato ${keyFmt} frente a ${rec.format_classes.filter((_,i)=>i!==rec.key_index).join('/')} (opciones ${rec.option_values.join(', ')}).`);
 }
 parts.push('Señal de forma visible: C no alcanza 3; se mantiene REVIEW_NO_PASS hasta reparar la familia sin cambiar clave ni causa.');
 return parts.join(' ');
}

export function buildFormCAdjudication(observed=readJson(OBSERVED_PATH)){
 if(!observed||!Array.isArray(observed.records))throw Error('Observación C ausente');
 const signals=observed.records.filter(r=>r.form_signal===true);
 if(signals.length!==20)throw Error('Se esperaban 20 señales de forma C');
 const records=signals.map(rec=>{
  const length=lengthFact(rec.option_values,rec.key);
  if(!rec.unique_length_extreme&&!rec.unique_format_class)throw Error('Señal sin causa de forma '+rec.id);
  if(rec.unique_length_extreme&&!length.key_is_unique_longest&&!length.key_is_unique_shortest)throw Error('Longitud no única '+rec.id);
  return {
   id:rec.id,
   content_hash:rec.content_hash,
   family_id:rec.family_id,
   subtopic:rec.subtopic,
   level:rec.level,
   key:rec.key,
   key_index:rec.key_index,
   option_values:rec.option_values,
   format_classes:rec.format_classes,
   form_signal:true,
   unique_length_extreme:rec.unique_length_extreme,
   unique_format_class:rec.unique_format_class,
   cue:rec.unique_length_extreme?'UNIQUE_LENGTH_EXTREME':'UNIQUE_FORMAT_CLASS',
   length_fact:length,
   distractor_causes:rec.wrong_causes,
   C:{criterion:'C',status:'REVIEW_FORM_SIGNAL',score:null,form_signal:true},
   decision:'REVIEW_NO_PASS',
   semantic_status:'REVIEW',
   new_pass:0,
   active:false,
   reason:reasonOf(rec,length)
  };
 }).sort((a,b)=>a.id.localeCompare(b.id));
 const uniqueLength=records.filter(r=>r.unique_length_extreme).length;
 const uniqueFormat=records.filter(r=>r.unique_format_class).length;
 return {
  schema:'ADM-arithmetic-form-C-adjudication/1',
  authority:AUTHORITY,
  repository:'c2melendez/academia-paa-phuma',
  base_checkout:observed.base_checkout,
  scope:{subtopics:[...new Set(records.map(r=>r.subtopic))].sort(),families:new Set(records.map(r=>r.family_id)).size,ids:records.length},
  source:{observed_path:OBSERVED_PATH,observed_sha256:sha(JSON.stringify(observed)),
   generators:observed.source,oracles:observed.oracles},
  method:'Decisión individual por ID y huella sobre las señales de forma de C: mide la opción clave frente a los distractores visibles, registra la causa concreta y fija REVIEW_NO_PASS. No repara generadores ni cambia claves; no concede PASS ni activación.',
  summary:{signals:records.length,unique_length_extreme:uniqueLength,unique_format_class:uniqueFormat,
   reviewed:records.length,review_no_pass:records.length,pass:0,fail:0,new_pass:0,active:false},
  limits:[
   'La señal de forma es indicio de revisión, no FAIL automático; la decisión individual queda en REVIEW_NO_PASS.',
   'La reparación exige cambiar generadores y oráculos por familia y recongelar C–H y PC/PF; no se ejecutó aquí.',
   'Los 270 IDs sin señal no se re-adjudican en este expediente.'
  ],
  records
 };
}

export function verifyFormCAdjudication(doc,{observed=readJson(OBSERVED_PATH)}={}){
 if(!doc||doc.authority!==AUTHORITY)throw Error('Autoridad inválida');
 if(doc.repository!=='c2melendez/academia-paa-phuma')throw Error('Repositorio inválido');
 const fresh=buildFormCAdjudication(observed);
 if(doc.base_checkout!==fresh.base_checkout||JSON.stringify(doc.scope)!==JSON.stringify(fresh.scope)||
    doc.source?.observed_sha256!==fresh.source.observed_sha256)throw Error('Fuente o alcance no coincide');
 if(JSON.stringify(doc.summary)!==JSON.stringify(fresh.summary))throw Error('Resumen no coincide');
 if(JSON.stringify(doc.records)!==JSON.stringify(fresh.records))throw Error('Registros no coinciden con la observación vigente');
 const s=doc.summary;
 if(s.new_pass!==0||s.pass!==0||s.active!==false||s.signals!==20)throw Error('PASS o activación no permitidos');
 if(s.unique_length_extreme!==19||s.unique_format_class!==1)throw Error('Desglose de señales inválido');
 const ids=doc.records.map(r=>r.id);
 if(new Set(ids).size!==20)throw Error('ID duplicado');
 for(const r of doc.records){
  if(r.decision!=='REVIEW_NO_PASS'||r.semantic_status!=='REVIEW'||r.C?.status!=='REVIEW_FORM_SIGNAL'||r.C.score!==null)throw Error('Decisión no permitida '+r.id);
  if(r.new_pass!==0||r.active!==false)throw Error('PASS o activación en registro '+r.id);
  if(typeof r.reason!=='string'||!r.reason.includes(String(r.key))||r.reason.length<60)throw Error('Motivo insuficiente '+r.id);
  if(r.unique_length_extreme&&!r.length_fact.key_is_unique_longest&&!r.length_fact.key_is_unique_shortest)throw Error('Longitud no única '+r.id);
  if(r.cue==='UNIQUE_FORMAT_CLASS'&&!r.unique_format_class)throw Error('Formato no único '+r.id);
 }
 return s;
}
