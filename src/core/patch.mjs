import { fileUsers, ownerQueryScript, replacementError } from './file-users.mjs';
import os from 'node:os';
import { tintCapy } from '../enhance/design/capy-look.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { archive, injectArchive, PATCH_MARKER, sha } from './lib.mjs';
import { buildEnhanceExpression, inspectHost, packageVersion } from '../enhance/index.mjs';
import { serveUpdates, updaterConfig } from './updater.mjs';
import { detectInstallDir, ensureClosed, resourcesDir, signatureWarning } from './platform.mjs';

// Electron normally exposes .asar paths as virtual directories. We must read
// and atomically replace the raw archive file, just as standalone Node does.
if (process.versions.electron) process.noAsar = true;

const home = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
let mode = process.argv[2] || 'status';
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
    if (locked) throw replacementError(target,locked.code);
  } finally {
    try { if (fs.existsSync(temp)) fs.unlinkSync(temp); } catch { /* 保留临时文件，避免覆盖最后的错误信息。 */ }
  }
}
try {
  if (!['auto','rollback','doctor','status', 'check', 'apply', 'restore', 'upgrade'].includes(mode)) throw Error('用法：patch.mjs status|check|apply|restore|upgrade [安装目录]');
  if (!fs.existsSync(target)) throw Error('未找到 T3 Code 资源：' + target);
  const warning = signatureWarning();
  if (warning && mode !== 'status') console.warn('提示：' + warning);
  let original = fs.readFileSync(target);
  const currentHash = sha(original);
  const usingLegacy = dataRoot === studio && !fs.existsSync(stateFile) && fs.existsSync(path.join(legacy, 'state.json'));
  const recordRoot = usingLegacy ? legacy : dataRoot;
  const state = readState(currentHash, path.join(recordRoot, 'state.json'));
  const patchedByUs = () => state && currentHash === state.patchedSha256;
  const { version, commit } = appVersion();
  const matched = patchedByUs();
  // Older installations have no reliable build ID. A matching installed
  // archive plus a verified backup still identifies the migration source.
  const knownCommit = state?.commit && state.commit !== '未知' && commit !== '未知';
  const buildChanged = state && (
    (knownCommit && commit !== state.commit) ||
    ((!matched || knownCommit) && version !== '未知' && state.version &&
      state.version !== '未知' && version !== state.version)
  );
  if (buildChanged && matched && !['status','doctor','check'].includes(mode))
    throw Error('宿主构建已变更但仍使用旧版增强资源，请核对安装目录与官方资源后重试。');
  if (state && !matched && currentHash!==state.originalSha256 && !buildChanged &&
      !['status','doctor','check','restore','rollback'].includes(mode))
    throw Error('资源与同一构建的记录不一致，已保留原文件。请运行 doctor。');
  if (buildChanged) console.log('检测到宿主构建变化，请核对兼容性。');
  const previousBytes = original;
  function verified(hash, root = recordRoot) {
    const file = backupPath(hash, root);
    if (!fs.existsSync(file)) throw Error('缺少备份，请运行 doctor。');
    const bytes = fs.readFileSync(file);
    if (sha(bytes) !== hash) throw Error('备份校验失败，请运行 doctor。');
    return bytes;
  }
  async function installRecord(bytes, record, prior) {
    const before = fs.existsSync(stateFile) ? fs.readFileSync(stateFile) : null;
    atomicJson(stateFile,{...record,status:'prepared',previous:prior});
    let replaced = false;
    try {
      await swap(bytes,currentHash);
      replaced = true;
      if (sha(fs.readFileSync(target)) !== record.patchedSha256) throw Error('安装校验失败。');
      atomicJson(stateFile,{...record,status:'applied',appliedAt:new Date().toISOString()});
    } catch (error) {
      if (replaced) await swap(previousBytes,record.patchedSha256);
      if (sha(fs.readFileSync(target)) === currentHash) {
        if (before) atomicJson(stateFile,JSON.parse(before));
        else fs.unlinkSync(stateFile);
      }
      throw error;
    }
  }
  if (mode === 'auto') {
    if (state) checkStateTarget(state);
    if (matched) verified(state.originalSha256);
    if (matched && state.rulesSha256 === rulesSha256) {
      console.log('Studio v' + packageVersion + ' 已安装，无需更改。');
      mode = 'status';
    } else {
      if (!matched && original.includes(PATCH_MARKER)) throw Error('安装记录不匹配，请运行 doctor。');
      const action = matched ? 'upgrade' : 'apply';
      const reason = matched ? '升级或迁移 v' + (state.packageVersion ?? '未知') :
        state && currentHash !== state.originalSha256 ? '宿主资源已变化，重新检查并安装' : '检查并安装';
      console.log('T3 Code ' + version + ' · ' + reason + ' → Studio v' + packageVersion + ' (' + action + ')');
      mode = 'status';
      if (process.stdin.isTTY && process.stdout.isTTY) {
        const { createInterface } = await import('node:readline/promises');
        const rl = createInterface({input:process.stdin,output:process.stdout});
        try {
          if (/^y(es)?$/i.test((await rl.question('请完全退出 T3 Code。继续写入？[y/N] ')).trim())) mode = action;
        } finally { rl.close(); }
      } else console.log('未写入。需要执行时请显式指定 ' + action + '。');
    }
  }
  if (mode === 'upgrade' && matched) {
    checkStateTarget(state);
    ensureClosed(installDir);
    original = verified(state.originalSha256);
  }
  if (mode === 'check' || (buildChanged && mode !== 'doctor')) {
    const {capabilities}=inspectHost(matched ? verified(state.originalSha256) : original);
    console.log('资源特征（运行状态待核对）',JSON.stringify(capabilities));
  }
  if (mode === 'doctor') {
    const owners = fileUsers(target);
    let source = original;
    let backup = '无记录';
    if (state) {
      try {
        checkStateTarget(state);
        const clean = verified(state.originalSha256);
        if (matched) source = clean;
        backup = '校验通过';
      }
      catch { backup = '记录或备份异常，请保留现有文件'; }
    }
    const { capabilities } = inspectHost(matched && source === original ? null : source);
    const installation = matched ? '已安装 ' + state.packageVersion :
      original.includes(PATCH_MARKER) ? '记录不匹配，暂停写入' :
      state && state.originalSha256 !== currentHash ? '宿主资源变化，请重新检查' : '未安装';
    console.log('T3 Code',version,commit,'· Studio',packageVersion);
    console.log('安装状态：' + installation + ' · 备份：' + backup);
    console.log('文件占用：' + (owners ? owners.join('、') || '未发现' : '当前无法查询'));
    const labels={entry:'客户端入口',sidebar:'侧栏',composer:'输入框',usage:'用量',tasks:'任务',bridge:'桌面服务入口'};
    for (const [key,value] of Object.entries(capabilities))
      console.log(labels[key] + '：' + (value ? '发现资源特征，实机待核对' : '未识别，请在设置中核对运行状态'));
  } else if (mode === 'rollback') {
    if (!matched || !state.rollback || state.rollback.originalSha256 !== state.originalSha256)
      throw Error('当前宿主没有匹配的上一版增强，未回退。');
    checkStateTarget(state);
    ensureClosed(installDir);
    const back = state.rollback;
    checkStateTarget(back);
    verified(back.originalSha256);
    const bytes = verified(back.patchedSha256);
    if (back.helper && (!/^update-[a-f0-9]{64}\.mjs$/.test(back.helper) ||
        !fs.existsSync(path.join(dataRoot,back.helper)) ||
        'update-' + sha(fs.readFileSync(path.join(dataRoot,back.helper))) + '.mjs' !== back.helper))
      throw Error('上版更新助手不可用，已保留当前版本。');
    await installRecord(bytes, back, state);
    if (back.helper !== state.helper) removeHelper(state.helper);
    console.log('已回退至 Studio v' + back.packageVersion);
  } else if (mode === 'status') {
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
      if (!usingLegacy) { removeHelper(state.helper); removeHelper(state.rollback?.helper); }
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
      updater && { port: updater.port, token: updater.token, monitor: Boolean(updater.monitorScript) }, {version,commit,installed:true});
    const updateScript = updater && `(${serveUpdates})(${JSON.stringify({...updater,ownerQueryScript})},(${tintCapy})).catch(() => {})`;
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
      if (matched && state.patchedSha256 !== patchedSha256) {
        const slot = backupPath(currentHash);
        if (!fs.existsSync(slot)) fs.writeFileSync(slot,previousBytes,{flag:'wx'});
        verified(currentHash,dataRoot);
        const { previous: ignored, rollback: older, ...prior } = state;
        record.rollback = prior;
      }
      await installRecord(result.patched,record,matched ? state : undefined);
      if (state?.rollback?.helper && ![helper,record.rollback?.helper].includes(state.rollback.helper))
        removeHelper(state.rollback.helper);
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
