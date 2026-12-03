import {cellBasic} from './cellStudyBasicDesigns.js';
import {cellIntermediate} from './cellStudyIntermediateDesigns.js';
import {cellAdvanced} from './cellStudyAdvancedDesigns.js';
import {cellExamDesigns} from './cellExamDesigns.js';
const source='Autoría ADM; plan NATURALES-01-Celula, CE-01–04; Guía PRE-U UNAH 2026 p. física 8 / impresa 7 según expediente R209; OpenStax Biology 2e 4.2–4.3 según P0. Calibración cualitativa.';
const bridge={'CE-01':['CE-A1'],'CE-02':['CE-A2'],'CE-03':['CE-A3'],'CE-04':['CE-A4']};
function assemble({role,level,objective,family,prompt,key,choices,explanation,feedback,index,variation}){
 if(choices.length!==4||new Set(choices).size!==4||!Number.isInteger(key)||key<0||key>3||feedback.length!==4||!bridge[objective])throw Error('invalid authored Cell case '+family);
 const shift=index%4,order=[0,1,2,3].map(i=>(i+shift)%4);
 return {id:'adm-'+role+'-celula-'+level+'-'+String(index+1).padStart(3,'0'),area:'naturales',topic:'Biología',subtopic:'Célula',level,objective,familyId:family,prompt,options:order.map(i=>choices[i]),correct:order.indexOf(key),explanation,wrongExplanation:explanation,optionExplanations:Object.fromEntries(order.map((i,j)=>[j,feedback[i]])),source,anchorPrintedPage:7,bankVersion:5,bankRole:role,candidateOnly:true,reviewStatus:'REVIEW',semantic_status:'REVIEW',variationClass:variation,reasoningDepth:level==='basico'?'recognition':level==='intermedio'?'applied':'multi-step',repasoBridge:[...bridge[objective]]};
}
export const cellStudyCandidates=[['basico',cellBasic],['intermedio',cellIntermediate],['avanzado',cellAdvanced]].flatMap(([level,groups])=>groups.flatMap(([family,objective,options,cases],g)=>cases.map(([prompt,key,reason],k)=>{
 const explanation=reason+' '+options[key][1];
 const feedback=options.map(([label,principle],i)=>i===key?explanation:principle+' En este caso: '+reason);
 return assemble({role:'estudio',level,objective,family:'cell-study-'+family,prompt,key,choices:options.map(o=>o[0]),explanation,feedback,index:g*5+k,variation:k===0?'ORIGINAL_DESIGN_CANDIDATE':'CONSOLIDACION_CONTROLADA_CANDIDATE'});
})));
export const cellExamCandidates=['basico','intermedio','avanzado'].flatMap(level=>cellExamDesigns.filter(r=>r[0]===level).map(([_,objective,family,prompt,answer,explanation,wrong],index)=>assemble({role:'simulacro',level,objective,family:'cell-exam-'+family,prompt,key:0,choices:[answer,...wrong.map(r=>r[0])],explanation,feedback:[explanation,...wrong.map(r=>r[1]+' '+explanation)],index,variation:'ORIGINAL_DESIGN_CANDIDATE'})));
