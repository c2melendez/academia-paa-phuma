// Loaded by audit_adm92.py only. Exercise renderers without starting a real exam.
// Decode the rendered DOM independently of the TeX templates. Unknown structures fail closed.
function verifyMath(host,id){
 const decode=node=>{
   const children=[...node.children].map(decode);
   switch(node.localName){
     case 'math': case 'mstyle': case 'mrow': case 'mpadded':return children.join('');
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

// Exercise the real error path on a mounted formula once per version.
// Keep the source and focus intact, then recover with the original grammar.
function recoverFormula(span,id,notation,typeset){
 const raw=span.textContent, root=span.shadowRoot, focus=document.activeElement;
 const tex=notation(raw.includes(':')?'razón '+raw:raw).find(p=>p.raw===raw)?.tex;
 if(!tex||!root)throw Error(id+' missing grammar');
 const prior=root.innerHTML;
 typeset(span,'{');
 const slot=root.querySelector('slot');
 if(root.children.length!==1||!slot||slot.parentNode!==root||
    slot.assignedNodes().map(n=>n.textContent).join('')!==raw||
    root.querySelector('math')||span.textContent!==raw)throw Error(id+' fallback');
 typeset(span,tex);
 verifyMath(span,id);
 if(root.innerHTML!==prior||span.textContent!==raw||document.activeElement!==focus)
   throw Error(id+' recovery');
}

window.auditCandidate=async function*(candidate=true,variants=null,magnified=false,contrast=false){
 const snapshots={};
 const {notation,typeset}=await import('./notation.mjs');
 let textOnly=0;
 if(candidate){
   // Presentation does not evaluate input. Failures must conserve the whole string.
   for(const s of ['razón 7:11','razón 11:7','cm² y cm','−2² y (−2)²','1/2, 0,5 y 1/3','1/0','H₂O y CO₂']){
     const failed=notation(s,()=>{throw Error('simulated renderer failure')});
     if(failed.some(p=>p.math||p.tex)||failed.map(p=>p.raw).join('')!==s)
       throw Error('unsafe fallback');
   }
 }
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
 if(contrast&&(!candidate||variants!==null||magnified))throw Error('Unexpected contrast scope');
 for(const q of cohort){
   if(contrast&&q.subtopic!=='Proporciones')continue;
   const test=(ok,what)=>{if(!ok)throw Error(q.id+' '+what)};
   const frames=[];
   const sim=q.bankRole==='simulacro';
   function inspect(done,selected){
     const panel=APP.querySelector('.question-panel');
     choiceOnly(panel,q.id);
     if(magnified){
       test(candidate&&innerWidth===780&&getComputedStyle(document.documentElement).zoom==='2','zoom');
       for(const el of panel.querySelectorAll('h2,.option,.feedback p')){
         const box=el.getBoundingClientRect();
         test(box.width>0&&box.height>0&&box.left>=-1&&box.right<=innerWidth+1&&
           el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1,
           'reflow '+el.localName+' '+[box.left,box.right,el.scrollWidth,el.clientWidth]);
       }
     }
     frames.push(panel.textContent);
     test(panel.querySelector('h2').textContent===q.prompt,'prompt');
     const options=[...panel.querySelectorAll('.option')];
     test(options.length===4 && options.every((el,i)=>el.localName===(sim&&done?'div':'button') && el.firstElementChild?.textContent==='ABCD'[i] &&
       (sim?el.textContent.slice(1).replace(/ (✓ Correcta|✕ Tu respuesta)$/u,''):el.children[1].textContent)===q.options[i]),'options');
     if(!done){
       test(options.every((el,i)=>el.dataset.choice===String(i)&&!el.disabled&&
         !el.matches('[aria-description],[aria-describedby],[aria-details],[aria-keyshortcuts],[data-key]')&&
         !el.querySelector('[aria-description],[aria-describedby],[data-key],[data-correct]')),'option oracle');
       test(!panel.querySelector('.correct,.incorrect,.feedback,.tick,[data-correct],[data-answer]')&&!panel.textContent.includes(q.explanation),'early feedback');
       for(const el of options)test(!el.querySelector('[aria-label],[title]')&&!el.matches('[aria-label],[title]'),'unexpected option hint');
     }
     else {
       test(options[q.correct].classList.contains('correct')&&panel.querySelectorAll('.correct').length===1,'key');
       test(panel.querySelector('.feedback p').textContent===q.explanation,'feedback');
     }
     if(done){
       const feedback=[...panel.querySelectorAll('.feedback p')];
       if(selected===q.correct)test(feedback.length===1,'unexpected remediation');
       else{
         const full=q.optionExplanations[selected].trim();
         const base=q.explanation.trim();
         const cause=full.endsWith(' '+base)?full.slice(0,-base.length-1).trim():full;
         const heading=sim?'':'¿Por qué no es correcta tu elección? ';
         test(cause&&cause!==base&&feedback.length===2&&feedback[1].textContent===heading+cause,
           'wrong distractor feedback '+selected);
       }
     }
     for(const host of panel.querySelectorAll('[data-adm92]')){
       test(host.shadowRoot?.querySelector('[aria-hidden=true] math')&&host.shadowRoot.querySelector('slot'),'math');
       verifyMath(host,q.id);
       if(!hits.has(q.id))recoverFormula(host,q.id,notation,typeset);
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
   if(candidate){
     // Simulate a browser without native MathML. Restore the API before yielding.
     const show=()=>shell(sim?examInProgress():studySession());
     const descriptor=Object.getOwnPropertyDescriptor(window,'MathMLElement');
     const panel=()=>APP.querySelector('.question-panel');
     const source=panel().textContent;
     const count=panel().querySelectorAll('[data-adm92]').length;
     try{
       Object.defineProperty(window,'MathMLElement',{configurable:true,value:undefined});
       show();
       test(panel().textContent===source,'text-only copy');
       const spans=[...panel().querySelectorAll('[data-adm92]')];
       test(spans.length===count&&spans.every(s=>!s.shadowRoot&&s.textContent.trim()&&
         getComputedStyle(s).visibility==='visible'&&s.getClientRects().length),'hidden fallback');
       if(count)textOnly++;
     }finally{
       if(descriptor)Object.defineProperty(window,'MathMLElement',descriptor);
       else delete window.MathMLElement;
     }
     show();
     test(panel().textContent===source&&panel().querySelectorAll('[data-adm92]').length===count,'restore');
     for(const span of panel().querySelectorAll('[data-adm92]'))verifyMath(span,q.id);
   }
   // Let the driver send real Tab events before scoring or rendering feedback.
   if(candidate&&!magnified){
     // Only this disposable browser context exercises the actual application.
     // Never finish or generate an exam. Restore storage between versions.
     const old={state,page,study,exam,studyPresentedAt,reportTarget,examReview,stored:localStorage.getItem(KEY)};
     state=empty();
     page=sim?'exam':'study';
     if(sim)exam={...exam,answers:{},elapsedByQuestion:{},activeSince:null};
     else study={...study,session:1,correct:0,selected:null};
     try{
       yield q.id;
       const saved=JSON.parse(localStorage.getItem(KEY));
       if(sim){
         test(exam.answers[q.id]===1&&saved.draft.answers[q.id]===1&&
           saved.draft.answersCount===1&&Object.keys(saved.draft.answers).length===1,'replace selection');
         test(!saved.exams.length&&!Object.keys(saved.itemMetrics).length,'premature score');
         const opts=APP.querySelectorAll('.question-panel .option');
         test(document.activeElement===opts[1]&&opts[1].getAttribute('aria-pressed')==='true'&&
          [...opts].filter(b=>b.getAttribute('aria-pressed')==='true').length===1,'exam focus');
         test(!APP.querySelector('.question-panel .feedback,.question-panel .correct,.question-panel .incorrect'),'early key');
       }else{
         const metric=saved.itemMetrics[q.id];
         test(study.selected===0&&saved.studyAnswered===1&&metric.attempts===1&&
           metric.correct===Number(q.correct===0)&&saved.studyCorrect===metric.correct,'study observation');
         test(document.activeElement?.id==='study-feedback'&&document.activeElement.textContent.includes(q.explanation),'feedback focus');
         test([...APP.querySelectorAll('.question-panel .option')].every(b=>b.disabled),'duplicate response');
       }
       // Navigate through the actual delegated handler. The other mode must
       // show only its setup, without a previous exercise or its answer.
       const navigate=action=>{
         const control=APP.querySelector('.nav [data-action="'+action+'"]');
         control.focus();
         control.click();
         test(page===action&&document.activeElement===APP.querySelector('.nav .active')&&
           document.activeElement?.dataset.action===action,'mode focus');
       };
       const priorText=APP.querySelector('.question-panel').textContent;
       const deadline=exam?.endsAt;
       if(sim)study={...study,q:null,selected:null};
       else exam=null;
       navigate(sim?'study':'exam');
       test(!APP.querySelector('.question-panel,.feedback')&&!APP.textContent.includes(q.prompt),'mode leak');
       navigate(sim?'exam':'study');
       const panel=APP.querySelector('.question-panel');
       test(panel.textContent===priorText,'mode return');
       const persisted=JSON.parse(localStorage.getItem(KEY));
       if(sim){
         const selected=panel.querySelectorAll('.option[aria-pressed="true"]');
         test(selected.length===1&&selected[0].dataset.choice==='1'&&persisted.draft.answers[q.id]===1&&
           persisted.draft.answersCount===1&&persisted.draft.endsAt===deadline&&exam.endsAt===deadline,'lost exam choice');
         test(!persisted.exams.length&&!Object.keys(persisted.itemMetrics).length&&
           !panel.querySelector('.feedback,.correct,.incorrect,.tick,[data-correct]'),'early score on return');
       }else{
         test(persisted.studyAnswered===1&&persisted.itemMetrics[q.id].attempts===1&&study.selected===0&&
           !panel.querySelector('.option:enabled')&&document.getElementById('study-feedback')?.textContent.includes(q.explanation),
           'study feedback on return');
       }
     }finally{
       clearInterval(timer);timer=null;
       studyPresentedAt=old.studyPresentedAt;reportTarget=old.reportTarget;examReview=old.examReview;
       state=old.state;page=old.page;study=old.study;exam=old.exam;
       if(old.stored===null)localStorage.removeItem(KEY);else localStorage.setItem(KEY,old.stored);
       shell(sim?examInProgress():studySession());
     }
   }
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
     inspect(true,i);
     paths++;
   }
   const bytes=new TextEncoder().encode(JSON.stringify(frames));
   snapshots[q.id]=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 }
 if(candidate){
   window.admRecovery={versions:cohort.length,withNotation:hits.size,textOnly};
 }
 if(contrast||magnified||!candidate||variants!==null)return {snapshots,paths};
 if(paths!==2064||cases.size!==2)throw Error('Incomplete coverage '+paths+' '+cases.size);
 // Isolate native button events from persistence and exam handlers.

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

// Scope the exemption to a rendered choice surface. A new editable control
// requires a new review even when an old ID or bank role was reused.
function choiceOnly(root,id){
 const editor='textarea, input:not([type=hidden]):not([type=button]):not([type=radio]):not([type=checkbox]):not([type=submit]), [contenteditable]:not([contenteditable=false]), [role=textbox], [role=combobox], math-field';
 if(root.querySelector(editor))throw Error(id+' production requires separate H review');
}
{
 const fixture=document.createElement('section');
 for(const html of ['<input>','<textarea></textarea>','<math-field></math-field>','<span contenteditable></span>']){
  fixture.innerHTML=html;
  let rejected=false;
  try{choiceOnly(fixture,'control')}catch{rejected=true}
  if(!rejected)throw Error('editor accepted as selection');
 }
}
