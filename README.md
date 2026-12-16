<div align="center">

# T3 Code 星空驾驶舱 & 简体中文补丁

**安装一次即可生效：直接打开原版 T3 Code 即可拥有 5 视图 Bento 星空驾驶舱、极简输入胶囊与完整中文界面**

[![npm version](https://img.shields.io/npm/v/t3code-zh-cn?style=flat-square&color=2563eb)](https://www.npmjs.com/package/t3code-zh-cn)
[![license](https://img.shields.io/github/license/Codepql/t3code-zh-cn?style=flat-square&color=15803d)](./LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D18-0f766e?style=flat-square)](https://nodejs.org/)
[![T3 Code](https://img.shields.io/badge/T3%20Code-0.1.8%20~%200.1.16-7c3aed?style=flat-square)](https://github.com/Codepql/t3code-zh-cn/blob/main/docs/compatibility.md)

一键安装 / 点原版图标直接可用 / 一键还原 / 5 视图 Bento 监控面板 / 极简输入胶囊

<br /><br />

![T3 Code 星空驾驶舱 5 视图全景](https://raw.githubusercontent.com/Codepql/t3code-zh-cn/main/docs/plan/aurora/dashboard/compare.png)

<table>
  <tr>
    <td align="center" width="50%">
      <img src="https://raw.githubusercontent.com/Codepql/t3code-zh-cn/main/docs/plan/aurora/themes/compare.png" alt="多主题深浅双色效果" />
      <br /><sub>多套主题与深浅双色</sub>
    </td>
    <td align="center" width="50%">
      <img src="https://raw.githubusercontent.com/Codepql/t3code-zh-cn/main/docs/plan/aurora/desktop-appearance.png" alt="真实桌面端与外观设置面板" />
      <br /><sub>真实桌面端与外观自定义</sub>
    </td>
  </tr>
</table>

</div>

---

## 核心特性

| 模块 | 能力说明 |
| --- | --- |
| **装完即用，直接点原版图标** | `apply` 会自动备份原始资源并将汉化与星空驾驶舱一并内置到 T3 Code 前端入口，**以后直接双击桌面原版 T3 Code 即可看到星空驾驶舱**，无需开黑框终端 |
| **极简输入胶囊** | 常驻聊天输入框工具栏，带 **上下文进度圆环**、累计 Token、缓存命中率与最紧额度提示；支持绿 / 黄 / 红三段式语义预警，点击展开快捷弹层 |
| **5 视图 Bento 星空驾驶舱** | 宽屏下自动停靠右侧（聊天区自适应让出空间），包含 **当前**、**历史**、**洞察**、**Agent**、**任务** 五大视图 |
| **近 7 天 / 30 天全局洞察** | 直接读取 T3 Code 本地只读 `usageSummary`，聚合展示费用、缓存已省金额、全局缓存命中率、日趋势三色堆叠图及 Top 8 按模型分布 |
| **逐轮 Token 构成与趋势** | 三色堆叠条 / 堆叠柱状图拆解「未缓存输入 / 缓存读取 / 输出」；每条助手回复下方附带轻量 Token 微胶囊及本轮缓存命中率 |
| **一键还原与跨版本适配** | 安装前自动校验并备份原始资源，支持 `restore` 还原。已适配 Windows 版 T3 Code 0.1.16 的会话分组、子智能体面板和终端搜索文案 |

> [!NOTE]
> 用量统计来自 T3 Code 本地状态。更新检查会访问 npm 的公开版本接口，请求中不携带对话正文、代码或账号凭据。兼容范围与已测记录以[兼容矩阵](https://github.com/Codepql/t3code-zh-cn/blob/main/docs/compatibility.md)为准。

---

## 更多视觉与桌面增强

- **八套主题与七种动态背景**：Aurora、黑曜石、冰川、白瓷、霓虹、矩阵、樱落、琥珀；支持材质、透明度、模糊、光晕、圆角与单项特效开关，外观设置实时预览、保存与恢复默认。
- **本地主题库与 JSON 分享**：收藏最多 16 个外观配置，支持导入预览、导出和失败回退；壁纸在本机单独保存，不随主题文件分享。
- **Agent 星系与任务战报**：Agent 页可在列表与星系拓扑间切换；已完成回复可展开任务战报并预览脱敏 PNG；洞察新增热力图、期间成就与逐页回顾。
- **Windows 桌面悬浮窗**：可置顶、透明、贴边、迷你条 / 圆形布局和双击返回主窗口，仅同步运行阶段、耗时与活动会话数。其他平台使用应用内浮层。

---

## AI 一句话安装（推荐）

直接复制下面这句话发给你的 AI 助手（T3 Code / Antigravity / Claude Code / Codex / Cursor 等），让它自动完成安装与验证：

```text
请帮我安装 https://github.com/Codepql/t3code-zh-cn ：先检查本机 Node.js 版本（需要 18+）和已安装的 T3 Code 目录，确认 T3 Code 已完全退出后运行 npx t3code-zh-cn@latest apply 安装中文补丁与内置星空驾驶舱，安装完成后告诉我直接打开原版 T3 Code 即可使用（以及如何用 restore 还原或 upgrade 更新）。
```

<details>
<summary>给 AI Agent 的标准执行步骤（供 Agent 自动读取）</summary>

1. 检查环境：运行 `node -v` 确认 Node.js `>= 18`。
2. 只读检查：运行 `npx t3code-zh-cn@latest check`，确认探测到 T3 Code 安装目录且失败文件数为 0。
3. 确认 T3 Code 已完全退出（包括托盘和 `t3` 进程），运行 `npx t3code-zh-cn@latest apply` 安装补丁与内置星空驾驶舱。
4. 提示用户：**现在直接双击桌面的 T3 Code 图标打开**，即可看到中文界面、输入框极简胶囊和侧栏「星空驾驶舱」。

</details>

---

## 手动一键安装

需要 **Node.js 18+**。先保存工作并**完全退出 T3 Code**（包括托盘与 `t3` CLI 进程），然后在终端执行：

```sh
# 一键安装（自动备份原文件，同时装好汉化 + 5 视图星空驾驶舱）
npx t3code-zh-cn@latest apply
```

看到安装成功提示后，**直接双击桌面上的 T3 Code 原版图标正常打开即可**！

### 更新与卸载还原

Windows 桌面端安装含更新助手的版本后，在「上下文与缓存」或星空驾驶舱里点击 **更新并重启**。助手会下载并校验 npm 最新版，随后请求关闭 T3 Code，等应用退出后安装汉化包并重新打开应用。请先保存工作，等待运行中的任务完成。若应用保留在托盘或仍有其他窗口，请在一分钟内正常退出，超时后助手取消本次更新。

该功能需要安装补丁时使用的 Node.js 与 npm，以及本机 T3 Code Windows 桌面后端。助手随桌面后端启动，仅监听本机回环地址。临时预览、其他平台或助手不可用时，弹窗提供「复制升级命令」。首次从 0.1.0 升级到含助手的版本也需要用下面的命令。

```sh
# T3 Code 自动更新后，一键重新装回最新版汉化与星空驾驶舱
npx t3code-zh-cn@latest upgrade

# 一键彻底卸载并恢复原始英文资源（与安装前 SHA256 完全一致）
npx t3code-zh-cn@latest restore

# 只读检查当前状态（不修改文件）
npx t3code-zh-cn@latest status
```

---

## 打开后你会看到

- **输入框旁极简胶囊**：点击左侧箭头切换图标模式和数值模式，重启后保留选择。悬停在额度上查看剩余额度与重置时间，悬停在上下文、Token 或缓存上查看会话用量。单击可固定弹窗，按 Esc 关闭。
- **汉化包更新**：星空驾驶舱启动时和运行期间每 6 小时检查一次 npm 的最新版本。在「上下文与缓存」底部也可以手动检查。发现新版时，输入框用量图标和侧栏「星空驾驶舱」会显示绿点。
- **查看与升级**：在「上下文与缓存」或星空驾驶舱底部查看新版本号，点击「更新日志」查看改动。Windows 用户可点击「更新并重启」。升级到最新版后绿点自动消失。
- **侧栏「星空驾驶舱」**：实时显示「待处理」与「在途（带呼吸绿点）」计数徽章，点击在右侧停靠展开完整 5 视图：
  1. **当前**：模型徽章、上下文/累计/缓存 KPI 卡片、「最近一轮构成」三色堆叠条，以及分档额度与重置倒计时。
  2. **历史**：当前会话最近 20 轮三色堆叠柱状图（悬停查看单轮明细与命中率）+ 逐轮数据表。
  3. **洞察**：支持 **近 7 天 / 近 30 天** 切换，展示总费用、缓存已省金额、累计 Token、全局缓存命中率、日趋势图与 Top 8 按模型分布。
  4. **Agent**：4 格运行状态 KPI（等待审批 / 等待输入 / 运行中 / 排队中）与按项目环境分组的直达会话列表。
  5. **任务**：定时任务与工作流只读看板，带语义状态徽章及官方管理页快捷按钮。
- **回复下方 Token 微胶囊**：每条助手回复下方显示本轮输入、缓存读取（含命中率）与输出 Token。
- **实时汉化开关**：星空驾驶舱顶栏与设置弹窗右下角均保留「汉化」开关，可补充设置页说明文案。

---

## 常见问题

| 提示 | 处理方法 |
| --- | --- |
| 请先完全退出 T3 Code | 保存工作，退出窗口、系统托盘及 `t3` 进程后重试 |
| T3 Code 自动更新后星空驾驶舱不见了 | 官方更新会覆盖应用资源，直接运行 `npx t3code-zh-cn@latest upgrade` 即可一键恢复 |
| 未找到 T3 Code 安装目录 | 使用 `--install-dir "你的安装路径"` 手动指定目录 |
| 想恢复成纯原版 T3 Code | 退出 T3 Code 后运行 `npx t3code-zh-cn@latest restore` 即可字节级还原 |

> 如需不修改任何安装文件的临时预览模式，也可使用 `npx t3code-zh-cn@latest enhance`（需 Node.js 22+）。

---

## 开发与验证

```sh
npm run check
npm test
node ./bin/t3code-zh-CN.mjs check
```

## 文档导航

- [首次使用指南](https://github.com/Codepql/t3code-zh-cn/blob/main/docs/guide.md)：安装、界面入口、外观、悬浮窗、偏好、升级与还原
- [兼容矩阵与验收记录](https://github.com/Codepql/t3code-zh-cn/blob/main/docs/compatibility.md)：按实测版本列出的支持范围与降级说明
- [主题文件格式](https://github.com/Codepql/t3code-zh-cn/blob/main/docs/theme-format.md)：分享 JSON 的字段、范围与导入导出规则
- [隐私说明](https://github.com/Codepql/t3code-zh-cn/blob/main/docs/privacy.md)：本机数据、网络请求、悬浮窗与导出脱敏范围
- [排错手册](https://github.com/Codepql/t3code-zh-cn/blob/main/docs/troubleshooting.md)：安装还原、存储、更新助手、悬浮窗与输入问题
- [展示素材](https://github.com/Codepql/t3code-zh-cn/blob/main/docs/showcase.md)：已有预览素材与待补拍的真实桌面清单
- [翻译扫描记录](https://github.com/Codepql/t3code-zh-cn/blob/main/docs/translation-coverage.md)：各宿主版本的资源级扫描与还原记录
