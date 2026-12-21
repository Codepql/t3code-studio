import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { sha, injectArchive, archive } from '../src/core/lib.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const cli = path.join(root, 'bin', 't3code-studio.mjs');
function run(args, env = {}) {
  return spawnSync(process.execPath, [cli, ...args], {
    encoding: 'utf8', env: { ...process.env, ...env }
  });
}
function copyTool(tool) {
  fs.cpSync(path.join(root, 'src/enhance'), path.join(tool, 'src/enhance'), { recursive: true });
  for (const file of ['package.json', 'src/core/patch.mjs', 'src/core/lib.mjs', 'src/core/updater.mjs',
    'src/core/file-users.mjs','src/core/desktop-monitor.ps1']) {
    fs.copyFileSync(path.join(root, file), path.join(tool, file));
  }
}

function asar(files) {
  const tree = { files: {} }, parts = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const bytes = Buffer.from(content);
    tree.files[name] = { size: bytes.length, offset: String(offset) };
    parts.push(bytes);
    offset += bytes.length;
  }
  const json = Buffer.from(JSON.stringify(tree));
  const payloadSize = Math.ceil((4 + json.length) / 4) * 4;
  const header = Buffer.alloc(12 + payloadSize);
  header.writeUInt32LE(4, 0);
  header.writeUInt32LE(4 + payloadSize, 4);
  header.writeUInt32LE(payloadSize, 8);
  header.writeUInt32LE(json.length, 12);
  json.copy(header, 16);
  return Buffer.concat([header, ...parts]);
}

test('CLI validates commands and options before accessing an installation', () => {
  assert.equal(run(['--help']).status, 0);
  for (const args of [['bad'], ['apply', '--instal-dir', 'x'], ['check', '--data-dir'], ['status', '--data-dir', 'a', '--data-dir', 'b']]) {
    assert.equal(run(args).status, 2);
  }
});

test('missing installation produces an actionable error without a stack trace', () => {
  const result = run(['check', '--install-dir', path.join(root, 'does-not-exist')]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /操作停止/);
  assert.doesNotMatch(result.stderr, /at ModuleJob/);
});

