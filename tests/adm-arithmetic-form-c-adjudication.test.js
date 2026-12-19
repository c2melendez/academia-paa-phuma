import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildFormCAdjudication,verifyFormCAdjudication,EVIDENCE_PATH,OBSERVED_PATH} from '../qa/certification/adm-arithmetic-form-c-adjudication.mjs';

const observed=JSON.parse(readFileSync(OBSERVED_PATH,'utf8'));
const doc=JSON.parse(readFileSync(EVIDENCE_PATH,'utf8'));

test('C forma: 20 señales R207/R208 con decisión individual REVIEW_NO_PASS por ID y huella',()=>{
 assert.deepEqual(verifyFormCAdjudication(doc,{observed}),{signals:20,unique_length_extreme:19,unique_format_class:1,reviewed:20,review_no_pass:20,pass:0,fail:0,new_pass:0,active:false});
 assert.deepEqual(buildFormCAdjudication(observed),doc);
 const signalIds=observed.records.filter(r=>r.form_signal).map(r=>r.id).sort();
 assert.deepEqual(doc.records.map(r=>r.id),signalIds);
 for(const r of doc.records){
  const src=observed.records.find(x=>x.id===r.id);
  assert.equal(r.content_hash,src.content_hash);
  assert.equal(r.family_id,src.family_id);
  assert.equal(r.key,src.key);
  assert.equal(r.decision,'REVIEW_NO_PASS');
  assert.equal(r.C.status,'REVIEW_FORM_SIGNAL');
  assert.equal(r.new_pass,0);assert.equal(r.active,false);
  assert.ok(r.reason.includes(String(r.key)));
 }
 const fmt=doc.records.filter(r=>r.cue==='UNIQUE_FORMAT_CLASS');
 assert.equal(fmt.length,1);
 assert.equal(fmt[0].id,'adm-r207-porcentajes-avanzado-3-5');
 assert.equal(fmt[0].key,'52.5');
});

test('C forma: rechaza omisión, duplicado, huella ajena, PASS, activación y motivo insuficiente',()=>{
 const clone=()=>structuredClone(doc);
 let bad=clone();bad.records.pop();
 assert.throws(()=>verifyFormCAdjudication(bad,{observed}),/Resumen|Registros/);
 bad=clone();bad.records.push(bad.records[0]);
 assert.throws(()=>verifyFormCAdjudication(bad,{observed}),/Resumen|Registros|duplicado/);
 bad=clone();bad.records[0].content_hash='0'.repeat(64);
 assert.throws(()=>verifyFormCAdjudication(bad,{observed}),/Registros/);
 bad=clone();bad.records[0].decision='APTO';
 assert.throws(()=>verifyFormCAdjudication(bad,{observed}),/Registros|no permitida/);
 bad=clone();bad.records[0].new_pass=1;
 assert.throws(()=>verifyFormCAdjudication(bad,{observed}),/Registros|PASS/);
 bad=clone();bad.summary.pass=1;
 assert.throws(()=>verifyFormCAdjudication(bad,{observed}),/Resumen|PASS/);
 bad=clone();bad.summary.active=true;
 assert.throws(()=>verifyFormCAdjudication(bad,{observed}),/Resumen|PASS/);
 bad=clone();bad.authority='ACTIVE';
 assert.throws(()=>verifyFormCAdjudication(bad,{observed}),/Autoridad/);
 bad=clone();bad.records[0].reason='señal de forma';
 assert.throws(()=>verifyFormCAdjudication(bad,{observed}),/Registros|Motivo/);
 // Observación alterada: una señal menos ya no produce 20.
 const obsBad=structuredClone(observed);
 obsBad.records.find(r=>r.form_signal).form_signal=false;
 assert.throws(()=>buildFormCAdjudication(obsBad),/20 señales/);
});
