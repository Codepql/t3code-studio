<div align="center">

# T3 Code 星空驾驶舱 & 简体中文补丁

**安装一次，直接点原版图标即可生效：8 套梦幻工作空间主题 · 卡皮巴拉桌面宠物 · 侧边栏星空驾驶舱 · 完整简体中文界面**

[![npm version](https://img.shields.io/npm/v/t3code-zh-cn?style=flat-square&color=2563eb)](https://www.npmjs.com/package/t3code-zh-cn)
[![license](https://img.shields.io/github/license/Codepql/t3code-zh-cn?style=flat-square&color=15803d)](./LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D18-0f766e?style=flat-square)](https://nodejs.org/)
[![T3 Code](https://img.shields.io/badge/T3%20Code-0.1.8%20~%200.1.16-7c3aed?style=flat-square)](https://github.com/Codepql/t3code-zh-cn/blob/main/docs/compatibility.md)

[一键安装](#install) / 梦幻主题皮肤 / 卡皮巴拉桌宠 / 侧栏星空驾驶舱 / 极简输入胶囊 / 一键还原

<br />

### 梦幻工作空间主题

![8 套梦幻工作空间主题一览](./docs/showcase/themes.png)

<br />

### 桌面宠物 & 侧边栏驾驶舱

<table>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/showcase/capy-pet.png" alt="卡皮巴拉桌面宠物与实时迷你仪表盘" />
      <br /><sub><b>卡皮巴拉桌面宠物（Capy）</b>：3 套装扮、主题联动、气泡提醒与实时迷你仪表盘</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/showcase/sidebar-cockpit.png" alt="侧边栏实时徽章与右侧停靠星空驾驶舱" />
      <br /><sub><b>侧边栏与星空驾驶舱</b>：实时状态徽章、极简输入胶囊、右侧停靠面板与主题/桌宠入口</sub>
    </td>
  </tr>
</table>

<details>
<summary>展开查看：5 视图 Bento 星空驾驶舱全景（当前 / 历史 / 洞察 / Agent / 任务）</summary>
<br />
<img src="./docs/plan/aurora/dashboard/compare.png" alt="T3 Code 星空驾驶舱 5 视图全景" />
</details>

</div>

---

## 核心特性

| 模块 | 能力说明 |
| --- | --- |
| **装完即用，直接点原版图标** | `apply` 自动备份原文件并将汉化、主题、桌宠与星空驾驶舱内置到 T3 Code 前端入口，**以后直接双击桌面原版 T3 Code 即可使用**，无需常驻黑框终端 |
| **8 套梦幻工作空间主题 + 自定义** | 内置 **樱花来信、财神驾到、森系物语、赛博霓虹、黑金殿堂、星际远航、灵感宇宙、卡皮巴拉工坊** 及星轨默认主题；支持毛玻璃快捷起草卡片、文案变量、自定义上传背景/主体图与多副本复用 |
| **卡皮巴拉桌面宠物（Capy）** | 15 组像素逐帧动作、3 套装扮（原版紫卫衣 / 樱花 / 赛博）与 4 种主题联动模式；Windows 支持独立置顶悬浮窗（鼠标穿透、滚轮缩放、全屏隐藏、消息气泡与实时迷你仪表盘），其他平台自动回退应用内桌宠 |
| **侧边栏星空驾驶舱** | 侧栏实时展示「待处理」与「在途（呼吸绿点）」计数徽章；宽屏下自动停靠右侧，集成 **当前 / 历史 / 洞察 / Agent / 任务 / 主题** 视图与底部 **🐾 桌宠** 快捷入口 |
| **极简输入胶囊与逐轮用量** | 常驻输入框工具栏，展示上下文进度圆环、累计 Token、缓存命中率与最紧额度预警（绿/黄/红）；每条助手回复下方附带轻量 Token 微胶囊，支持展开任务战报与脱敏 PNG 导出 |
| **7 天 / 30 天全局洞察与 Agent 星系** | 读取本地只读 `usageSummary`，呈现费用、缓存已省金额、日趋势堆叠图、Top 8 按模型分布、热力图与期间成就；Agent 页支持列表与星系拓扑切换 |
| **安全更新与一键字节级还原** | Windows 桌面端支持应用内 **更新并重启**；任何时候可执行 `restore` 字节级恢复为安装前的纯原版 T3 Code |

> [!NOTE]
> 所有用量与任务统计均来自 T3 Code 本地只读状态。版本更新检查仅访问 npm 公开版本接口，不上传任何对话内容、代码或账号凭据。兼容范围以[兼容矩阵](https://github.com/Codepql/t3code-zh-cn/blob/main/docs/compatibility.md)为准。

---

<a id="install"></a>

## AI 一句话安装（推荐）

直接复制下面这句话发给你的 AI 助手（T3 Code / Antigravity / Claude Code / Codex / Cursor 等），让它自动完成检查与安装：

```text
请帮我安装 https://github.com/Codepql/t3code-zh-cn ：先检查本机 Node.js 版本（需要 18+）和已安装的 T3 Code 目录，确认 T3 Code 已完全退出后运行 npx t3code-zh-cn@latest apply 安装中文补丁与内置星空驾驶舱，安装完成后告诉我直接打开原版 T3 Code 即可使用（以及如何用 restore 还原或 upgrade 更新）。
```

<details>
<summary>给 AI Agent 的标准执行步骤（供 Agent 自动读取）</summary>

1. 检查环境：运行 `node -v` 确认 Node.js `>= 18`。
2. 只读检查：运行 `npx t3code-zh-cn@latest check`，确认探测到 T3 Code 安装目录且失败文件数为 0。
3. 确认 T3 Code 已完全退出（包括托盘和 `t3` 进程），运行 `npx t3code-zh-cn@latest apply` 安装补丁与内置增强模块。
4. 提示用户：**现在直接双击桌面的 T3 Code 图标打开**，即可看到中文界面、梦幻主题、输入框极简胶囊、侧栏「星空驾驶舱」与卡皮桌宠入口。

</details>

---

## 手动一键安装与管理

需要 **Node.js 18+**。先保存工作并**完全退出 T3 Code**（包括托盘与 `t3` CLI 进程），在终端执行：

```sh
# 一键安装（自动备份原文件，装好简体中文 + 主题 + 桌宠 + 星空驾驶舱）
npx t3code-zh-cn@latest apply

# T3 Code 官方更新后，一键重新装回最新版补丁
npx t3code-zh-cn@latest upgrade

# 一键彻底卸载并恢复原始英文资源（与安装前 SHA256 完全一致）
npx t3code-zh-cn@latest restore

# 只读检查当前状态（不修改文件）
npx t3code-zh-cn@latest status
```

> **Windows 应用内更新**：安装含更新助手的版本后，可在「上下文与缓存」或星空驾驶舱底部点击 **更新并重启**，助手会自动下载校验新版并在窗口退出后完成替换与重开（仅监听本机回环地址）。如需不改写安装文件的临时预览，可运行 `npx t3code-zh-cn@latest enhance`（需 Node.js 22+）。

---

## 打开后怎么玩

1. **切换梦幻主题**：点击左侧栏 **星空驾驶舱** → 顶部 **主题** 页，直接点选 8 套内置主题或「自定义」上传自己的背景图/主体图与标题文案；高级配色、材质、模糊度、动态背景与 16 组本地主题库收纳在 **外观** 页。
2. **召唤卡皮巴拉桌宠**：点击驾驶舱底部 **🐾 桌宠**，一键开启桌宠并配置装扮联动、消息气泡、鼠标穿透、滚轮缩放及实时迷你仪表盘字段。
3. **随时查看上下文与额度**：输入框右下角 **极简胶囊** 可在图标模式与数值模式间切换；悬停看分档额度与重置倒计时，单击固定详情弹层。
4. **查看全局洞察与战报**：驾驶舱内可随时切换 **当前 / 历史 / 洞察 / Agent / 任务** 视图，已完成回复下方可展开任务战报并生成脱敏分享海报。

---

## 常见问题

| 提示 / 场景 | 处理方法 |
| --- | --- |
| 提示「请先完全退出 T3 Code」 | 保存工作，退出窗口、系统托盘及 `t3` 进程后重试 |
| T3 Code 自动更新后补丁失效 | 官方更新会覆盖应用资源，运行 `npx t3code-zh-cn@latest upgrade` 即可恢复 |
| 未找到 T3 Code 安装目录 | 使用 `--install-dir "你的安装路径"` 手动指定目录 |
| 想恢复成纯原版 T3 Code | 退出 T3 Code 后运行 `npx t3code-zh-cn@latest restore` 字节级还原 |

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
- [展示素材](https://github.com/Codepql/t3code-zh-cn/blob/main/docs/showcase.md)：已有预览素材与实机展示清单
- [翻译扫描记录](https://github.com/Codepql/t3code-zh-cn/blob/main/docs/translation-coverage.md)：各宿主版本的资源级扫描与还原记录
