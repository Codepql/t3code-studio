# B 阶段 · 四套主题验证

在完整仪表盘右上角点击「外观」。首次默认极光、跟随宿主。选择后立即生效。恢复默认只影响主题及明暗模式。不可写入本地存储时显示「仅本窗口生效」。

![主题对比，上深下浅](compare.png)

| 主题 | 浅色 | 深色 |
| --- | --- | --- |
| 极光 | [全窗](aurora-light.png) | [全窗](aurora-dark.png) |
| 黑曜石 | [全窗](obsidian-light.png) | [全窗](obsidian-dark.png) |
| 冰川 | [全窗](glacier-light.png) | [全窗](glacier-dark.png) |
| 白瓷 | [全窗](porcelain-light.png) | [全窗](porcelain-dark.png) |

截图来自 1280 × 840 的 Chrome 隔离页面。工具加载正式 buildEnhanceExpression 产物，提供模拟宿主 URL、会话与用量，阻止网络访问。周边页面沿用 A 阶段原型。中央动态仪表和状态动画属于 C、D 阶段。

仓库根目录运行 npm run check、npm test、npm run pack:check。本阶段 38 项测试通过，打包预览包含主题与偏好模块。CLI 测试在临时安装副本验证仅修改主题文件后升级和还原。

已安装 Chrome 且 Node 能加载 Playwright 时，执行 `node tools/verify-themes.mjs` 可重新生成八张全窗图。检查重复挂载、卸载、偏好恢复、重置、宿主隔离、360px 窄窗入口和 Esc。比较图为八张图的裁剪拼版。

未修改本机已安装的 T3 Code，真实 Electron 宿主跨重启、输入法和系统缩放仍待桌面验证。
