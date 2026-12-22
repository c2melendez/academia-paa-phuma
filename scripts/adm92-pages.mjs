// The public projector consumes only the approved shell and CSS changes.
// The controlled browser continues to compare the original with this surface.
import {amsSurface} from './adm92-build.mjs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {digest} from '../qa/certification/incremental-index.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const reviewed={
 'src/main.js':'e75615957ebae6f0b0ef6addea82833886f50eacc281099def3f6ede0cf335f5',
 'src/style.css':'b15eb02eebb9649fb38fee4464b55c7e5382e242cb66dd33318f47cf0c6031a9',
 'index.html':'f432468987a5459cdfdab5501f2454aaa336f16310ef5bb598a46e0144f41179',
 'src/format.mjs':'b120d1db211f8a621bc5cf384eb2b02339e86cebdd0a1a27a3a030f0b328eaef',
 'src/notation.mjs':'f56ba5804551cca4dc9b0c2b6efd81fa98c4fd09fb276998e2d424936a2e1b0e',
 'src/vendor/temml.mjs':'315eed1afbc94393ef828f5ff541b5af49f3a0cb4d66d4824b8a4d0fec065a57'
};
export const technicalReceipt='880a0f7b60820989829c2224b76ca8dce6e3f7950d77a11654f4fc727e7e90ec';
export function reviewedSurface(app){
 assert.equal(hash(app),reviewed['src/main.js']);
 const patch=resolve('qa/certification/adm92-preview.patch');
 assert.equal(hash(readFileSync(patch)),'af5ce15ba087060decbc4ea24b5193879db88b21d43d42dd15ef4ccd2823b3e5');
 const dir=mkdtempSync(resolve(tmpdir(),'adm92-pages-'));
 try{
  mkdirSync(resolve(dir,'src'));
  for(const file of ['src/main.js','src/style.css'])writeFileSync(resolve(dir,file),readFileSync(file));
  execFileSync('git',['apply',patch],{cwd:dir});
  const shell=s=>s.slice(s.indexOf('function shell(content)'),s.indexOf('function home()'));
  const before=readFileSync('src/main.js','utf8'),after=readFileSync(resolve(dir,'src/main.js'),'utf8');
  const prefix="import {present} from './format.mjs';\n";
  assert.equal(after,prefix+before.replace(shell(before),shell(after)));
  assert.equal(app.split(shell(before)).length,2);
  const css=readFileSync(resolve(dir,'src/style.css'));
  assert.equal(hash(css),'b445c3aab7d1f3dfe4f81c055fc63da2951a32f898b9467087416b007a273bfb');
  // Bind the responsive exam grid independently of the original M4 evidence.
  const responsive=Buffer.concat([css,Buffer.from(`@media (max-width: 720px) {
  .exam-layout { grid-template-columns: minmax(0, 1fr); }
  .exam-layout .question-grid { grid-template-columns: repeat(auto-fit, minmax(2rem, 1fr)); }
  .exam-layout .question-grid button { min-width: 0; padding-inline: 0; min-height: 2rem; }
}
`)]);
  assert.equal(hash(responsive),'2cead7dbf58a684f3c1af0edef3247f203ef94b198dff636c9dcd8fcd4337133');
  return {app:prefix+app.replace(shell(before),shell(after)),css:responsive};
 }finally{rmSync(dir,{recursive:true,force:true})}
}
export function proportionsIndex(bank){
 const rows=bank.filter(q=>q.subtopic==='Proporciones').map(q=>[q.id,digest(q),q.bankRole??'estudio']).sort();
 assert.equal(new Set(rows.map(r=>r[0])).size,174);
 assert.equal(rows.length,174);
 assert.equal(rows.filter(r=>r[2]==='estudio').length,150);
 assert.equal(digest(rows),'ec8add547e3d641e8b58f17aeeed22592a6da0d47f5d556d10d24721faa9a2a7');
 return digest(rows);
}
export function publishPresentation(root,bank,checkout){
 assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),checkout);
 const source=f=>resolve(root,f);
 for(const [f,h] of Object.entries(reviewed))assert.equal(hash(readFileSync(source(f))),h,f);
 const retained=proportionsIndex(bank);
 const {app,css}=reviewedSurface(readFileSync(source('src/main.js'),'utf8'));
 writeFileSync(source('src/main.js'),app);
 const notation=amsSurface(readFileSync(source('src/notation.mjs'),'utf8'));
 const finalStyle=Buffer.concat([css,Buffer.from(`
/* Limit intrinsic math width in grid panels and flex answers at 200%. */
.question-panel, .options, .option, .option > span, .feedback { min-width: 0; }
[data-adm92] { display: inline-block; max-width: 100%; vertical-align: middle; }
.question-panel { overflow-wrap: anywhere; }
.option { overflow-wrap: anywhere; }
.option > .letter { flex-shrink: 0; }
.question-panel .option[data-action="exam-answer"], .question-panel div.option { display: block; }
.question-panel .option[data-action="exam-answer"] > .letter, .question-panel div.option > .letter {
  display: inline-flex; vertical-align: middle; margin-inline-end: .6rem;
}
`)]);
 writeFileSync(source('src/notation.mjs'),notation);
 writeFileSync(source('src/style.css'),finalStyle);
 const receipt={checkout,revision:'ADM-9.2-20261222',run:51005757246,technicalReceipt,retained,
    main:hash(app),style:hash(finalStyle),ams:hash(notation),new_pass:0};
 writeFileSync(source('adm92.json'),JSON.stringify(receipt));
 console.log('ADM92_PAGES',receipt);
}
