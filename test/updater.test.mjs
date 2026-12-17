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
