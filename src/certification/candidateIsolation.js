// Guards the boundary between review-only candidates and the active exam bank.
export function candidateIsolationErrors(activeBank,candidates){
 const errors=[];
 const activeIds=new Set(activeBank.map(q=>q.id));
 const activeKeys=new Set(activeBank.map(q=>normalize(q.prompt)));
 for(const q of candidates){
  if(q.candidateOnly!==true) errors.push(`candidate not isolated ${q.id}`);
  if(q.reviewStatus!=="REVIEW") errors.push(`candidate status changed ${q.id}`);
  if(activeIds.has(q.id)) errors.push(`candidate ID activated ${q.id}`);
  if(activeKeys.has(normalize(q.prompt))) errors.push(`candidate stimulus activated ${q.id}`);
 }
 for(const q of activeBank)if(q.candidateOnly===true)errors.push(`active bank contains candidate ${q.id}`);
 return errors;
}
function normalize(value){return String(value).normalize("NFKC").replace(/\s+/g," ").trim().toLowerCase();}
