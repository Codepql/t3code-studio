import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

test('update launcher exits before desktop shutdown while the installer survives', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 't3zh-update-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const helper = path.join(dir, 'update.mjs');
  const source = fs.readFileSync(new URL('../src/core/updater.mjs', import.meta.url), 'utf8');
  // Substitute only the installation task. No npm, desktop or real installation.
  fs.writeFileSync(helper, source.replace(/async function update\([\s\S]*?\n\}/, `
    async function update() {
      fs.writeFileSync('worker', String(process.pid));
      process.send('ready');
      process.disconnect();
      for (let i = 0; i < 100 && !fs.existsSync('closed'); i++) await delay(50);
      if (fs.existsSync('closed')) fs.writeFileSync('resumed', 'yes');
    }`));
  const launcher = fork(helper, ['install', dir, '1.0.0', String(process.pid)], {
    cwd: dir, execArgv: [], windowsHide: true,
  });
  const exit = once(launcher, 'exit');
  const [status] = await once(launcher, 'message');
  assert.equal(status, 'ready');
  assert.notEqual(Number(fs.readFileSync(path.join(dir, 'worker'))), launcher.pid);
  assert.equal((await exit)[0], 0);
  fs.writeFileSync(path.join(dir, 'closed'), '');
  for (let i = 0; i < 60 && !fs.existsSync(path.join(dir, 'resumed')); i++) await delay(50);
  assert.ok(fs.existsSync(path.join(dir, 'resumed')));
});

test('installer verifies the upgraded archive before requesting restart',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-worker-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true,maxRetries:3}));
  const { createHash }=await import('node:crypto');
  const digest=text=>createHash('sha256').update(text).digest('hex');
  const install=path.join(dir,'app'),data=path.join(dir,'data');
  const target=path.join(install,'resources','server.asar');
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.mkdirSync(path.join(data,'backups'),{recursive:true});
  fs.writeFileSync(target,'old');
  fs.writeFileSync(path.join(install,'T3 Code.exe'),'fixture');
  fs.writeFileSync(path.join(data,'backups',digest('original')+'.server.asar'),'original');
  const state=path.join(data,'state.json');
  fs.writeFileSync(state,JSON.stringify({target,originalSha256:digest('original'),patchedSha256:digest('old')}));
  const cli=path.join(dir,'fixture.mjs');
  fs.writeFileSync(cli,`import fs from 'node:fs';
    fs.writeFileSync(${JSON.stringify(target)},'new');
    fs.writeFileSync(${JSON.stringify(state)},JSON.stringify({status:'applied',packageVersion:'1.0.0',patchedSha256:'${digest('new')}'}));`);
  const helper=path.join(dir,'worker.mjs');
  // Stub only network resolution and desktop process boundaries.
  const source=fs.readFileSync(new URL('../src/core/updater.mjs',import.meta.url),'utf8')
    .replace('await downloadRelease(folder, version)',()=>JSON.stringify(cli))
    .replace('process.kill(pid, 0)',"(()=>{throw Object.assign(Error(),{code:'ESRCH'})})()")
    // The detached process can outlive the test. Keep its working directory
    // outside the fixture so Windows can release the installation directory.
    .replace('spawn(executable, [], { cwd: install,',
      "spawn(process.execPath, ['-e','void 0'], { cwd: path.dirname(path.dirname(data)),");
  fs.writeFileSync(helper,source);
  const worker=fork(helper,[install,data,'1.0.0','123','--install-release'],{cwd:dir,execArgv:[],windowsHide:true});
  const exit=once(worker,'exit');
  assert.equal((await once(worker,'message'))[0],'ready');
  assert.equal((await exit)[0],0);
  const stages=fs.readFileSync(path.join(data,'update.log'),'utf8').trim().split('\n').map(line=>JSON.parse(line).stage);
  assert.deepEqual(stages.slice(-2),['安装完成','已启动桌面进程']);
});
