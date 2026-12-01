import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {capacityR55Candidates as r55} from '../../data/capacityR55Candidates.js';
import {capacityR56Candidates as r56} from '../../data/capacityR56Candidates.js';
import {capacityR57Candidates as r57} from '../../data/capacityR57Candidates.js';
import {BANK} from '../../data/questionBank.js';
import {digest} from './incremental-index.mjs';
import {stimulusKey} from '../../src/certification/identity.js';
import {AREAS} from '../../src/catalog.js';
const require=(ok,message)=>{if(!ok)throw Error(message);};
const root=new URL('../../',import.meta.url);
export const candidateRows=[...r55,...r56,...r57];
// Snapshot normalized rows before any caller can mutate exported objects.
const reviewedSourceDigests=new Map(candidateRows.map(q=>[q.id,digest(q)]));
export const review=JSON.parse(readFileSync(new URL('./capacity-r58-review.json',import.meta.url),'utf8'));
const gitBlob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
export function evaluate(rows=candidateRows,ledger=review,read=p=>readFileSync(new URL(p,root))){
 require(ledger.authority==='ASSISTED_REVIEW_NO_PASS_NO_REUSE_NO_ACTIVATION'&&ledger.schema===1,'review authority mismatch');
 require(Object.keys(ledger.source_blobs).sort().join('|')===['data/capacityR55Candidates.js','data/capacityR56Candidates.js','data/capacityR57Candidates.js'].join('|'),'source scope mismatch');
 for(const [p,h] of Object.entries(ledger.source_blobs))require(gitBlob(read(p))===h,'stale review source '+p);
 require(rows.length===72&&ledger.records.length===72,'review cohort mismatch');
 const byId=new Map(ledger.records.map(r=>[r.id,r]));
 const active=new Set(BANK.map(q=>q.id)),seen=new Set(),keys=new Set(BANK.map(stimulusKey)),out=[];
 for(const q of rows){
  const r=byId.get(q.id);
  require(r&& !seen.has(q.id)&&!active.has(q.id)&&q.candidateOnly===true&&q.reviewStatus==='REVIEW','candidate authority or identity mismatch '+q.id);
  require(!keys.has(stimulusKey(q)),'exact stimulus collision '+q.id);
  seen.add(q.id);keys.add(stimulusKey(q));
  require(r.decision==='REVIEW'&&r.teacher_status==='NOT_REVIEWED'&&r.empirical_status==='NOT_VALIDATED'&&Object.keys(r.criteria).sort().join('')==='ABCDEFGH'&&r.criteria.B==='REFERENCE_ONLY_NOT_VERIFIED'&&r.criteria.G==='REVIEW_BILATERAL_AND_SEMANTIC','review promotion forbidden '+q.id);
  require(AREAS.find(a=>a.id===q.area)?.topics[q.topic]?.includes(q.subtopic),'scope mismatch '+q.id);
  require(q.options.length===4&&new Set(q.options).size===4,'invalid alternatives '+q.id);
  const matches=q.options.map((o,i)=>o===r.expected_answer?i:-1).filter(i=>i>=0);
  require(matches.length===1&&matches[0]===q.correct,'reference/key mismatch '+q.id);
  require(typeof r.reasoned_reference==='string'&&r.reasoned_reference.length>15&&typeof r.specific_review==='string'&&r.specific_review.length>15,'missing specific review '+q.id);
  require(q.optionExplanations[q.correct]===q.explanation&&q.options.every((_,i)=>typeof q.optionExplanations[i]==='string'&&q.optionExplanations[i].length>0),'feedback mismatch '+q.id);
  require(reviewedSourceDigests.get(q.id)===digest(q),'candidate content differs from reviewed source '+q.id);
  out.push({id:q.id,content_sha256:digest(q),area:q.area,topic:q.topic,subtopic:q.subtopic,level:q.level,reference_match:true,kind:r.kind,decision:'REVIEW',repair:r.repair});
 }
 require(seen.size===byId.size,'missing review IDs');
 return {authority:ledger.authority,reviewed:out.length,reference_matches:out.length,semantic_pass:0,repairs:out.filter(r=>r.repair==='F5_CANDIDATE_REVISED').length,records:out};
}
