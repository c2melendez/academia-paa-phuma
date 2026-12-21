// Loaded by audit_adm92.py only. Exercise renderers without starting a real exam.
// Decode the rendered DOM independently of the TeX templates. Unknown structures fail closed.
function verifyMath(host,id){
 const decode=node=>{
   const children=[...node.children].map(decode);
   switch(node.localName){
     case 'math': case 'mrow': case 'mpadded':return children.join('');
     case 'mspace':return '';
     case 'mn': case 'mo': case 'mi': case 'mtext':return node.textContent;
     case 'msqrt':return '√'+children.join('');
     case 'mfrac':case 'msup':case 'msub':
       if(children.length===2)return children.join({mfrac:'/',msup:'^',msub:'_'}[node.localName]);
   }
   throw Error(id+' unexpected MathML '+node.localName);
 };
 const normalize=s=>s.replace(/\s/gu,'').replaceAll('−','-');
 const source=normalize(host.textContent).replaceAll('²','^2').replaceAll('³','^3')
   .replace(/^(CO|O|H)[₂2]/,'$1_2');
 const root=host.shadowRoot;
 const math=root.querySelectorAll('[aria-hidden=true][inert] math');
 if(math.length!==1 || root.querySelectorAll('slot').length!==1 ||
    root.querySelector('slot').assignedNodes().map(n=>n.textContent).join('')!==host.textContent ||
    normalize(decode(math[0]))!==source)throw Error(id+' MathML mismatch '+source+' '+root.innerHTML);
}

window.auditCandidate=async function*(candidate=true,variants=null){
 const snapshots={};
 const {CELL_STUDY_PUBLISHED:c}=await import('../data/cellStudyPublished.js');
 const {OPERATIONS_STUDY_PUBLISHED:o}=await import('../data/operationsStudyPublished.js');
 const {PROPORTIONS_STUDY:p}=await import('../data/approvedProportions.js');
 const {EXCLUSIVE_BANK:b}=await import('../data/contractualPublished.js');
 const hits=new Set(), cases=new Set();
 let paths=0;
 const admitted=[...c,...o,...p,...b];
 const byId=new Map(admitted.map(q=>[q.id,q]));
 // Separate instances for the same ID. Never mutate admitted items or their keys.
 const cohort=variants===null?admitted:variants.map(r=>{
   const q=byId.get(r.id);
   if(!q||q.level!==r.level||q.subtopic!==r.subtopic||(q.bankRole??'estudio')!==r.role)
     throw Error('Unexpected variant scope');
   const {prompt,options,correct,explanation,optionExplanations}=r;
   return {...q,prompt,options,correct,explanation,optionExplanations,bankRole:r.role};
 });
 for(const q of cohort){
   const test=(ok,what)=>{if(!ok)throw Error(q.id+' '+what)};
   const frames=[];
   const sim=q.bankRole==='simulacro';
   function inspect(done){
     const panel=APP.querySelector('.question-panel');
     frames.push(panel.textContent);
     test(panel.querySelector('h2').textContent===q.prompt,'prompt');
     const options=[...panel.querySelectorAll('.option')];
     test(options.length===4 && options.every((el,i)=>el.firstElementChild?.textContent==='ABCD'[i] &&
       (sim?el.textContent.slice(1).replace(/ (✓ Correcta|✕ Tu respuesta)$/u,''):el.children[1].textContent)===q.options[i]),'options');
     if(!done){
       test(!panel.querySelector('.correct,.incorrect,.feedback,.tick,[data-correct],[data-answer]')&&!panel.textContent.includes(q.explanation),'early feedback');
       for(const el of options)test(!el.querySelector('[aria-label],[title]')&&!el.matches('[aria-label],[title]'),'unexpected option hint');
     }
     else {
       test(options[q.correct].classList.contains('correct')&&panel.querySelectorAll('.correct').length===1,'key');
       test(panel.querySelector('.feedback p').textContent===q.explanation,'feedback');
     }
     for(const host of panel.querySelectorAll('[data-adm92]')){
       test(host.shadowRoot?.querySelector('[aria-hidden=true] math')&&host.shadowRoot.querySelector('slot'),'math');
       verifyMath(host,q.id);
       hits.add(q.id);
       if(done && host.closest('.feedback') && (q.id==='adm-estudio-celula-intermedio-031'||q.id==='adm-simulacro-proporciones-avanzado-rendimiento-meta'))cases.add(q.id);
     }
   }
   if(sim){
     exam={questions:[q],index:0,level:q.level,answers:{},answersCount:0,flagged:[],endsAt:Date.now()+60000};
     reviewIndex=0;
     shell(examInProgress());
   }else{
     study={...study,q,level:q.level,selected:null};
     shell(studySession());
   }
   inspect(false);
   // Let the driver send real Tab events before scoring or rendering feedback.
   if(candidate)yield q.id;
   if(q.id==='adm-estudio-celula-intermedio-031'||q.id==='adm-simulacro-proporciones-avanzado-rendimiento-meta'){
     const active=APP.querySelector('.question-panel');
     test(!active.querySelector('[data-adm92],.tick,math'),'unexpected cue');
     test(!/Correcta|Tu respuesta/.test(active.innerText),'key exposed');
   }
   for(let i=0;i<4;i++){
     if(sim){
       exam.answers[q.id]=i;
       exam.answersCount=1;
       shell(examInProgress());inspect(false);
       shell(examReviewScreen());
     }else{
       study.selected=i;
       shell(studySession());
     }
     inspect(true);
     paths++;
   }
   const bytes=new TextEncoder().encode(JSON.stringify(frames));
   snapshots[q.id]=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 }
 if(!candidate||variants!==null)return {snapshots,paths};
 if(paths!==2064||cases.size!==2)throw Error('Incomplete coverage '+paths+' '+cases.size);
 // Isolate native button events from persistence and exam handlers.
 const {notation}=await import('./notation.mjs');
 const sample=o.find(q=>q.options.some(v=>notation(v).some(p=>p.math)));
 study={...study,q:sample,level:sample.level,selected:null};
 shell(studySession());
 window.choicesSeen=[];
 APP.querySelector('.question-panel').addEventListener('click',e=>{
   e.stopPropagation();
   window.choicesSeen.push(e.target.closest('.option').dataset.choice);
 });
 return {snapshots,ids:[...hits].sort(),paths,math:hits.size,cases:cases.size,new_pass:0};
};
