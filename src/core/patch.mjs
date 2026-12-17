import { tintCapy } from '../enhance/design/capy-look.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { archive, localizeArchive, PATCH_MARKER, sha } from './lib.mjs';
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
const dataRoot = path.resolve(process.env.T3ZH_DATA_DIR || home);
const stateFile = path.join(dataRoot, 'state.json');
const load = name => JSON.parse(fs.readFileSync(path.join(home, 'data', name), 'utf8'));
const rules = {
  dict: load('zh-CN.json'),
  literalOverrides: load('literal-overrides.json'),
  displayMaps: load('display-maps.json'),
  formatters: load('formatter-labels.json'),
  contextTranslations: load('context-translations.json')
};
const dictionarySha256 = sha(Buffer.from(JSON.stringify(rules.dict)));
const enhanceFiles = [
  'design/workspace-tools.mjs', 'design/capy-look.mjs', 'design/capy-messages.mjs', 'design/capy-monitor.mjs', 'design/capy.mjs', 'design/capy.png', 'design/studio.mjs', 'design/workspace.mjs', 'design/workspace-templates.mjs',
  ...fs.readdirSync(path.join(home, 'src/enhance/design/art')).filter(f => f.endsWith('.webp')).sort().map(f => 'design/art/' + f),
  'design/themes.mjs', 'design/context-gauge.mjs', 'design/agent-galaxy.mjs', 'design/island.mjs', 'session-run.mjs', 'preferences/appearance.mjs',
  'design/reports.mjs', 'design/ambient-background.mjs', 'preferences/theme-library.mjs',
  'index.mjs', 'overlay.mjs', 'session-data.mjs', 'session-view.mjs',
  'turn-data.mjs', 'turn-view.mjs', 'agent-data.mjs',
  'task-data.mjs', 'insights-data.mjs', 'provider-text.mjs',
];
const rulesSha256 = sha(Buffer.concat([
  Buffer.from(packageVersion),
  fs.readFileSync(path.join(home, 'src', 'core', 'updater.mjs')),
  fs.readFileSync(path.join(home, 'src', 'core', 'desktop-monitor.ps1')),
  fs.readFileSync(path.join(home, 'src', 'core', 'lib.mjs')),
  ...enhanceFiles.map(name => fs.readFileSync(path.join(home, 'src', 'enhance', name))),
  Buffer.from(JSON.stringify(rules.literalOverrides)), Buffer.from(JSON.stringify(rules.displayMaps)), Buffer.from(JSON.stringify(rules.formatters)), Buffer.from(JSON.stringify(rules.contextTranslations))
]));
function readState(currentHash) {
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
function backupPath(hash) {
  if (!/^[a-f0-9]{64}$/.test(hash)) throw Error('备份哈希格式无效，已停止。');
  return path.join(dataRoot, 'backups', hash + '.server.asar');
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
    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        fs.renameSync(temp, target);
        locked = null;
        break;
      } catch (error) {
        if (!['EPERM', 'EBUSY', 'EACCES'].includes(error.code)) throw error;
        locked = error;
        await delay(150 * (attempt + 1));
      }
    }
    if (locked) {
      // Editors or preview windows may hold server.asar open for reading with shared write access.
      // They block rename/replace but allow an in-place write; verify the result either way.
      try {
        fs.writeFileSync(target, buffer);
        if (sha(fs.readFileSync(target)) !== sha(buffer)) throw Error('原地写入校验失败');
        console.warn('提示：server.asar 正被其他程序占用（例如编辑器打开了该文件），已改为原地写入并通过 SHA256 校验。建议关闭占用它的编辑器标签或预览窗口。');
      } catch {
        try {
          if (sha(fs.readFileSync(target)) !== expectedCurrentHash) fs.writeFileSync(target, current);
        } catch { /* 保留原始错误，由下方统一提示。 */ }
        throw Error('无法替换 T3 Code 资源：目标文件正被其他程序占用。请完全退出 T3 Code（包括托盘和其他窗口），并关闭打开 server.asar 的编辑器或预览窗口后重试；当前资源未被修改。');
      }
    }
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
  const state = readState(currentHash);
  const patchedByUs = () => state && currentHash === state.patchedSha256;
  if (mode === 'upgrade' && patchedByUs()) {
    checkStateTarget(state);
    ensureClosed(installDir);
    const backup = fs.readFileSync(backupPath(state.originalSha256));
    if (sha(backup) !== state.originalSha256) throw Error('备份校验失败，未执行升级。');
    original = backup;
  }
  const { version, commit } = appVersion();
  if (mode === 'status') {
    const status = patchedByUs() ? '已安装中文补丁（T3 Code ' + state.version + '）'
      : original.includes(PATCH_MARKER) ? '资源含有中文补丁痕迹，但没有对应的安装记录'
      : '英文资源（T3 Code ' + version + '），可安装中文补丁';
    console.log(status + '\n资源：' + target + '\n备份和状态目录：' + dataRoot + '\nSHA256：' + currentHash);
  } else if (mode === 'restore') {
    if (!state) throw Error('没有安装记录，未执行恢复。');
    checkStateTarget(state);
    if (currentHash === state.originalSha256) {
      console.log('已经是原始英文资源，无需恢复。');
    } else {
      if (currentHash !== state.patchedSha256) throw Error('资源已更新或被修改。为避免旧备份覆盖新版，未执行恢复。\n若 T3 Code 已自动更新，新版本本身就是英文，无需恢复。');
      ensureClosed(installDir);
      const backup = fs.readFileSync(backupPath(state.originalSha256));
      if (sha(backup) !== state.originalSha256) throw Error('备份校验失败，未执行恢复。');
      await swap(backup, currentHash);
      atomicJson(stateFile, { ...state, status: 'restored', restoredAt: new Date().toISOString() });
      removeHelper(state.helper);
      console.log('已恢复原始英文资源，SHA256 与安装前完全一致。现在可以正常启动 T3 Code。');
    }
  } else if (patchedByUs() && mode !== 'upgrade') {
    checkStateTarget(state);
    if (state.dictionarySha256 !== dictionarySha256 || state.rulesSha256 !== rulesSha256) throw Error('词典或翻译规则已更改，请运行 upgrade 重新汉化。');
    console.log('此中文补丁已安装，无需重复操作。');
  } else {
    // Never back up an already-patched archive as if it were the English original.
    if (original.includes(PATCH_MARKER)) throw Error('资源已含有中文补丁，但没有匹配的安装记录，未做修改。请重新安装 T3 Code 后再汉化。');
    if (mode === 'apply' || mode === 'upgrade') ensureClosed(installDir);
    const desktop = archive(original).entries.some(item =>
      item.path === 'apps/server/dist/bin.mjs' && !item.entry.unpacked && !item.entry.link);
    const updater = desktop ? updaterConfig(installDir, dataRoot, packageVersion) : null;
    const enhanceScript = buildEnhanceExpression(original, rules.dict,
      updater && { port: updater.port, token: updater.token, monitor: Boolean(updater.monitorScript) });
    const updateScript = updater && `(${serveUpdates})(${JSON.stringify(updater)},(${tintCapy})).catch(() => {})`;
    const result = localizeArchive(original, { ...rules, enhanceScript, updateScript });
    if (mode === 'upgrade' && state?.helper && patchedByUs() && !result.dashboardInjected) {
      throw Error('新版星空驾驶舱无法挂载，已保留当前补丁。');
    }
    for (const item of result.nativeWarnings) console.warn('原生消息规则跳过 ' + path.basename(item.path) + '：' + item.reason);
    if (!result.patched) throw Error('没有匹配到可翻译的界面文字，未做修改。');
    const patchedSha256 = sha(result.patched);
    console.log(`扫描完成：T3 Code ${version}，${result.fileCount} 个界面文件，${result.count} 处中文替换。未收录的文字保留英文。`);
    if (result.dashboardInjected) console.log('已内置星空驾驶舱（5 视图 Bento 面板 + 输入框胶囊 + 回复 Token 微胶囊），直接打开 T3 Code 即可使用。');
    if (result.nativeMessageCount || result.nativeRichTextCount) {
      const rich = result.nativeRichTextCount ? `、${result.nativeRichTextCount} 条中文富文本` : '';
      console.log(`已接入 ${result.nativeMessageCount} 条中文消息${rich}，支持默认英语模式。`);
    }
    if (result.skipped.length) console.log(`另有 ${result.skipped.length} 个文件无法处理，已保持原样：` + result.skipped.map(s => path.basename(s.path)).join('、'));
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
        originalSha256, patchedSha256, dictionarySha256, rulesSha256, packageVersion, helper,
        fileCount: result.fileCount, replacementCount: result.count, nativeMessageCount: result.nativeMessageCount || 0, preparedAt: new Date().toISOString()
      };
      atomicJson(stateFile, patchedByUs() ? { ...record, previous: state } : record);
      await swap(result.patched, currentHash);
      atomicJson(stateFile, { ...record, status: 'applied', appliedAt: new Date().toISOString() });
      if (state?.helper !== helper) removeHelper(state?.helper);
      if (helper) console.log('已启用 Windows 汉化包一键更新助手。');
      console.log('中文补丁已安装。现在可以从原来的快捷方式正常启动 T3 Code。\n备份和状态目录：' + dataRoot);
      console.log(process.env.T3ZH_CLI === '1'
        ? '恢复命令：t3code-zh-cn restore --install-dir ' + JSON.stringify(installDir) + ' --data-dir ' + JSON.stringify(dataRoot) + '\n未全局安装时：npx t3code-zh-cn@latest restore（使用相同的 --install-dir 和 --data-dir）。'
        : '恢复入口：' + path.join(home, '恢复英文.cmd'));
    } else {
      console.log('只读检查完成，未修改安装资源。\n补丁后 SHA256：' + patchedSha256);
    }
  }
} catch (error) {
  console.error('操作停止：' + error.message);
  process.exitCode = 1;
}
