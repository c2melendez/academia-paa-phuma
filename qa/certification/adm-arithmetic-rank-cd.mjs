// Individual C (distractors/decisions) and D (clarity) review for the 290
// private R207/R208 rank projections. Reads only the visible stimulus through
// the independent numeric oracles. Status stays REVIEW; no PASS, admission,
// retirement or activation is granted.
import {digest} from './incremental-index.mjs';
import {rankItems} from './adm-arithmetic-rank-difficulty.mjs';
import {inspectPercentageRankCausal,checkPercentage} from './percentages-r207-oracle.mjs';
import {inspectFractionRankCausal,checkFraction} from './fractions-r208-oracle.mjs';

const MISSING_REFERENCE=/\b(figura|imagen|tabla|gr[aá]fic[ao]|diagrama|recuadro|l[aá]mina)\b/i;
const PLACEHOLDER=/\b(undefined|NaN|null|Infinity)\b/;
const CORRUPTION=/[ÃÂ\uFFFD]/;
const FORMATS={Porcentajes:/^-?\d+(?:\.\d+)?$/,Fracciones:/^\d+(?:\/\d+)?$/};
const FAMILY_ORDER=['r207-parte','r207-descuento','r207-tasa','r207-complemento','r207-aumento',
 'r207-total-inverso','r207-precio-inicial','r207-variacion-relativa','r207-rebajas-sucesivas',
 'r207-recuperacion','r207-cambio-de-base','r207-promedio-ponderado','r207-reparto-condicionado',
 'r207-puntos-porcentuales','r207-composicion','r208-parte-entero','r208-equivalencia',
 'r208-simplificacion','r208-suma-homogenea','r208-suma-heterogenea','r208-resta-heterogenea',
 'r208-producto','r208-cociente','r208-fraccion-de-cantidad','r208-operacion-compuesta',
 'r208-division-suma','r208-fraccion-restante','r208-recuperacion-total','r208-diferencia-productos'];

const oracleFor=q=>{
 if(q.subtopic==='Porcentajes')return {inspect:inspectPercentageRankCausal,check:checkPercentage,format:FORMATS.Porcentajes};
 if(q.subtopic==='Fracciones')return {inspect:inspectFractionRankCausal,check:checkFraction,format:FORMATS.Fracciones};
 throw Error('unsupported subtopic '+q.id);
};
const formatClass=option=>option.includes('/')?'fraction':option.includes('.')?'decimal':'integer';
const numericValues=options=>options.map(option=>{
 if(option.includes('/')){const [n,d]=option.split('/').map(Number);return d?n/d:n;}
 return Number(option);
});
const compare=(a,b)=>
 (FAMILY_ORDER.indexOf(a.familyId)-FAMILY_ORDER.indexOf(b.familyId))||
 (a.level<b.level?-1:a.level>b.level?1:0)||
 (a.id<b.id?-1:a.id>b.id?1:0);

// Stable review order: 29 families in provider family order, level and ID.
export function sortedRankItems(){
 const items=rankItems();
 for(const q of items)if(!FAMILY_ORDER.includes(q.familyId))throw Error('unreviewed rank family '+q.familyId);
 return [...items].sort(compare);
}

