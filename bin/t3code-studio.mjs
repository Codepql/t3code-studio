#!/usr/bin/env node
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const help = `T3 Code Studio\n\n用法：t3code-studio <命令> [选项]\n也可运行：npx t3code-studio@latest <命令> [选项]\n\n命令：\n  auto       自动识别安装或升级，交互确认（默认）\n  rollback   回退到上一次增强版本\n  doctor     只读诊断\n  apply      安装增强（自动备份原始资源）\n  restore    恢复原版\n  upgrade    一键更新增强\n  status     查看当前资源和安装状态\n  check      只读检查兼容性，不修改文件\n  enhance    启动桌面增强（Node.js 22+）\n\n选项：\n  --install-dir <目录>  指定 T3 Code 安装目录\n  --data-dir <目录>     指定备份和状态目录（默认用户 .t3/studio）\n  --help, -h           显示帮助\n\n请先退出 T3 Code，再执行 apply、restore 或 upgrade。\n获取最新补丁并更新：npx t3code-studio@latest upgrade\n`;
const implicit = !args.length || args[0].startsWith('--');
const command = implicit ? 'auto' : args[0];
if (args.includes('--help') || args.includes('-h')) { console.log(help); process.exit(0); }
if (!['auto','rollback','doctor','apply', 'restore', 'upgrade', 'status', 'check', 'enhance'].includes(command)) { console.error('未知命令：' + command + '\n\n' + help); process.exit(2); }
const options = new Map();
for (let i = implicit ? 0 : 1; i < args.length; i++) {
  const name = args[i];
  if (!['--install-dir', '--data-dir'].includes(name)) { console.error('未知选项：' + name); process.exit(2); }
  if (options.has(name)) { console.error('选项重复：' + name); process.exit(2); }
  if (!args[i + 1] || args[i + 1].startsWith('-')) { console.error('选项缺少值：' + name); process.exit(2); }
  options.set(name, args[++i]);
}
const installDir = options.get('--install-dir');
const home = process.env.T3ZH_HOME || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (command === 'enhance') {
  try {
    const { launchEnhance } = await import(pathToFileURL(path.join(home, 'src', 'enhance', 'index.mjs')));
    await launchEnhance(installDir);
  } catch (error) {
    console.error('操作停止：' + error.message);
    process.exitCode = 1;
  }
} else {
  const defaultData = path.join(os.homedir(), '.t3', 'studio');
  process.env.T3ZH_DATA_DIR = path.resolve(options.get('--data-dir') || process.env.T3ZH_DATA_DIR || defaultData);
  process.env.T3ZH_CLI = '1';
  if (installDir) process.env.T3ZH_INSTALL_DIR = path.resolve(installDir);
  process.argv = [process.argv[0], path.join(home, 'src', 'core', 'patch.mjs'), command, ...(installDir ? [path.resolve(installDir)] : [])];
  try {
    await import(pathToFileURL(path.join(home, 'src', 'core', 'patch.mjs')));
  } catch (error) {
    console.error('操作停止：' + error.message);
    process.exitCode = 1;
  }
}
