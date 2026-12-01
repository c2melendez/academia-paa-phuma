// Reusable bounded prompt-only comparison. Structural matches are signals, not PASS.
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[−–—]/g,'-').replace(/×/g,'*').replace(/÷/g,'/').replace(/\[/g,'(').replace(/\]/g,')').replace(/\s+/g,'');
const atoms=s=>(norm(s).match(/[\d□()+*/\-√=]+/g)??[]).filter(x=>/\d/.test(x)&&/[+*/=\-]/.test(x)&&x.replace(/\D/g,'').length>=2);
const shape=s=>s.replace(/\d+/g,'#');
const words=s=>new Set(String(s).normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)??[]);
export function screenPrompts(cohort,bank){
 if(!Array.isArray(cohort)||cohort.length===0||cohort.length>450||new Set(cohort.map(q=>q.id)).size!==cohort.length||!cohort.every(q=>typeof q.id==='string'&&/^[a-f0-9]{64}$/.test(q.hash)&&typeof q.prompt==='string'&&q.prompt.trim())||new Set(bank.map(q=>q.id)).size!==bank.length)throw Error('invalid screen cohort or bank');
 const indexed=bank.map(s=>({s,fields:[s.prompt,s.passage,...(s.options??[])].filter(x=>typeof x==='string').map(norm),atoms:[s.prompt,s.passage,...(s.options??[])].filter(x=>typeof x==='string').flatMap(atoms),tokens:words(s.prompt)}));
 return cohort.map(q=>{
  const keys=atoms(q.prompt),tokens=words(q.prompt),exact=[],structural=[],near=[];
  for(const {s,fields,atoms:expr,tokens:other} of indexed){
   const equal=keys.filter(k=>expr.includes(k)),similar=keys.filter(k=>expr.some(x=>shape(x)===shape(k)));
   if(fields.includes(norm(q.prompt))||equal.length)exact.push({id:s.id,expressions:equal,prompt:s.prompt});
   if(similar.length)structural.push({id:s.id,expressions:similar,prompt:s.prompt});
   if(s.area==='matematicas'&&s.topic==='Aritmética'&&s.subtopic==='Operaciones')near.push({id:s.id,prompt:s.prompt,score:[...tokens].filter(t=>other.has(t)).length/Math.max(1,new Set([...tokens,...other]).size)});
  }
  return {id:q.id,hash:q.hash,exact,structural,near:near.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,3),semantic_status:'REVIEW'};
 });
}
