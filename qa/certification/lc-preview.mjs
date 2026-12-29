import {preflightLC,scope} from './lc-bank.mjs';
import {digest} from './incremental-index.mjs';
import {validateTeacherBundle} from '../../src/revision-docente.js';
import assert from 'node:assert/strict';
export function previewLC(base){
 const b=validateTeacherBundle(base);
 const all=preflightLC();
 const rows=all.map(q=>({...q,role:q.bankRole,hash:digest(q),candidate_only:true,review_status:'REVIEW_DOCENTE'}));
 const merged=validateTeacherBundle({...b,releases:[...b.releases,{subtopic:scope,per_level:9}],rows:[...b.rows,...rows]});
 assert.equal(new Set(merged.rows.map(r=>r.prompt)).size,new Set(base.rows.map(r=>r.prompt)).size+177);
 return merged;
}
