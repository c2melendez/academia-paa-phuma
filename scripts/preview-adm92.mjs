// Private QA only. Materialize the candidate outside the checkout and Pages.
// Run from a clean repository root after checkout. Never publish this tree.
import {execFileSync as run} from 'node:child_process';
import {mkdtempSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';

const patch='qa/certification/adm92-preview.patch';
const sha=run('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const target=mkdtempSync(join(tmpdir(),'adm92-'));
const tree=run('git',['ls-tree','-rz',sha],{encoding:'utf8',maxBuffer:8*1024**2});
for(const entry of tree.split('\0').filter(Boolean)){
  const [meta,path]=entry.split('\t');
  if(!/^100(644|755) blob /.test(meta))throw Error('Unexpected repository entry: '+path);
  const bytes=readFileSync(path);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==meta.split(' ')[2])throw Error('Local changes: '+path);
  const out=join(target,path);
  mkdirSync(dirname(out),{recursive:true});
  writeFileSync(out,bytes,{mode:meta.startsWith('100755')?0o755:0o644});
}
for(const flags of [['--check'],[]])run('git',['apply',...flags,patch],{cwd:target,stdio:'inherit'});
console.log(JSON.stringify({target,sha,authority:'PRIVATE_PREVIEW_ONLY_NO_PASS_NO_DEPLOY'}));
