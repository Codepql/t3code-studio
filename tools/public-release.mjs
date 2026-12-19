import { appendFileSync, readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { releaseStatus } from '../src/enhance/release-status.mjs';

const { name, version } = JSON.parse(readFileSync('package.json','utf8'));
const log = line => {
  console.log(line);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY,line + '\n\n');
};
log('### ' + name + '@' + version);
log(process.env.ALREADY_PUBLISHED === 'true' ? 'Publish skipped (version exists).' : 'Publish command succeeded.');
let ready = false;
for (let attempt = 0; attempt < 4; attempt++) {
  if (attempt) await delay(10000);
  const time = new Date().toISOString();
  try {
    const response = await fetch('https://registry.npmjs.org/' + encodeURIComponent(name) + '/latest', {
      redirect:'error', cache:'no-store', signal:AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      log(time + ' · Public registry HTTP ' + response.status);
      continue;
    }
    const meta = await response.json();
    ready = meta.name === name && releaseStatus(meta,version) === 'current';
    const latest = /^[0-9A-Za-z.+-]{1,64}$/.test(meta.version) ? meta.version : 'invalid';
    log(time + ' · latest ' + latest + ' · CLI ' + (ready ? 'bin/t3code-studio.mjs verified' : 'target not confirmed'));
    if (ready) break;
  } catch { log(time + ' · Public registry unavailable.'); }
}
log(ready ? '**Public install metadata verified.**' : '**Pending public confirmation. Check npm before retrying publication.**');
if (!ready) console.log('::warning::Public npm availability not confirmed. Do not automatically republish.');
