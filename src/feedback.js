// The solution is already rendered in its own paragraph. Retain the
// distractor-specific explanation but do not repeat an exact shared suffix.
export function distinctOptionFeedback(question, selected){
 if(selected===null||selected===undefined||selected===question.correct)return '';
 const base=String(question.explanation??'').trim();
 const detail=String(question.optionExplanations?.[selected]||question.wrongExplanation||'').trim();
 if(!detail||detail===base)return '';
 return base&&detail.endsWith(' '+base)?detail.slice(0,-base.length-1).trim():detail;
}
