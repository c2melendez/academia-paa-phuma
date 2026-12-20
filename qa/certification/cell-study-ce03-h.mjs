import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { digest } from './incremental-index.mjs';

const source = 'qa/certification/evidence/ADM-cell-ce03-study-executed-h.json';
const read = path => readFileSync(new URL('../../' + path, import.meta.url));
const blob = bytes => createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');

// VIGENCIA: reviewed renderer-only transition for exact textual Cell receipts.
// Both implementations return '' before any visual dispatch when visual is absent;
// their module prefixes are byte-identical. This is not a new browser observation.
// Never grant compatibility for a visual item or an unknown renderer.
const oldCellRenderer='b47c440b1d7dc6bafd227880f6260bc6a5fc9970';
const newCellRenderer='3b73df410809a2ec30312127abf65f3734f2f0f0';
export function matchesCellTextRenderer(bytes,expected,item){
 return expected===oldCellRenderer&&blob(bytes)===newCellRenderer&&
  item?.area==='naturales'&&item?.subtopic==='Célula'&&
  ['estudio','simulacro'].includes(item?.bankRole)&&
  typeof item.id==='string'&&item.id.startsWith('adm-'+item.bankRole+'-celula-')&&
  item.visual==null;
}

export function observeCe03StudyH(reader = read) {
  return observeBrowser(readReceipt(reader,source,'192a832660dfd000040d13a7e776352c56da91e4'),source,reader,2);
}

export function observeFiveStudyH(reader=read){
 const path='qa/certification/evidence/ADM-cell-study-five-h.json';
 const receipt=readReceipt(reader,path,'b6ab471224e89571bd340bf8d22175c906806946');
 assert.equal(receipt.authority,'EXECUTED_FIVE_CELL_STUDY_H_SUBCHECK_NO_PASS');
 assert.deepEqual(receipt.summary,{ids:5,response_paths:20,correct:5,distractor:15,new_pass:0});
 return observeBrowser(receipt,path,reader,5);
}

function readReceipt(reader,path,pin){
 const bytes=reader(path);
 assert.equal(blob(bytes),pin,'stale CE-03 H receipt');
 return JSON.parse(bytes);
}

function observeBrowser(receipt,source,reader,count){
  assert.equal(receipt.conclusion,'success');
  if(count===2)assert.equal(receipt.authority, 'EXECUTED_CE03_STUDY_H_SUBCHECK_NO_PASS');
  let rendererTransition = null;
  const matchingDependencies = Object.entries(receipt.pins).every(([path, hash]) => {
    if(path==='data/questionBank.js')return true;
    try {
      const bytes=reader(path);
      if(blob(bytes)===hash)return true;
      if(path==='src/visualRenderer.js'&&hash===oldCellRenderer&&blob(bytes)===newCellRenderer){
        rendererTransition={bytes,expected:hash};return true;
      }
      return false;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      return false;
    }
  });
  if (!matchingDependencies) return () => null;

  const records = new Map(receipt.records.map(row => [row.id, row]));
  assert.equal(records.size,count);
  return item => {
    const row = records.get(item.id);
    if (!row || item.bankRole !== 'estudio' || row.content_hash !== digest(item)) return null;
    if(rendererTransition&&!matchesCellTextRenderer(rendererTransition.bytes,rendererTransition.expected,item))return null;
    if(count===5){
      assert.equal(row.all_option_paths[0],item.correct);
      assert.deepEqual([...row.all_option_paths].sort(),[0,1,2,3]);
    }
    assert.deepEqual(
      [row.correct_path, row.distractor_path, count===5?row.all_option_paths.length===4:row.all_distractors, row.fixture_only, row.new_pass],
      [true, true, true, true, 0],
    );
    return {
      status: 'ASSESSED_SUFFICIENT',
      score: 3,
      reason: 'Las cuatro alternativas se ejecutaron en la proyección aislada de Estudio, con teclado, foco y explicación específica.',
      evidence: [{
        source_ref: source,
        content_hash: row.content_hash,
        checkout: receipt.checkout,
        run: receipt.run,
        job: receipt.job,
        artifact: receipt.artifact,
        fixture_only: true,
        ...(rendererTransition?{dependency_compatibility:'EXACT_TEXT_ONLY_RENDERER_TRANSITION_NO_NEW_H'}:{}),
      }],
    };
  };
}