test('npm CLI lifecycle keeps backups outside tool files and restores across tool builds', t => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 't3zh-test-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const tool = path.join(temp, 'tool'), install = path.join(temp, 'app');
  const data = path.join(temp, 'persistent-data');
  fs.mkdirSync(path.join(tool, 'src', 'core'), { recursive: true });
  fs.mkdirSync(path.join(tool, 'src', 'enhance'), { recursive: true });
  fs.mkdirSync(path.join(install, 'resources'), { recursive: true });
  copyTool(tool);
  // Fixture isolates archive/backup behavior from OS process enumeration.
  fs.writeFileSync(path.join(tool, 'src', 'core', 'platform.mjs'), `
    import path from 'node:path';
    export const detectInstallDir = value => value;
    export const resourcesDir = value => path.join(value, 'resources');
    export const appExecutable = value => path.join(value, 'app');
    export const ensureClosed = () => {};
    export const signatureWarning = () => null;
  `);
  const assets = 'apps/server/dist/client/assets/';
  const source = 'const ui = {title: "Hello"};';
  const original = asar({
    'apps/server/dist/bin.mjs': '#!/usr/bin/env node\nexport {};',
    'apps/server/dist/client/index.html': '<script type="module" src="/assets/index-AbCd1234.js"></script>',
    [assets + 'index-AbCd1234.js']: 'console.log("boot");\n//# sourceMappingURL=index-AbCd1234.js.map',
    [assets + 'ui-AbCd1234.js']: source,
    'untouched.txt': 'keep me',
  });
  const target = path.join(install, 'resources', 'server.asar');
  fs.writeFileSync(target, original);
  fs.writeFileSync(path.join(install, 'resources', 'app.asar'), asar({ 'package.json': JSON.stringify({ version: '0.1.8', t3codeCommitHash: 'fixture' }) }));
  const env = { T3ZH_HOME: tool, T3ZH_DATA_DIR: data };
  const invoke = command => run([command, '--install-dir', install], env);
  const success = command => {
    const result = invoke(command);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  // A legacy installation has only the original backup and v0.2.2 state.
  const legacy = path.join(temp, '.t3/studio');
  fs.mkdirSync(path.join(legacy, 'backups'), { recursive: true });
  fs.writeFileSync(path.join(legacy, 'backups', sha(original) + '.server.asar'), original);
  const old = Buffer.from('__t3zhCommandLabels');
  fs.writeFileSync(path.join(legacy, 'state.json'), JSON.stringify({
    target, version:'0.1.16', packageVersion:'0.2.2', originalSha256:sha(original), patchedSha256:sha(old)
  }));
  const migrate = cmd => {
    const result = run([cmd, '--install-dir', install], { ...env, HOME:temp, USERPROFILE:temp, T3ZH_DATA_DIR:'' });
    assert.equal(result.status, 0, result.stderr);
  };
  fs.writeFileSync(target, old);
  migrate('restore');
  assert.deepEqual(fs.readFileSync(target), original);
  fs.writeFileSync(target, old);
  migrate('upgrade');
  assert.ok(fs.readFileSync(target).includes(source));
  migrate('restore');
  assert.match(success('auto'), /未写入/);
  assert.match(success('doctor'), /备份/);
  success('check');
  assert.deepEqual(fs.readFileSync(target), original);
  assert.equal(fs.existsSync(data), false);
  assert.match(success('apply'), /t3code-studio restore/);
  const patched = fs.readFileSync(target);
  if (process.platform === 'win32' && fs.existsSync(path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js'))) {
    const { helper } = JSON.parse(fs.readFileSync(path.join(data, 'state.json')));
    assert.equal(helper, 'update-' + sha(fs.readFileSync(path.join(data, helper))) + '.mjs');
    assert.ok(patched.includes('serveUpdates'));
    assert.ok(patched.includes('更新并重启'));
  }
  assert.notDeepEqual(patched, original);
  assert.equal(fs.existsSync(path.join(tool, 'state.json')), false);
  assert.match(success('status'), /已安装增强补丁/);
  success('apply');
  assert.deepEqual(fs.readFileSync(target), patched);
  assert.ok(patched.includes(source));
  const pkg = path.join(tool, 'package.json');
  fs.writeFileSync(pkg, JSON.stringify({ ...JSON.parse(fs.readFileSync(pkg)), version: '1.2.3' }));
  assert.equal(invoke('apply').status, 1);
  const savedPlatform = fs.readFileSync(path.join(tool, 'src/core/platform.mjs'), 'utf8');
  fs.writeFileSync(path.join(tool, 'src/core/platform.mjs'), 'let checks = 0;\n' +
    savedPlatform.replace('ensureClosed = () => {};', 'ensureClosed = () => { if (++checks === 3) throw Error("busy"); };'));
  assert.equal(invoke('upgrade').status, 1);
  assert.deepEqual(fs.readFileSync(target), patched);
  assert.match(success('status'), /已安装增强补丁/);
  fs.writeFileSync(path.join(tool, 'src/core/platform.mjs'), savedPlatform);
  success('upgrade');
  assert.notDeepEqual(fs.readFileSync(target), patched);
  assert.match(success('doctor'), /备份：校验通过/);
  success('rollback');
  assert.deepEqual(fs.readFileSync(target), patched);
  success('upgrade');
  const themeFile = path.join(tool, 'src/enhance/design/themes.mjs');
  const originalTheme = fs.readFileSync(themeFile, 'utf8');
  fs.writeFileSync(themeFile, originalTheme.replace('#6541c7', '#6242c8'));
  assert.equal(invoke('apply').status, 1);
  success('upgrade');
  assert.ok(fs.readFileSync(target).includes('#6242c8'));
  success('restore');
  assert.deepEqual(fs.readFileSync(target), original);
  assert.equal(fs.readdirSync(data).some(file => file.startsWith('update-')), false);
  success('restore');
  assert.equal(invoke('rollback').status, 1);
  success('apply');
  fs.writeFileSync(target, 'updated by app installer');
  assert.equal(invoke('restore').status, 1);
  assert.equal(fs.readFileSync(target, 'utf8'), 'updated by app installer');
  fs.writeFileSync(target, patched);
  // Use the recorded patched bytes so the restore reaches backup verification.
  const state = JSON.parse(fs.readFileSync(path.join(data, 'state.json'), 'utf8'));
  state.patchedSha256 = sha(patched);
  fs.writeFileSync(path.join(data, 'state.json'), JSON.stringify(state));
  fs.writeFileSync(path.join(data, 'backups', sha(original) + '.server.asar'), 'corrupt');
  assert.equal(invoke('restore').status, 1);
  assert.deepEqual(fs.readFileSync(target), patched);
});

test('injection preserves official text and refuses ambiguous client assets', () => {
  const assets = 'apps/server/dist/client/assets/';
  const first = assets+'index-1234.js', second = assets+'index-5678.js';
  const files = { [first]:'const label="Open";', [second]:'const label="打开";' };
  const options = { enhanceScript:'void 0' };
  assert.equal(injectArchive(asar(files),options).patched,null);
  const input = asar({ ...files, 'apps/server/dist/client/index.html':'<script src="/assets/index-1234.js"></script>' });
  const result = archive(injectArchive(input,options).patched);
  assert.ok(result.read(first).toString().startsWith(files[first]));
  assert.equal(result.read(second).toString(),files[second]);
});
