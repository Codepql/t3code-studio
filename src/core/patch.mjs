import os from 'node:os';
import { tintCapy } from '../enhance/design/capy-look.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { archive, injectArchive, PATCH_MARKER, sha } from './lib.mjs';
import { buildEnhanceExpression, packageVersion } from '../enhance/index.mjs';
import { serveUpdates, updaterConfig } from './updater.mjs';
import { detectInstallDir, ensureClosed, resourcesDir, signatureWarning } from './platform.mjs';

// Electron normally exposes .asar paths as virtual directories. We must read
// and atomically replace the raw archive file, just as standalone Node does.
if (process.versions.electron) process.noAsar = true;

const home = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const mode = process.argv[2] || 'status';
const installDir = detectInstallDir(process.argv[3]);
if (!installDir) throw Error('未找到 T3 Code 安装目录，请使用 --install-dir <安装目录>（直接运行 patch.mjs 时传入第 3 个参数），或设置 T3ZH_INSTALL_DIR。');
const resources = resourcesDir(installDir);
const target = path.join(resources, 'server.asar');
const studio = path.join(os.homedir(), '.t3', 'studio');
const dataRoot = path.resolve(process.env.T3ZH_DATA_DIR || studio);
const legacy = path.join(os.homedir(), '.t3', 'localization', 'zh-CN');
const stateFile = path.join(dataRoot, 'state.json');
const sourceHash = root => fs.readdirSync(root, { withFileTypes: true })
  .sort((a,b) => a.name.localeCompare(b.name, 'en'))
  .map(entry => {
    const file = path.join(root, entry.name);
    return [entry.name, entry.isDirectory() ? sourceHash(file) : sha(fs.readFileSync(file))];
  });
