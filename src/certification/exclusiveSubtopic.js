// Contractual subtopic allocation, not the complete exam selector.
// Only explicitly admitted exact identities can be allocated for contractual use.
import {stimulusKey} from './identity.js';
export function allocateExclusiveSubtopic(rows,scope,{candidatePreview=false,admitted=new Map()}={}){
 if(!Array.isArray(rows)||!scope||scope.reference_forms?.length!==5||!Number.isSafeInteger(scope.per_level)||scope.per_level<=0||scope.reference_forms.some(n=>!Number.isSafeInteger(n)||n<0)||scope.reference_forms.reduce((a,b)=>a+b,0)!==scope.per_level)throw Error('Cuota contractual inválida');
 const ids=new Set(),stimuli=new Set();
 for(const q of rows){if(q.bankRole!=='simulacro'||q.area!==scope.area||q.topic!==scope.topic||q.subtopic!==scope.subtopic||q.level!==scope.level||ids.has(q.id)||stimuli.has(stimulusKey(q)))throw Error('Identidad o estrato inválido');ids.add(q.id);stimuli.add(stimulusKey(q));}
 if(!candidatePreview&&!(admitted instanceof Map))throw Error('Se requieren identidades admitidas por contenido, no solo IDs');
 const eligible=candidatePreview?rows:rows.filter(q=>!q.candidateOnly&&!q.reviewStatus&&admitted.get(q.id)===JSON.stringify(q));
 if(eligible.length<scope.per_level)throw Error('Déficit de reactivos exclusivos admitidos');
 let offset=0;const forms=scope.reference_forms.map(n=>{const batch=eligible.slice(offset,offset+n);offset+=n;return batch;});
 return {forms,distinct:offset,contractual:!candidatePreview};
}
