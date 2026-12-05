import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {reviewCurrentCellStudyLocalG} from '../qa/certification/cell-study-local-g-review.mjs';
import {projectCellStudyReservedRepairs} from '../qa/certification/cell-study-reserved-repairs.mjs';
test('R243 exact pinned browser adapter preflight before costly H execution',()=>assert.match(execFileSync(process.execPath,['scripts/audit-cell-study-reserved-repair-browser.mjs','--preflight'],{encoding:'utf8'}),/CELL_RESERVED_H_PREFLIGHT_OK/));
test('R243 full local family review preserves legitimate variants and reserved focus',()=>{
 const r=reviewCurrentCellStudyLocalG();
 assert.equal(r.summary.study,150);assert.equal(r.summary.families,30);assert.ok(r.summary.local_controlled>0);assert.equal(r.summary.local_reserved_focus,1);assert.equal(r.summary.reserved_reviewed,18);assert.equal(r.summary.fixture_sessions,15);
 assert.equal(r.summary.local_distinct+r.summary.local_controlled+r.summary.local_reserved_focus,150);assert.equal(r.summary.full_G_pending,150);assert.equal(r.summary.new_pass,0);assert.equal(r.publication_authorized,false);
 assert.ok(r.records.every(q=>q.G.status==='PARTIAL'&&q.semantic_status==='REVIEW'&&q.new_pass===0));
 assert.deepEqual(r.records.filter(q=>q.local_decision==='REVIEW_RESERVED_FOCUS').map(q=>q.id),['adm-estudio-celula-basico-006']);
 assert.ok(r.capacity.every(c=>c.distinct===50&&c.fixture_only));
 const p=projectCellStudyReservedRepairs();assert.throws(()=>reviewCurrentCellStudyLocalG({projection:{...p,rows:p.rows.map((q,i)=>i===0?{...q,prompt:q.prompt+' alterado'}:q)}}),/stale local G identity/);
 assert.throws(()=>reviewCurrentCellStudyLocalG({reader:p=>p==='data/cellStudyBasicDesigns.js'?Buffer.concat([readFileSync(p),Buffer.from('\n')]):readFileSync(p)}),/stale R243 review dependency/);
 console.log('ADM_CELL_R243_LOCAL_G '+JSON.stringify(r.summary));
 for(const q of r.records)console.log('ADM_CELL_R243_LOCAL_G_ID '+JSON.stringify({id:q.id,content_hash:q.content_hash,local_decision:q.local_decision,reason:q.reason}));
});
