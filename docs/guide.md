# 首次使用指南

T3 Code 中文增强插件把简体中文界面、星空驾驶舱、输入框灵动岛、主题与桌面悬浮窗打包到一起。应用资源只在本机修改，安装前会自动备份原始 `server.asar`。本指南对应当前 0.2.0 发布候选，兼容结论与已测范围见[兼容矩阵](compatibility.md)。

## 环境要求

- **安装 / 升级 / 还原**：Node.js 18 或更新版本。
- **临时增强模式 `enhance`**：Node.js 22 或更新版本，且使用本机桌面后端。
- **推荐平台**：目前资源级验证集中在 Windows 桌面版 T3 Code 0.1.8 至 0.1.16；其他平台未实测。详细支持范围以[兼容矩阵](compatibility.md)为准。

## 安装与首次打开

1. 保存工作并**完全退出 T3 Code**（包括托盘和其他窗口）。
2. 在终端执行：

   ```sh
   npx t3code-zh-cn@latest check
   npx t3code-zh-cn@latest apply
   ```

   也可以使用仓库里的 `scripts/install.ps1`、`scripts/install.sh` 或对应 `.cmd` 入口。需要指定安装目录时追加 `--install-dir <目录>`；备份和状态目录默认位于用户目录下的 `.t3/localization/zh-CN`，可用 `--data-dir <目录>` 或 `T3ZH_DATA_DIR` 修改。

3. 安装完成后直接双击原版 T3 Code。界面会显示中文，侧栏出现「星空驾驶舱」，输入框旁出现用量胶囊。
4. 如果只想临时预览而不修改应用资源，可使用 `npx t3code-zh-cn@latest enhance`（Node.js 22+）。退出终端或按 `Ctrl+C` 会撤销运行时注入。

## 界面入口

| 位置 | 作用 |
| --- | --- |
| 侧栏「星空驾驶舱」 | 打开完整面板，包含当前、历史、洞察、Agent、任务五个视图；在宽屏下停靠右侧 |
| 输入框用量胶囊 | 显示上下文环、Token、缓存与额度；悬停预览，点击固定，`Esc` 关闭 |
| 回复下方微胶囊 | 展示每轮输入、缓存读取、输出与缓存命中率；可展开任务战报并预览脱敏 PNG |
| 面板「外观」 | 选择八套主题、深浅模式、Zen/Pro/Ultra 档位，调整材质、透明度、模糊、光晕、圆角、背景与单项效果 |
| 面板「更新」区 | 检查 npm 最新版本；Windows 桌面可尝试「更新并重启」，否则复制升级命令 |

## 外观、主题与背景

- 首次启动默认使用 **Aurora 极光 + 跟随宿主 + Pro** 档位。
- 在「外观」中修改参数会先**实时预览**；点击「保存外观」写入本机，点「取消预览」或关闭面板会还原，点「恢复默认」回到默认外观且不改变汉化与折叠偏好。
- 主题、外观与光晕自定义保存在本机 `localStorage`；主题文件 JSON 的导入、导出和字段规则见[主题文件格式](theme-format.md)。
- 「本地主题库」最多保存 16 个外观配置。壁纸单独存放在本机浏览器存储中，不随主题 JSON 导出或分享。
- 动态背景默认关闭。Zen 档位和系统「减少动态效果」会停用背景动画；所有重型特效都可以单独关闭。

## 桌面悬浮窗（Windows）

在星空驾驶舱底部点击「桌面悬浮窗」可由 Windows 本机助手启动一个无边框、透明置顶的 WPF 小窗。它只接收运行阶段、耗时和活动会话数，不包含项目名或对话内容。支持迷你条 / 圆形布局、透明度、贴边、位置记忆、双击返回主窗口和三种活动动画。

助手不可用、未安装 npm、非 Windows 平台或临时 `enhance` 模式下，界面会提示不可用，继续使用应用内浮层。当前缺少可信的同轮实时计数，因此显示「生成速率暂无数据」而不是推算速率。

## 偏好、升级与还原

偏好保存在本机浏览器存储的以下键中，互不覆盖：

| 键 | 用途 |
| --- | --- |
| `t3code-enhance:translate-ui` | 实时汉化开关 |
| `t3code-enhance:usage-collapsed` | 输入框用量胶囊折叠状态 |
| `t3code-enhance:appearance` | 主题、模式、档位与单项外观覆盖（带版本号） |
| `t3code-enhance:theme-library` | 本地主题收藏（最多 16 个） |
| `t3code-enhance:played-runs` | 完成提示音去重记录 |

旧版偏好或缺少版本号的外观配置会在读取时校验并规范化为当前格式；无法识别的字段被忽略，损坏记录不会导致界面崩溃。壁纸单独保存在 IndexedDB `t3code-enhance-wallpaper` 中。

- **T3 Code 自动更新后**：官方更新会覆盖资源，运行 `npx t3code-zh-cn@latest upgrade` 可重新应用当前工具内的汉化与星空驾驶舱。
- **已安装补丁升级到新版本**：`upgrade` 会从备份重建新补丁，校验后替换资源；中断时会按实际安装内容恢复对应记录。旧版偏好保留在浏览器存储中。
- **还原英文**：完全退出 T3 Code 后运行 `npx t3code-zh-cn@latest restore`。恢复后的 `server.asar` 与安装前字节一致，插件入口消失，备份和状态文件仍保留在数据目录。
- **状态检查**：`status` 只读显示安装状态、资源路径和 SHA256。不会自动结束正在运行的任务。

## 展示素材

现有可公开的预览素材：

- [界面截图](preview.png)
- [本地交互原型与操作回放](plan/aurora/demo.webp)
- [灵动岛动效](plan/aurora/island/motion.webp)

这些素材来自隔离原型或组件夹具，**不是真实桌面实拍**。真实桌面截图、录屏、展示视频和性能记录将在集中验收后补齐，采集清单见[展示素材](showcase.md)。

## 品牌与命令兼容

路线图中的品牌候选 T3 Aura、T3 Nexus、T3 Pulse 仍单独决策；当前保留 npm 包名 `t3code-zh-cn`、CLI 命令 `t3code-zh-cn`（`apply` / `restore` / `upgrade` / `status` / `check` / `enhance`）及 `--install-dir` / `--data-dir` 参数兼容，不因视觉增强改名而破坏现有安装脚本和恢复入口。

## 相关文档

- [兼容矩阵](compatibility.md)
- [主题文件格式](theme-format.md)
- [隐私说明](privacy.md)
- [排错手册](troubleshooting.md)
- [展示素材](showcase.md)
- [新版更新记录](../CHANGELOG.md)
