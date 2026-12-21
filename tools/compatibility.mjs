import { readFileSync, appendFileSync } from 'node:fs';
import { inspectHost } from '../src/enhance/index.mjs';
import { archive } from '../src/core/lib.mjs';
import path from 'node:path';

// Only examine a supplied copy. No installer, network fetch or bundle execution.
const dir=process.argv[2];
const lines=['## Host compatibility'];
if (!dir) {
  lines.push('Synthetic fixtures only. No desktop build was verified.');
} else {
  const file=name=>readFileSync(path.join(dir,'resources',name+'.asar'));
  const app=archive(file('app'));
  const pkg=JSON.parse(app.read('package.json').toString());
  const clean=value=>String(value??'unknown').replace(/[^a-zA-Z0-9._-]/g,'').slice(0,64);
  const {capabilities}=inspectHost(file('server'));
  lines.push('Read-only resource copy · '+clean(pkg.version)+' · '+clean(pkg.t3codeCommitHash));
  for (const [name,present] of Object.entries(capabilities))
    lines.push('- '+name+' · '+(present?'static signature found':'unconfirmed'));
  if(!capabilities.entry)process.exitCode=1;
}
console.log(lines.join('\n'));
if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,lines.join('\n')+'\n');