// C: every wrong option is a distinct, evaluable misconception with its own
// causal feedback and no duplicate/equivalent value. A key that is the only
// member of its literal format class or the strictly unique longest/shortest
// option is recorded as REVIEW_FORM_SIGNAL (a clue signal, not an automatic FAIL).
export function inspectRankDistractors(q){
 const {inspect}=oracleFor(q);
 const causal=inspect(q);
 const values=numericValues(q.options);
 if(values.some(v=>!Number.isFinite(v)))throw Error('nonfinite option '+q.id);
 if(new Set(values).size!==4)throw Error('equivalent options '+q.id);
 const keyValue=values[q.correct],key=causal.key;
 if(!Number.isFinite(keyValue)||values.filter(v=>Math.abs(v-keyValue)<1e-9).length!==1)
  throw Error('key not unique '+q.id);
 if(q.options[q.correct]!==key)throw Error('key option drift '+q.id);
 const wrong=causal.wrong;
 if(!Array.isArray(wrong)||wrong.length!==3||new Set(wrong).size!==3)
  throw Error('missing distinct causes '+q.id);
 if(!q.optionExplanations||Object.keys(q.optionExplanations).length!==4)
  throw Error('missing option feedback '+q.id);
 for(let i=0;i<4;i++){
  if(i===q.correct)continue;
  if(Math.abs(values[i]-keyValue)<1e-9)throw Error('wrong option equals key '+q.id);
  const expected=wrong.map(c=>c+' '+q.explanation);
  if(!expected.includes(q.optionExplanations[i]))throw Error('noncausal wrong feedback '+q.id);
 }
 const classes=q.options.map(formatClass),keyClass=classes[q.correct];
 const uniqueFormatClass=classes.filter(c=>c===keyClass).length===1;
 const lengths=q.options.map(o=>o.length),keyLength=lengths[q.correct];
 const uniqueLengthExtreme=lengths.filter(x=>x===keyLength).length===1&&
  (keyLength===Math.max(...lengths)||keyLength===Math.min(...lengths));
 const formSignal=uniqueFormatClass||uniqueLengthExtreme;
 return {
  id:q.id,content_hash:digest(q),family_id:q.familyId,subtopic:q.subtopic,level:q.level,
  key,key_index:q.correct,option_values:q.options,wrong_causes:wrong,
  distinct_values:4,distinct_causes:3,format_classes:classes,
  unique_format_class:uniqueFormatClass,unique_length_extreme:uniqueLengthExtreme,form_signal:formSignal,
  C:{criterion:'C',status:formSignal?'REVIEW_FORM_SIGNAL':'ASSESSED_SUFFICIENT',score:formSignal?null:3,
   subcheck:'VISIBLE_DISTRACTOR_CAUSE_DUPLICATE_AND_FORM_SCREEN',form_signal:formSignal,semantic_status:'REVIEW'},
  semantic_status:'REVIEW'
 };
}

// D: the visible stimulus is self-sufficient and unambiguous. The independent
// oracle must parse it with exactly one reviewed rule, the request must be
// explicit, no absent visual/table is named, there are no placeholder or
// encoding corruptions, and four valid literal options yield one exact key.
export function inspectRankClarity(q){
 const {inspect,check,format}=oracleFor(q);
 if(typeof q.prompt!=='string'||q.prompt.length<12)throw Error('prompt too short '+q.id);
 if(MISSING_REFERENCE.test(q.prompt))throw Error('prompt references absent material '+q.id);
 if(PLACEHOLDER.test(q.prompt))throw Error('placeholder token '+q.id);
 if(CORRUPTION.test(q.prompt))throw Error('encoding corruption '+q.id);
 if(!/\?/.test(q.prompt)&&!/^(Calcula|Reduce)\b/.test(q.prompt))throw Error('missing explicit request '+q.id);
 if(!Array.isArray(q.options)||q.options.length!==4)throw Error('malformed options '+q.id);
 for(const option of q.options){
  if(typeof option!=='string'||!format.test(option))throw Error('malformed option '+q.id);
  if(PLACEHOLDER.test(option)||CORRUPTION.test(option))throw Error('corrupted option '+q.id);
 }
 if(new Set(q.options).size!==4)throw Error('literal duplicate options '+q.id);
 const parsed=check(q),causal=inspect(q);
 const values=numericValues(q.options);
 if(new Set(values).size!==4)throw Error('equivalent options '+q.id);
 if(values.filter(v=>Math.abs(v-values[q.correct])<1e-9).length!==1)throw Error('key not unique '+q.id);
 if(typeof q.explanation!=='string'||q.explanation!==q.optionExplanations?.[q.correct])
  throw Error('missing correct rule '+q.id);
 return {
  id:q.id,content_hash:digest(q),family_id:q.familyId,subtopic:q.subtopic,level:q.level,
  key:q.options[parsed.option_index],key_index:parsed.option_index,option_formats:q.options.map(formatClass),
  parsed_rule:'UNIQUE',explicit_request:true,absent_reference_free:true,placeholder_free:true,
  D:{criterion:'D',status:'ASSESSED_SUFFICIENT',score:3,
   subcheck:'VISIBLE_SELF_SUFFICIENT_UNIQUE_RULE_CLARITY',semantic_status:'REVIEW'},
  semantic_status:'REVIEW'
 };
}