const rulesSha256 = sha(JSON.stringify([packageVersion, sourceHash(path.join(home, 'src'))]));
function readState(currentHash, stateFile) {
  if (!fs.existsSync(stateFile)) return null;
  const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
  // If interrupted between preparing the record and swapping the archive,
  // select the record matching the bytes that are actually installed.
  if (state.status === 'prepared' && state.previous?.patchedSha256 === currentHash) return state.previous;
  return state;
}
const atomicJson = (file, value) => {
  fs.writeFileSync(file + '.tmp', JSON.stringify(value, null, 2) + '\n', { flag: 'w' });
  fs.renameSync(file + '.tmp', file);
};
function appVersion() {
  try {
    const pkg = JSON.parse(archive(fs.readFileSync(path.join(resources, 'app.asar'))).read('package.json'));
    return { version: pkg.version || '未知', commit: pkg.t3codeCommitHash || '未知' };
  } catch {
    return { version: '未知', commit: '未知' };
  }
}
function checkStateTarget(state) {
  if (path.resolve(state.target).toLowerCase() !== target.toLowerCase()) throw Error('备份对应其他安装位置，已停止。');
}
function backupPath(hash, root = dataRoot) {
  if (!/^[a-f0-9]{64}$/.test(hash)) throw Error('备份哈希格式无效，已停止。');
  return path.join(root, 'backups', hash + '.server.asar');
}
function removeHelper(name) {
  if (!/^update-[\da-f]{64}\.mjs$/.test(name)) return;
  const file = path.join(dataRoot, name);
  try {
    if (fs.existsSync(file) && name === 'update-' + sha(fs.readFileSync(file)) + '.mjs') fs.unlinkSync(file);
  } catch { console.warn('旧更新助手暂时被占用，已保留。'); }
}
async function swap(buffer, expectedCurrentHash) {
  // Same-directory rename replaces the archive without an interval where it is absent.
  const temp = target + '.t3zh-' + process.pid + '.tmp';
  try {
    fs.writeFileSync(temp, buffer, { flag: 'wx' });
    if (sha(fs.readFileSync(temp)) !== sha(buffer)) throw Error('临时文件写入校验失败。');
    ensureClosed(installDir);
    const current = fs.readFileSync(target);
    if (sha(current) !== expectedCurrentHash) throw Error('资源在操作期间发生变化，已停止。');
    let locked;
    for (let attempt = 0; attempt < 12; attempt++) {
      try {
        if (attempt && sha(fs.readFileSync(target)) !== expectedCurrentHash) throw Error('资源已变化。');
        fs.renameSync(temp, target);
        locked = null;
        break;
      } catch (error) {
        if (!['EPERM', 'EBUSY', 'EACCES'].includes(error.code)) throw error;
        locked = error;
        await delay(150 * (attempt + 1));
      }
    }
    if (locked) throw Error('资源仍被占用，未替换。请完全退出 T3 Code 后重试。');
  } finally {
    try { if (fs.existsSync(temp)) fs.unlinkSync(temp); } catch { /* 保留临时文件，避免覆盖最后的错误信息。 */ }
  }
}
try {
  if (!['status', 'check', 'apply', 'restore', 'upgrade'].includes(mode)) throw Error('用法：patch.mjs status|check|apply|restore|upgrade [安装目录]');
  if (!fs.existsSync(target)) throw Error('未找到 T3 Code 资源：' + target);
  const warning = signatureWarning();
  if (warning && mode !== 'status') console.warn('提示：' + warning);
  let original = fs.readFileSync(target);
  const currentHash = sha(original);
  const usingLegacy = dataRoot === studio && !fs.existsSync(stateFile) && fs.existsSync(path.join(legacy, 'state.json'));
  const recordRoot = usingLegacy ? legacy : dataRoot;
  const state = readState(currentHash, path.join(recordRoot, 'state.json'));
  const patchedByUs = () => state && currentHash === state.patchedSha256;
  if (mode === 'upgrade' && patchedByUs()) {
    checkStateTarget(state);
    ensureClosed(installDir);
    const backup = fs.readFileSync(backupPath(state.originalSha256, recordRoot));
    if (sha(backup) !== state.originalSha256) throw Error('备份校验失败，未执行升级。');
    original = backup;
  }
  const { version, commit } = appVersion();
  if (mode === 'status') {
    const status = patchedByUs() ? '已安装增强补丁（T3 Code ' + state.version + '）'
      : original.includes(PATCH_MARKER) ? '资源含有增强补丁痕迹，但没有对应的安装记录'
      : '官方资源（T3 Code ' + version + '），可安装增强补丁';
    console.log(status + '\n资源：' + target + '\n备份和状态目录：' + recordRoot + '\nSHA256：' + currentHash);
  } else if (mode === 'restore') {
    if (!state) throw Error('没有安装记录，未执行恢复。');
    checkStateTarget(state);
    if (currentHash === state.originalSha256) {
      console.log('已经是原始官方资源，无需恢复。');
    } else {
      if (currentHash !== state.patchedSha256) throw Error('资源已更新或被修改。为避免旧备份覆盖新版，未执行恢复。\n若 T3 Code 已自动更新，新版本本身为官方资源，无需恢复。');
      ensureClosed(installDir);
      const backup = fs.readFileSync(backupPath(state.originalSha256, recordRoot));
      if (sha(backup) !== state.originalSha256) throw Error('备份校验失败，未执行恢复。');
      await swap(backup, currentHash);
      if (!usingLegacy) atomicJson(stateFile, { ...state, status: 'restored', restoredAt: new Date().toISOString() });
      if (!usingLegacy) removeHelper(state.helper);
      console.log('已恢复原始官方资源，SHA256 与安装前完全一致。现在可以正常启动 T3 Code。');
    }
  } else if (patchedByUs() && mode !== 'upgrade') {
    checkStateTarget(state);
    if (state.rulesSha256 !== rulesSha256) throw Error('增强模块已更改，请运行 upgrade。');
    console.log('此增强补丁已安装，无需重复操作。');
  } else {
    // Never back up an already-patched archive as if it were the English original.
    if (original.includes(PATCH_MARKER)) throw Error('资源已含有增强补丁，但没有匹配的安装记录，未做修改。请重新安装 T3 Code 后再安装增强。');
    if (mode === 'apply' || mode === 'upgrade') ensureClosed(installDir);
    const desktop = archive(original).entries.some(item =>
      item.path === 'apps/server/dist/bin.mjs' && !item.entry.unpacked && !item.entry.link);
    const updater = desktop ? updaterConfig(installDir, dataRoot, packageVersion) : null;
    const enhanceScript = buildEnhanceExpression(original,
      updater && { port: updater.port, token: updater.token, monitor: Boolean(updater.monitorScript) });
    const updateScript = updater && `(${serveUpdates})(${JSON.stringify(updater)},(${tintCapy})).catch(() => {})`;
    const result = injectArchive(original, { enhanceScript, updateScript });
    if (mode === 'upgrade' && state?.helper && patchedByUs() && !result.dashboardInjected) {
      throw Error('新版星空驾驶舱无法挂载，已保留当前补丁。');
    }
    if (!result.patched) throw Error('无法识别唯一的客户端入口，未做修改。');
    const patchedSha256 = sha(result.patched);
    console.log(`T3 Code ${version}，已生成 Studio 增强入口。`);
    if (mode === 'apply' || mode === 'upgrade') {
      ensureClosed(installDir);
      const originalSha256 = sha(original);
      const backup = backupPath(originalSha256);
      fs.mkdirSync(path.dirname(backup), { recursive: true });
      const helper = updater && result.dashboardInjected ? path.basename(updater.helper) : null;
      if (helper) {
        const temp = updater.helper + '.' + process.pid + '.tmp';
        fs.copyFileSync(path.join(home, 'src/core/updater.mjs'), temp, fs.constants.COPYFILE_EXCL);
        fs.renameSync(temp, updater.helper);
      }
      if (!fs.existsSync(backup) || sha(fs.readFileSync(backup)) !== originalSha256) {
        const backupTemp = backup + '.' + process.pid + '.tmp';
        try {
          fs.writeFileSync(backupTemp, original, { flag: 'wx' });
          if (sha(fs.readFileSync(backupTemp)) !== originalSha256) throw Error('原始备份校验失败。');
          fs.renameSync(backupTemp, backup);
        } finally {
          if (fs.existsSync(backupTemp)) fs.unlinkSync(backupTemp);
        }
      }
      if (sha(fs.readFileSync(backup)) !== originalSha256) throw Error('原始备份校验失败。');
      // Persist recovery information BEFORE touching installed resources.
      const record = {
        status: 'prepared', version, commit, target,
        originalSha256, patchedSha256, rulesSha256, packageVersion, helper,
        fileCount: result.fileCount, preparedAt: new Date().toISOString()
      };
      atomicJson(stateFile, patchedByUs() ? { ...record, previous: state } : record);
      await swap(result.patched, currentHash);
      atomicJson(stateFile, { ...record, status: 'applied', appliedAt: new Date().toISOString() });
      if (!usingLegacy && state?.helper !== helper) removeHelper(state?.helper);
      if (helper) console.log('已启用 Windows Studio一键更新助手。');
      console.log('增强补丁已安装。现在可以从原来的快捷方式正常启动 T3 Code。\n备份和状态目录：' + dataRoot);
      console.log('恢复命令：t3code-studio restore --install-dir ' + JSON.stringify(installDir) + ' --data-dir ' + JSON.stringify(dataRoot));
    } else {
      console.log('只读检查完成，未修改安装资源。\n补丁后 SHA256：' + patchedSha256);
    }
  }
} catch (error) {
  console.error('操作停止：' + error.message);
  process.exitCode = 1;
}
