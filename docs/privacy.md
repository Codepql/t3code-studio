# 隐私说明

本插件尽量让所有统计、外观与备份只留在本机。以下按数据类型和网络行为说明实际实现，便于在验收或发布前核对。

## 本机保存的数据

| 数据 | 位置 | 是否离开本机 |
| --- | --- | --- |
| 汉化开关、胶囊折叠状态 | 浏览器 `localStorage`：`t3code-enhance:translate-ui`、`t3code-enhance:usage-collapsed` | 否 |
| 外观与主题偏好 | `localStorage`：`t3code-enhance:appearance`、`t3code-enhance:theme-library` | 否 |
| 完成提示音去重记录 | `localStorage`：`t3code-enhance:played-runs`（仅保存会话标识和轮次标识） | 否 |
| 本地壁纸 | IndexedDB 数据库 `t3code-enhance-wallpaper`，图片在本机缩放后以 WebP 保存 | 否 |
| 安装状态与原始备份 | CLI 数据目录（默认 `~/.t3/localization/zh-CN`），含 `state.json` 与 `backups/<sha256>.server.asar` | 否 |
| 桌面悬浮窗位置与透明度 | 数据目录下 `monitor-position.json` | 否 |
| 仪表盘波形样式 | 本地存储 `t3code-enhance:signal-mode` | 否 |
| 导出文件（主题 JSON、战报 / 回顾 PNG） | 仅保存到用户通过文件选择器或浏览器下载指定的位置 | 仅用户主动分享时离开本机 |

星空驾驶舱的用量、历史、Agent、任务与洞察数据来自 T3 Code 本地只读状态，插件本身不建立远程数据库，也不收集遥测。

## 网络请求

| 场景 | 地址与内容 |
| --- | --- |
| 检查汉化包更新 | `GET https://registry.npmjs.org/t3code-zh-cn/latest`，使用 `credentials: 'omit'`、`referrerPolicy: 'no-referrer'`，不携带会话、代码或账号信息 |
| 一键更新下载 | 通过本机 npm 访问 `https://registry.npmjs.org/` 下载 `t3code-zh-cn` 最新版；由用户点击「更新并重启」触发 |
| 文档与仓库链接 | 仅在用户点击「GitHub」「更新日志」「官方用量」等链接时打开外部页面 |
| 本机更新助手与悬浮窗通信 | 仅监听 `127.0.0.1` 随机端口，校验来源 `t3code://app`、随机令牌与请求头；不对外网开放 |

插件不发送对话正文、项目名、文件内容、代码或账号凭据。T3 Code 宿主自身的数据处理和遥测由宿主决定，不在本插件控制范围内。

## 桌面悬浮窗的数据范围

悬浮窗通过本机回环接口仅同步：

- 运行阶段（`idle`、`active`、`thinking`、`output`、`command`、`agents`、`approval`、`input`、`queued`、`completed`、`failed`、`stopped`）
- 已运行耗时
- 活动会话数量
- 开发版还同步主题的背景、正文、次要文字、强调色和缓存色，以及动效档位和波形类型。仅接受六位十六进制颜色与预设选项，不传壁纸或文件路径。

不发送项目名、会话标题、对话内容或逐 Agent 用量。缺少可信实时输出计数时，悬浮窗和面板只显示「活动动画 / 生成速率暂无数据」，不会伪造速率。

## 导出与分享的脱敏范围

- **主题 JSON**：只包含[主题文件格式](theme-format.md)列出的颜色、枚举、布尔值、范围内数值和主题名称；不含壁纸、路径、账号、脚本、任意 CSS 或外部资源地址。
- **任务战报 / 回顾 PNG**：使用独立数值模板，只绘制固定标题、字段标签与已经核实的数值；预览默认不包含项目名、路径、账号、代码或对话内容。只有用户主动保存或另存时才写入所选位置。
- **本地回顾**可在界面中显示期内用量最高的模型名称，但导出 PNG 不包含模型标识。

## 更新与还原

- 更新助手在下载后校验包名、版本与命令行入口，再等待 T3 Code 正常退出；不会强制结束用户任务，超时后取消本次更新并保留现有安装。
- 原始 `server.asar` 的备份写入数据目录并校验 SHA256；`restore` 恢复的字节与安装前一致。应用自动更新后如果资源哈希已变化，`restore` 会拒绝用旧备份覆盖新版，并提示新版本本身已是英文。
- 删除插件或还原英文不会自动删除浏览器存储中的外观偏好与壁纸；如需彻底清除，可在 T3 Code 中重置站点数据或手动清除对应 `localStorage` / IndexedDB 键。
