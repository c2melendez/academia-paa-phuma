// Loaded by audit_adm92.py only. Exercise renderers without starting a real exam.
window.auditCandidate=async()=>{
 const {CELL_STUDY_PUBLISHED:c}=await import('../data/cellStudyPublished.js');
 const {OPERATIONS_STUDY_PUBLISHED:o}=await import('../data/operationsStudyPublished.js');
 const {PROPORTIONS_STUDY:p}=await import('../data/approvedProportions.js');
 const {EXCLUSIVE_BANK:b}=await import('../data/contractualPublished.js');
 const hits=new Set(), cases=new Set();
 let paths=0;
 for(const q of [...c,...o,...p,...b]){
   const test=(ok,what)=>{if(!ok)throw Error(q.id+' '+what)};
   const sim=q.bankRole==='simulacro';
   function inspect(done){
     const panel=APP.querySelector('.question-panel');
     test(panel.querySelector('h2').textContent===q.prompt,'prompt');
     const options=[...panel.querySelectorAll('.option')];
     test(options.length===4 && options.every((el,i)=>el.textContent.includes(q.options[i])),'options');
     if(!done)test(!panel.querySelector('.correct,.incorrect,.feedback')&&!panel.textContent.includes(q.explanation),'early feedback');
     else {
       test(options[q.correct].classList.contains('correct')&&panel.querySelectorAll('.correct').length===1,'key');
       test(panel.querySelector('.feedback p').textContent===q.explanation,'feedback');
     }
     for(const host of panel.querySelectorAll('[data-adm92]')){
       test(host.shadowRoot?.querySelector('[aria-hidden=true] math')&&host.shadowRoot.querySelector('slot'),'math');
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
 }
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
 return {ids:[...hits].sort(),paths,math:hits.size,cases:cases.size,new_pass:0};
};