export function observeRankCD(){
 const items=sortedRankItems();
 const cRecords=items.map(inspectRankDistractors);
 const dRecords=items.map(inspectRankClarity);
 const families=[...new Set(items.map(q=>q.familyId))];
 if(families.length!==29||items.length!==290)throw Error('rank inventory drift');
 if(new Set(cRecords.map(r=>r.id)).size!==290||new Set(dRecords.map(r=>r.id)).size!==290)
  throw Error('rank ID overlap');
 const position=families.map(family_id=>{
  const hist=[0,0,0,0];
  for(const r of cRecords)if(r.family_id===family_id)hist[r.key_index]++;
  return {family_id,items:hist.reduce((a,b)=>a+b,0),position_histogram:hist,
   position_balanced:hist.every(n=>n>=2)};
 });
 const cSignals=cRecords.filter(r=>r.form_signal).map(r=>r.id);
 const c={
  schema:'ADM-arithmetic-rank-C-observed/1',
  authority:'OBSERVED_INDIVIDUAL_RANK_C_REVIEW_NO_PASS',
  repository:'c2melendez/academia-paa-phuma',
  base_checkout:'ab7c7a71ab30633fd3065d5da34b5388b55d39dd',
  scope:{subtopics:['Porcentajes','Fracciones'],families:29,ids:290},
  source:['data/percentagesR207Candidates.js','data/fractionsR208Candidates.js'],
  oracles:['qa/certification/percentages-r207-oracle.mjs','qa/certification/fractions-r208-oracle.mjs'],
  method:'Reconstruct the key and the three wrong causes from the visible stimulus with the independent causal inspectors; verify four distinct literal/numeric values, one exact key, three distinct causes matched to option feedback, and record literal form signals per ID and key position per family.',
  position_review:position,
  summary:{families:families.length,ids:cRecords.length,
   pct_ids:cRecords.filter(r=>r.subtopic==='Porcentajes').length,
   frac_ids:cRecords.filter(r=>r.subtopic==='Fracciones').length,
   distinct_four_options:cRecords.length,causal_three_causes:cRecords.length,
   form_signal_ids:cSignals.length,
   unique_length_extreme_ids:cRecords.filter(r=>r.unique_length_extreme).length,
   unique_format_class_ids:cRecords.filter(r=>r.unique_format_class).length,
   position_balanced_families:position.filter(f=>f.position_balanced).length,new_pass:0},
  form_signal_ids:cSignals,
  semantic_status:'REVIEW',new_pass:0,
  limits:[
   'C is an individual structural and cause observation in REVIEW; it is not PASS, admission, publication or teacher approval.',
   'A form signal (unique longest/shortest literal or unique format class for the key) is a review signal, not an automatic FAIL; the affected IDs need an individual distractor decision before any adjudication.',
   'Key position is summarized per family; every family spreads the key over all four positions with at least two IDs each, so no position pattern is observed in these projections.',
   'This observation does not cover A, F/PF, H, PC, C09, exclusivity, selector or publication.'
  ],
  records:cRecords
 };
 const d={
  schema:'ADM-arithmetic-rank-D-observed/1',
  authority:'OBSERVED_INDIVIDUAL_RANK_D_REVIEW_NO_PASS',
  repository:'c2melendez/academia-paa-phuma',
  base_checkout:'ab7c7a71ab30633fd3065d5da34b5388b55d39dd',
  scope:{subtopics:['Porcentajes','Fracciones'],families:29,ids:290},
  source:['data/percentagesR207Candidates.js','data/fractionsR208Candidates.js'],
  oracles:['qa/certification/percentages-r207-oracle.mjs','qa/certification/fractions-r208-oracle.mjs'],
  method:'Parse the visible stimulus with the independent numeric oracle (single reviewed rule, safe operands), require an explicit request, four valid and distinct literal options with one exact key, no absent visual/table reference, and no placeholder or encoding corruption.',
  summary:{families:families.length,ids:dRecords.length,
   pct_ids:dRecords.filter(r=>r.subtopic==='Porcentajes').length,
   frac_ids:dRecords.filter(r=>r.subtopic==='Fracciones').length,
   unique_rule_parsed:dRecords.length,unique_key:dRecords.length,four_valid_options:dRecords.length,
   explicit_request:dRecords.length,absent_reference_free:dRecords.length,placeholder_free:dRecords.length,
   new_pass:0},
  semantic_status:'REVIEW',new_pass:0,
  limits:[
   'D is an individual clarity/self-sufficiency observation in REVIEW; it is not PASS, admission, publication or teacher approval.',
   'D verifies visible text sufficiency and unique parsing, not reading level, empirical clarity or student performance.',
   'This observation does not cover A, F/PF, H, PC, C09, exclusivity, selector or publication.'
  ],
  records:dRecords
 };
 return {C:c,D:d};
}
