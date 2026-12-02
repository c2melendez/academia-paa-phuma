// Read-only recovery of successful *push* provenance from GitHub's own API.
// No credentials or response bodies are logged. Reuse current CI; no new workflow.
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
const repository=process.env.GITHUB_REPOSITORY,token=process.env.GH_TOKEN;
assert.equal(repository,'c2melendez/academia-paa-phuma');assert.ok(token);
const checkout='974f2a4a48547db6960b27a23c94b5363a6f45ef';
const api=async path=>{const r=await fetch('https://api.github.com/repos/'+repository+path,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});assert.ok(r.ok,'GitHub API '+r.status);return r.json();};
const runs=(await api('/actions/workflows/deploy.yml/runs?event=push&head_sha='+checkout+'&per_page=100')).workflow_runs;
const matches=runs.filter(r=>r.head_sha===checkout&&r.event==='push'&&r.status==='completed'&&r.conclusion==='success');
assert.ok(matches.length,'No successful push proof for the exact published SHA');
const r=matches[0],jobs=(await api('/actions/runs/'+r.id+'/jobs?per_page=100')).jobs;
const validate=jobs.find(j=>j.name==='validate'&&j.conclusion==='success'),browser=jobs.find(j=>j.name==='browser-adm'&&j.conclusion==='success');
assert.ok(validate&&browser);assert.ok(browser.steps.some(s=>s.name==='Exercise all 150 published Proporciones in the same browser job'&&s.conclusion==='success'));
const artifacts=(await api('/actions/runs/'+r.id+'/artifacts?per_page=100')).artifacts;
const artifact=artifacts.find(a=>a.name==='adm-r184-proportions-published-browser-h'&&!a.expired);assert.ok(artifact);
const receipt={authority:'OBSERVED_GITHUB_PUSH_PROOF_NO_PASS',repository,checkout,event:r.event,conclusion:r.conclusion,run:r.id,validate_job:validate.id,browser_job:browser.id,artifact:artifact.id};
mkdirSync('reports',{recursive:true});writeFileSync('reports/adm-r189-push-proof.json',JSON.stringify(receipt,null,2)+'\n');console.log('ADM_R189_PUSH '+JSON.stringify(receipt));
