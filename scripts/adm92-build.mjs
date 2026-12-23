// Assemble the release without altering the SHA-bound M4 source or vendor.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {notation} from './adm92-ams.mjs';

export function amsSurface(source) {
  const start=source.indexOf('const atoms =');
  const end=source.indexOf('// Keep the source');
  assert(start>0 && end>start);
  const grammar=readFileSync('scripts/adm92-ams.mjs','utf8');
  assert(grammar.includes("import temml from '../src/vendor/temml.mjs';"));
  const body=grammar.replace("import temml from '../src/vendor/temml.mjs';",'');
  const sample='En una mezcla de razón a:b, la fracción es a/(a+b). Con razón concentrado:agua 2:5 y razón 1:3.';
  const parts=notation(sample);
  assert.deepEqual(parts.filter(p=>p.math).map(p=>p.raw),['a:b','a/(a+b)','2:5','1:3']);
  assert.match(parts.find(p=>p.raw==='a/(a+b)').math,/<mfrac>/);
  for(const [text,tag] of [['√(4/25) − (3/5 − 1/5)','msqrt'],['(−2)²','msup'],['CO₂','msub'],['NAD⁺','msup'],['42 × 2/7 = 12','mfrac'],['(3−1)/(2×4)','mfrac'],['escala 1:n','mo'],['32 %','mi']]){
    const p=notation(text);
    assert.equal(p.map(v=>v.raw).join(''),text);
    assert(p.some(v=>v.math?.includes('<'+tag)),text);
    const failed=notation(text,()=>{throw Error('offline')});
    assert.deepEqual(failed,[{raw:text}]);
  }
  for (const [source,expected] of [
    ['Completa 3/4 = ?/16?', '\\dfrac{3}{4}=\\dfrac{?}{16}'],
    ['(2/7 L + 3/8 L)', '(\\dfrac{2}{7}\\,\\mathrm{L}+\\dfrac{3}{8}\\,\\mathrm{L})'],
  ]) {
    const parts=notation(source);
    assert.equal(parts.map(p=>p.raw).join(''),source);
    assert.deepEqual(parts.filter(p=>p.tex).map(p=>p.tex),[expected]);
    assert.equal(parts.find(p=>p.tex).math.match(/<mfrac>/g).length,2);
    assert.deepEqual(notation(source,()=>{throw Error('offline')}),[{raw:source}]);
  }
  assert.deepEqual(notation('¿Cuánto?'),[{raw:'¿Cuánto?'}]);
  assert.equal(notation('L 25 + L 10')[0].tex,'\\mathrm{L}\\,25+\\mathrm{L}\\,10');
  const long='(11 − 5) × x = 115 − 6 − 5 × 11';
  const terms=notation(long);
  assert.equal(terms.map(t=>t.raw).join(''),long);
  assert(terms.filter(t=>t.tex).length>1);
  assert(terms.some(t=>t.raw==='(11 − 5)' && t.math));
  for(const s of ['hora 12:30','fecha 7/11','2026/12/22','x/12/34','√2/3','12.5/4/2','ADN','ATP','3 cm'])
    assert.deepEqual(notation(s),[{raw:s}]);
  // overflow-x:auto also makes the vertical axis scrollable. Chrome
  // counts MathML ink outside the line box, adding arrows beside fractions.
  // Keep the breakpoints from lines() and let ascenders/descenders paint.
  const surface=source.slice(end);
  const scroll='overflow-x:auto;padding-block:0.1em';
  assert.equal(surface.split(scroll).length,2);
  const inline=surface.replace(scroll,'overflow:visible;padding-block:0.3em')
    .replace('Scrollable MathML','Decorative MathML');
  assert(!inline.includes('overflow-x:auto'));
  return source.slice(0,start)+body+'\n'+inline;
}
