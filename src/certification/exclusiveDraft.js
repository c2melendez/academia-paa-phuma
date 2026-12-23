// Persistence boundary for Pages. The native controller alone validates the
// complete plan, reservation, answers and scoring. Store only ordered IDs.
import {createExclusiveController as createNative} from './exclusiveController.js';

function references(progress) {
  const d=progress.draft;
  if(!d)return progress;
  const {contractual,bankRole,level,form,index,answers,flagged,answersCount,
    startedAt,endsAt,elapsedByQuestion,activeSince}=d;
  const questionIds=d.questions.map(q=>q.id);
  const ids=new Set(questionIds);
  if(!Object.entries(elapsedByQuestion).every(([id,t])=>ids.has(id)&&Number.isFinite(t)&&t>=0) ||
     !(activeSince===null||Number.isFinite(activeSince)))throw Error('Tiempo de borrador inválido');
  return {plan_hash:progress.plan_hash,exposed:progress.exposed,draft:{
    contractual,bankRole,level,form,index,answers,flagged,answersCount,
    startedAt,endsAt,elapsedByQuestion,activeSince,questionIds
  }};
}

export async function createExclusiveController(input) {
  const native=await createNative(input);
  const bank=new Map(input.bank.map(q=>[q.id,q]));
  function restore(p) {
    if(!p?.draft)return p;
    const {questionIds, ...draft}=p.draft;
    // Legacy full drafts are checked byte-for-byte by the original controller
    // and compacted on successful resume. Never accept a mixed representation.
    if(!Object.hasOwn(p.draft,'questionIds'))return p;
    if(Object.hasOwn(draft,'questions')||p.plan_hash!==native.planHash||
       !Array.isArray(questionIds)||questionIds.length!==120||
       questionIds.some(id=>!bank.has(id)))throw Error('Referencias de borrador inválidas');
    return {...p,draft:{...draft,questions:questionIds.map(id=>bank.get(id))}};
  }
  function open(result) {
    const {progress,attempt}=result;
    // Recheck counters and flags on resume as well as on save.
    return {...result,progress:references(native.save(progress,attempt))};
  }
  return {...native,
    start:(p,...args)=>open(native.start(restore(p),...args)),
    resume:p=>open(native.resume(restore(p))),
    save:(p,a)=>references(native.save(restore(p),a)),
    finish:(p,a)=>native.finish(restore(p),a),
    reset:(p,...args)=>native.reset(restore(p),...args)
  };
}
