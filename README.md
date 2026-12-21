<div align="center">

# T3 Code Studio

**用卡皮桌宠接收 AI 提醒，在星空驾驶舱管理多个会话，给工作空间换一套喜欢的主题。**

[![npm version](https://img.shields.io/npm/v/t3code-studio?style=flat-square&color=2563eb)](https://www.npmjs.com/package/t3code-studio)
[![license](https://img.shields.io/github/license/Codepql/t3code-studio?style=flat-square&color=15803d)](./LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D18-0f766e?style=flat-square)](https://nodejs.org/)
[![T3 Code](https://img.shields.io/badge/T3%20Code-pending-7c3aed?style=flat-square)](https://github.com/Codepql/t3code-studio/blob/main/docs/compatibility.md)

[快速安装](#install) · [从旧版迁移](#migration) · [使用指南](#features) · [更新与还原](#manage) · [常见问题](#faq)

<br />

### 8 套梦幻工作空间主题

![8 套梦幻工作空间主题一览](./docs/showcase/themes.png)

<br />

### 卡皮桌宠与星空驾驶舱

<table>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/showcase/capy-pet.png" alt="卡皮巴拉桌面宠物与实时迷你仪表盘" />
      <br /><sub><b>卡皮巴拉桌宠</b> · 等待审批、运行出错或长任务完成时，卡皮会弹出气泡提醒你。</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/showcase/sidebar-cockpit.png" alt="侧边栏实时徽章与右侧停靠星空驾驶舱" />
      <br /><sub><b>星空驾驶舱</b> · 从侧栏查看待处理会话，在右侧面板对照上下文、额度和用量。</sub>
    </td>
  </tr>
</table>

<details>
<summary>展开查看驾驶舱的 5 个视图 · 当前 / 历史 / 洞察 / Agent / 任务</summary>
<br />
<img src="./docs/plan/aurora/dashboard/compare.png" alt="T3 Code 星空驾驶舱 5 视图全景" />
</details>

</div>

T3 Code Studio 是一款第三方桌面增强插件。安装后，照常从原来的图标打开 T3 Code 即可，无需保持终端运行。官方界面使用 T3 Code 自带的语言设置，Studio 的界面可跟随宿主，也可单独选择中文或英文。

<a id="install"></a>

## 快速安装

两种方式都通过 npm 获取最新版，无需下载源码。需要 **Node.js 18 或更高版本**。已安装旧版汉化补丁的用户请先看[迁移说明](#migration)。

### 方式一：让 AI 直接安装（推荐）

复制下面这段话，发给能在本机执行命令的 AI 助手，例如 Codex、Claude Code 或 Cursor。

```text
请帮我通过 npm 安装 T3 Code Studio（https://github.com/Codepql/t3code-studio）。
先确认 Node.js 版本 ≥ 18，运行 npx t3code-studio@latest status 查看现有安装。
全新安装先运行 npx t3code-studio@latest check，检查通过后运行 npx t3code-studio@latest apply。
若已装旧版汉化补丁，请保留备份，改用 npx t3code-studio@latest upgrade 迁移。
写入前确认 T3 Code 已完全退出，不要强制结束进程。完成后核对安装状态，告诉我备份位置和还原命令。
```

### 方式二：使用 npx 手动安装

保存工作并完全退出 T3 Code，包括系统托盘和 `t3` CLI。打开终端，运行下面的命令。Studio 会识别首次安装或旧版升级，显示计划执行的操作。确认无误后输入 `y`。非交互环境下只显示状态。

```sh
npx t3code-studio@latest
```

首次安装也可以分两步执行，先检查兼容性，检查通过后再安装。

```sh
npx t3code-studio@latest check
npx t3code-studio@latest apply
```

首次安装会自动备份原始 `server.asar`。重新打开 T3 Code，点击左侧栏的 **星空驾驶舱**，即可选择主题、开启桌宠或查看会话用量。

**只想先看看效果？** 使用 Node.js 22 或更高版本，退出 T3 Code 后运行 `npx t3code-studio@latest enhance`。预览期间保持终端运行，按 `Ctrl+C` 结束临时增强。此方式不会改写安装资源。

<a id="migration"></a>

## 从旧版汉化补丁迁移

如果已经安装了 `t3code-zh-cn@0.2.2`，请保留旧备份，完全退出 T3 Code 后，在终端运行以下命令。

```sh
npx t3code-studio@latest upgrade
```

Studio 会从旧目录 `~/.t3/localization/zh-CN` 查找安装记录和原始备份，校验通过后，基于官方原始资源安装增强功能。新记录和备份默认保存在 `~/.t3/studio`。如果以前使用了自定义数据目录，请继续传入原来的 `--data-dir`。

仍在使用 T3 Code 0.1.16 或更早版本、需要中文补丁的用户，可继续使用 `t3code-zh-cn@0.2.2`。Studio 不再翻译官方界面。

<a id="features"></a>

## 使用指南

### 让卡皮提醒你处理审批

在 **星空驾驶舱 → 桌面宠物** 中开启卡皮。遇到等待审批、需要输入、运行失败或长任务完成时，点击提醒气泡可尝试返回对应会话。完成提醒默认只覆盖耗时至少 15 秒的任务，可以调整阈值、分别开启提示音，或临时静音 30 分钟。

卡皮有 3 套内置装扮，可以跟随工作空间主题。Windows 支持独立置顶悬浮窗，切到其他应用也能看到提醒。可开启鼠标穿透、滚轮缩放和全屏隐藏。其他平台使用应用内桌宠。应用内和 Windows 独立窗都支持自定义图片和 8 列精灵图集。独立窗按静态帧显示单图，转换失败或图片过大时回退到应用内。右键桌宠可切换会话、定位下一条待处理会话、查看任务或切换内置装扮。

### 查看刚才错过的提醒

多个会话同时变化时，卡皮会合并可通知的提醒。打开 **星空驾驶舱 → Agent → 最近提醒**，可逐条查看审批、输入、失败和符合时长条件的完成记录。静音或关闭桌宠后，仍会记录窗口采样到的变化。

当前窗口保留最近 50 条提醒，刷新或关闭窗口后清空。点击提醒会标记已读，并尝试定位侧栏里的会话。已读和清空记录都不会代你审批。若找不到目标，请展开对应的侧栏分组。

### 同时处理多个任务时，先看侧栏

侧栏的 **待处理** 显示等待审批或输入的会话，**在途** 显示运行中或排队中的会话。点击数字可直接筛选。打开驾驶舱后，还可以在 5 个视图之间切换。

| 视图 | 可以查看或操作的内容 |
| --- | --- |
| **当前** | 查看上下文还剩多少、最近一轮的输入输出和供应商额度重置时间 |
| **历史** | 对比各轮 Token 消耗和缓存命中率，找到用量突增的那一轮 |
| **洞察** | 查看费用估算、缓存节省、每日趋势和模型分布。选择 1 天或 7 天，可复制或下载 Markdown 日报、周报 |
| **Agent** | 收藏置顶、按状态筛选、切到看板查看多个会话，点「下一个待处理」逐个处理审批或输入。星系视图展示主智能体与子智能体的关系 |
| **任务** | 查看定时任务、工作流、最近执行结果和下次运行时间 |

输入框旁的**用量胶囊**会在上下文占用达到 80%、连续三轮缓存命中率低于 20%，或最近一轮 Token 超过近期均值三倍时给出提示。需要查看单轮细节时，可展开助手回复下方的任务战报，导出脱敏 PNG。

统计来自 T3 Code 提供的本地数据。日报与周报中的会话数按日期和模型分组累加，同一会话可能重复计入。费用为估算值，缺失数据用横线表示。

### 把常用操作放进工作空间

- **提示词** 中可新建模板、分类、搜索和收藏。用 `{{任务}}` 标出变量，填好后复制或追加到当前草稿，确认后自行发送。
- **主题** 中可选择樱花来信、星际远航、财神驾到、森系物语、赛博霓虹、黑金殿堂、灵感宇宙或卡皮巴拉工坊。选择「自定义」可以更换背景图、主体图、标题和副标题。
- **外观** 中可调整语言、配色、透明度、模糊、圆角和动效。先预览，再点击「保存更改」。
- **配置备份与重置** 可导出或恢复已保存的 Studio 偏好，也可单独重置桌宠或主题。私人备份可能包含图片和提示词，换机时请妥善保管。

### 分享前选对文件

| 想做什么 | 选择哪种导出 |
| --- | --- |
| 分享使用统计 | Markdown 摘要或脱敏 PNG，不含对话正文和代码 |
| 分享配色 | 外观库中的「导出 JSON」 |
| 连同快捷卡片一起分享 | 「分享主题和快捷卡片」，发送前请检查文案与提示词 |
| 换机或重装后恢复偏好 | 「导出全部偏好」，仅供个人使用。独立提示词库、收藏会话、最近提醒、壁纸库、悬浮窗位置和安装备份不随偏好迁移 |

Studio 不上传对话、代码或账号凭据。版本检查访问 npm 公开接口，Windows 更新助手和独立悬浮窗通过本机回环地址通信。详见[隐私说明](https://github.com/Codepql/t3code-studio/blob/main/docs/privacy.md)。

<a id="manage"></a>

## 更新与还原

`status` 和 `check` 只读取安装状态。执行 `upgrade`、`rollback` 或 `restore` 前，请先完全退出 T3 Code。

```sh
# 查看安装状态、资源路径和 SHA256
npx t3code-studio@latest status

# 安装最新版本的 Studio，或在 T3 Code 官方更新后重新应用
npx t3code-studio@latest upgrade

# 检查宿主功能、备份及 Windows 文件占用
npx t3code-studio@latest doctor

# 回退到同一宿主下留有备份的上一版增强
npx t3code-studio@latest rollback

# 恢复安装前的官方资源
npx t3code-studio@latest restore
```

Windows 上启用更新助手后，也可在驾驶舱底部选择 **更新并重启**。助手会下载并校验新版，等待应用退出后执行更新，随后尝试重新启动。若更新中断，可查看数据目录中的 `update.log`。

<a id="faq"></a>

## 常见问题

**找不到 T3 Code 安装目录怎么办？**

在命令末尾追加 `--install-dir "安装目录"`。如果安装时指定了 `--data-dir`，后续查询、升级和还原都要使用同一目录。

**已经退出 T3 Code，为什么还提示资源被占用？**

运行 `npx t3code-studio@latest doctor`。Windows 上其他程序也可能打开了 `server.asar`。如果检测到进程名和 PID，请先保存工作，正常关闭对应程序，再重试升级。未识别到占用时，请检查安装目录的写入权限。

**官方更新后，驾驶舱消失了怎么办？**

官方更新可能替换 `server.asar`。完全退出应用，再运行 `upgrade`，让 Studio 基于新版资源重新安装。

**为什么还原时提示资源已变化？**

`restore` 会核对当前资源和备份的 SHA256。如果官方已更新或文件被修改，工具会停止，避免用旧备份覆盖新版。请保留备份，先用 `status` 核对安装目录和版本。恢复官方资源不会清除个人偏好。

**为什么有些用量或会话状态没有显示？**

不同宿主版本、模型和供应商提供的数据不同。可先查看[兼容矩阵](https://github.com/Codepql/t3code-studio/blob/main/docs/compatibility.md)，再按[排错手册](https://github.com/Codepql/t3code-studio/blob/main/docs/troubleshooting.md)核对。

## 开发与验证

以下命令供开发者在仓库根目录运行。

```sh
npm run check
npm test
```

如需核对安装与还原过程，可使用副本脚本。它把未安装补丁的官方资源复制到临时目录，在副本上依次执行检查、安装、升级和还原，并对比还原前后的 SHA256。

```sh
node tools/verify-studio-copy.mjs "T3 Code 安装目录"
```

## 更多文档

[首次使用指南](https://github.com/Codepql/t3code-studio/blob/main/docs/guide.md) · [兼容矩阵](https://github.com/Codepql/t3code-studio/blob/main/docs/compatibility.md) · [主题文件格式](https://github.com/Codepql/t3code-studio/blob/main/docs/theme-format.md) · [隐私说明](https://github.com/Codepql/t3code-studio/blob/main/docs/privacy.md) · [排错手册](https://github.com/Codepql/t3code-studio/blob/main/docs/troubleshooting.md) · [展示素材](https://github.com/Codepql/t3code-studio/blob/main/docs/showcase.md)

[旧版翻译扫描记录](https://github.com/Codepql/t3code-studio/blob/main/docs/translation-coverage.md)仅供追溯早期汉化补丁的兼容情况。
