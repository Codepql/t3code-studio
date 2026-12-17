import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const run = promisify(execFile);
const hash = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

// Serialized into the Windows desktop backend. The browser can request only
// the current stable release. It cannot supply paths, package names or commands.
export async function serveUpdates(config) {
  if (!process.argv.includes('--bootstrap-fd')) return;
  const { createServer } = await import('node:http');
  const { readFileSync, mkdirSync } = await import('node:fs');
  const { createHash } = await import('node:crypto');
  const { spawn } = await import('node:child_process');
  const { port, token, node, helper, install, data, version } = config;
  const origin = 't3code://app';
  let busy = false, monitor;
  const phases = new Set(['idle','active','thinking','output','command','agents','approval','input','queued','completed','failed','stopped']);
  function stopMonitor(entry = monitor) {
    if (!entry) return;
    if (monitor === entry) monitor = undefined;
    clearTimeout(entry.lease);
    entry.child.stdin.end();
    const deadline = setTimeout(() => entry.child.kill(), 1800);
    deadline.unref();
    entry.child.once('exit', () => clearTimeout(deadline));
  }
  function monitorRequest(req, res) {
    const owner = req.headers['x-t3zh-monitor'];
    const action = req.headers['x-t3zh-action'];
    if (!config.monitorScript || req.headers.origin !== origin || typeof owner !== 'string' ||
        !/^[a-f0-9-]{36}$/.test(owner) || !['open','sample','close'].includes(action)) return res.writeHead(403).end();
    if (monitor && monitor.owner !== owner) return res.writeHead(409).end();
    if (action === 'close') {
      stopMonitor();
      return res.writeHead(204).end();
    }
    if (action === 'open' && !monitor) {
      try { mkdirSync(data, { recursive: true }); }
      catch { return res.writeHead(503).end(); }
      const powershell = process.env.SystemRoot + '\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
      // Pass only the bundled script as one Unicode argument. Base64 on the command
      // line would exceed CreateProcess's 32,767-character limit as the UI grows.
      const child = spawn(powershell, ['-NoLogo','-NoProfile','-NonInteractive','-STA','-WindowStyle','Hidden',
        '-Command',Buffer.from(config.monitorScript,'base64').toString('utf16le')], {
        windowsHide: true, stdio: ['pipe','pipe','ignore'],
        env: { ...process.env, T3ZH_MONITOR_DATA: data, T3ZH_MONITOR_PARENT: String(process.ppid) },
      });
      const entry = monitor = { owner, child, ready: false, writable: true };
      const startup = setTimeout(() => stopMonitor(entry), 7000);
      startup.unref();
      entry.lease = startup;
      let output = '';
      child.stdout.on('data', data => {
        output = (output + data.toString()).slice(-160);
        if (!entry.ready && /(?:^|\n)ready\r?\n/.test(output)) {
          entry.ready = true;
          clearTimeout(entry.lease);
          entry.lease = setTimeout(() => stopMonitor(entry), 90000);
          entry.lease.unref();
          if (!res.writableEnded) res.writeHead(200).end();
        }
      });
      const finish = () => {
        if (monitor === entry) monitor = undefined;
        clearTimeout(entry.lease);
        if (!res.writableEnded) res.writeHead(503).end();
      };
      child.on('error', finish);
      child.once('exit', finish);
      child.stdin.on('error', () => stopMonitor(entry));
      child.unref();
      child.stdin.unref?.();
      child.stdout.unref?.();
      return;
    }
    if (!monitor?.ready) return res.writeHead(404).end();
    const phase = req.headers['x-t3zh-phase'];
    const active = req.headers['x-t3zh-active'];
    const elapsed = req.headers['x-t3zh-elapsed'];
    const style = req.headers['x-t3zh-style'];
    if (style !== undefined && !/^(?:#[\da-fA-F]{6}\|){5}(zen|pro|ultra)\|(wave|bars|pulse)$/.test(style)) {
      return res.writeHead(400).end();
    }
    if (!phases.has(phase) || !/^\d{1,5}$/.test(active) || !/^(?:-|\d{1,7})$/.test(elapsed)) {
      return res.writeHead(400).end();
    }
    const entry = monitor;
    clearTimeout(entry.lease);
    entry.lease = setTimeout(() => stopMonitor(entry), 90000);
    entry.lease.unref();
    if (entry.writable) {
      entry.writable = entry.child.stdin.write(JSON.stringify({
        phase, active: Number(active), elapsed: elapsed === '-' ? null : Number(elapsed), style,
      }) + '\n');
      if (!entry.writable) entry.child.stdin.once('drain', () => { entry.writable = true; });
    }
    res.writeHead(204).end();
  }
  const server = createServer((req, res) => {
    if (req.headers.host !== '127.0.0.1:' + port || !['/update','/monitor'].includes(req.url) ||
        (req.headers.origin && req.headers.origin !== origin)) {
      res.writeHead(403).end();
      return;
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST');
    res.setHeader('Access-Control-Allow-Headers',
      'X-T3ZH-Key, X-T3ZH-Version, X-T3ZH-Monitor, X-T3ZH-Action, X-T3ZH-Phase, X-T3ZH-Active, X-T3ZH-Elapsed, X-T3ZH-Style');
    if (req.method === 'OPTIONS') return res.writeHead(204).end();
    if (req.url === '/monitor') {
      if (req.method !== 'POST' || req.headers['x-t3zh-key'] !== token || busy) return res.writeHead(403).end();
      return monitorRequest(req, res);
    }
    const latest = req.headers['x-t3zh-version'];
    if (req.method !== 'POST' || req.headers['x-t3zh-key'] !== token ||
        !/^\d{1,8}\.\d{1,8}\.\d{1,8}$/.test(latest) ||
        latest.localeCompare(version, 'en', { numeric: true }) <= 0) {
      return res.writeHead(403).end();
    }
    if (busy) return res.writeHead(409).end();
    try {
      const digest = createHash('sha256').update(readFileSync(helper)).digest('hex');
      if (!helper.endsWith('update-' + digest + '.mjs')) return res.writeHead(503).end();
    } catch { return res.writeHead(503).end(); }
    busy = true;
    stopMonitor();
    const env = { ...process.env };
    delete env.ELECTRON_RUN_AS_NODE;
    delete env.NODE_OPTIONS;
    const worker = spawn(node, [helper, install, data, latest, String(process.ppid)], {
      detached: true, windowsHide: true, stdio: ['ignore', 'ignore', 'ignore', 'ipc'], env,
    });
    worker.once('message', status => {
      if (res.destroyed || status !== 'ready') {
        res.writeHead(502).end();
        return;
      }
      res.writeHead(200).end('ready');
    });
    const finish = () => {
      busy = false;
      if (!res.writableEnded) res.writeHead(502).end();
    };
    worker.once('error', finish);
    worker.once('exit', finish);
    worker.unref();
  });
  server.on('error', () => console.warn('汉化更新助手无法启动，可使用命令行升级。'));
  return server.listen(port, '127.0.0.1').unref();
}

export function updaterConfig(install, data, version) {
  const node = process.execPath;
  const npm = path.join(path.dirname(node), 'node_modules/npm/bin/npm-cli.js');
  if (process.platform !== 'win32' || !fs.existsSync(npm)) return null;
  const helper = path.join(data, 'update-' + hash(fileURLToPath(import.meta.url)) + '.mjs');
  const monitorScript = Buffer.from(fs.readFileSync(new URL('./desktop-monitor.ps1', import.meta.url), 'utf8'), 'utf16le').toString('base64');
  return { install, data, version, node, helper, monitorScript, port: randomInt(49152, 65536), token: randomBytes(32).toString('hex') };
}

export async function downloadRelease(folder, version) {
  const npm = path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
  const options = { cwd: folder, windowsHide: true, timeout: 60000 };
  const registry = '--registry=https://registry.npmjs.org/';
  const name = 't3code-zh-cn';
  const { stdout } = await run(process.execPath, [npm, 'view', name + '@latest', 'version', '--json',
    registry, '--prefer-online', '--fetch-retries=1'], options);
  if (JSON.parse(stdout) !== version) throw Error('最新版本已变化，请重新检查。');
  await run(process.execPath, [npm, 'install', '--prefix', folder, '--ignore-scripts', '--no-audit',
    '--no-fund', '--no-save', '--fetch-retries=1', registry, name + '@' + version], options);
  const root = path.join(folder, 'node_modules', name);
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const cli = path.join(root, 'bin/t3code-zh-CN.mjs');
  if (pkg.name !== name || pkg.version !== version || !fs.existsSync(cli)) throw Error('升级包校验失败。');
  return cli;
}

async function update(install, data, version, pid) {
  const folder = fs.mkdtempSync(path.join(data, 'release-'));
  const executable = path.join(install, 'T3 Code (Beta).exe');
  try {
    const cli = await downloadRelease(folder, version);
    const statePath = path.join(data, 'state.json');
    const previous = fs.readFileSync(statePath, 'utf8');
    const state = JSON.parse(previous);
    const target = path.join(install, 'resources/server.asar');
    if (state.target !== target || !/^[a-f0-9]{64}$/.test(state.originalSha256) ||
        hash(target) !== state.patchedSha256 ||
        hash(path.join(data, 'backups', state.originalSha256 + '.server.asar')) !== state.originalSha256 ||
        !fs.existsSync(executable)) throw Error('当前安装或原始备份已变化。');
    process.send('ready');
    process.disconnect();
    const deadline = Date.now() + 60000;
    while (true) {
      try { process.kill(pid, 0); }
      catch (error) {
        if (error.code === 'ESRCH') break;
        throw error;
      }
      if (Date.now() >= deadline) return;
      await delay(500);
    }
    try {
      if (fs.readFileSync(statePath, 'utf8') !== previous || hash(target) !== state.patchedSha256) {
        throw Error('退出期间安装资源已变化。');
      }
      const env = { ...process.env };
      delete env.T3ZH_HOME;
      await run(process.execPath, [cli, 'upgrade', '--install-dir', install, '--data-dir', data],
        { windowsHide: true, cwd: folder, env });
    } catch {
      await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
        "Add-Type -AssemblyName PresentationFramework; [System.Windows.MessageBox]::Show('汉化包更新失败，请重新检查更新。','T3 Code')"],
      { windowsHide: true });
    } finally {
      spawn(executable, [], { cwd: install, detached: true, stdio: 'ignore' }).unref();
    }
  } finally {
    fs.rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
  }
}

if (process.send && process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [install, data, version, pid] = process.argv.slice(2);
  await update(install, data, version, Number(pid)).catch(() => {
    if (process.connected) process.send('failed');
    process.exitCode = 1;
  });
}
