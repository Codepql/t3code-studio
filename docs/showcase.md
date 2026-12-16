# 展示素材清单

本清单区分**已有可公开素材**与**集中验收后需补拍的真实桌面素材**，避免把原型或组件夹具当成正式桌面效果。

## 已有素材

| 素材 | 路径 | 说明 |
| --- | --- | --- |
| 原始界面截图 | [preview.png](preview.png) | 仓库原有预览图，对应早期版本界面 |
| 本地交互原型 | [plan/aurora/index.html](plan/aurora/index.html) | 可本地打开的原型，演示状态切换、胶囊展开、面板与切页；演示数据为模拟 |
| 原型操作回放 | [plan/aurora/demo.webp](plan/aurora/demo.webp) | 原型连续操作回放，不是真实宿主录屏 |
| 灵动岛动效 | [plan/aurora/island/motion.webp](plan/aurora/island/motion.webp) | 组件夹具中的状态动效 |
| 三方案对照 | [plan/aurora/compare.png](plan/aurora/compare.png) | 早期高保真对照稿 |
| 五视图与主题截图 | [plan/aurora/dashboard/](plan/aurora/dashboard/README.md)、[plan/aurora/themes/](plan/aurora/themes/README.md)、[plan/aurora/island/](plan/aurora/island/README.md) | 隔离浏览器（Chrome）与模拟数据下的组件验证记录 |
| 真实宿主欢迎页 | [plan/aurora/desktop-welcome.png](plan/aurora/desktop-welcome.png) | 独立安装副本与临时用户目录启动 T3 Code 0.1.16 补丁后的欢迎页，仅覆盖欢迎页与挂载/偏好迁移，不含已登录工作区 |
| 真实宿主主界面 / 仪表盘 / 外观 / 输入区 | [plan/aurora/desktop-main.png](plan/aurora/desktop-main.png)、[desktop-dashboard.png](plan/aurora/desktop-dashboard.png)、[desktop-appearance.png](plan/aurora/desktop-appearance.png)、[desktop-composer.png](plan/aurora/desktop-composer.png) | 同一隔离副本的免登录与无项目空状态截图，覆盖侧栏入口、宽屏停靠、外观设置与输入框胶囊；不含已登录会话数据 |

## 待集中验收补拍

以下素材需要真实 T3 Code 桌面会话与最终候选构建，当前尚未采集，**在补齐前不标记发布完成**：

- [ ] 首次安装与首次打开的完整流程（真实桌面；欢迎页与空状态输入已截取，已登录会话待补拍）
- [ ] 八套主题 × 深浅模式：新会话、运行中、数据满载（隔离组件已验证；真实会话待补拍）
- [ ] 灵动岛连续状态：待机、思考、输出、执行命令、多 Agent、待批准、待输入、成功、失败
- [ ] 窄屏浮层、右侧停靠、125% / 150% 缩放
- [ ] 外观设置、主题 JSON 导入预览 / 取消 / 失败回退
- [ ] 动态背景与壁纸切换、暂停、清除
- [ ] Agent 列表与星系切换、全屏观赏、节点详情
- [ ] 任务战报展开、脱敏 PNG 预览与保存
- [ ] Windows 桌面悬浮窗：迷你条 / 圆形、贴边、跨屏移除恢复、双击返回
- [ ] 更新助手下载 / 退出等待 / 超时取消 / 命令行回退
- [ ] 30–60 秒展示视频与静置 / 运行动效对比录屏（记录设备、分辨率、档位、帧耗时）

## 隔离验证脚本

已有脚本使用 Playwright + 本机 Chrome，修改组件后可重新生成对应组件截图：

```sh
node tools/verify-themes.mjs
node tools/verify-dashboard.mjs
node tools/verify-island.mjs
node tools/verify-acceptance.mjs
```

这些脚本只验证隔离页面与模拟数据。桌面截图、录屏与性能记录需要按[兼容矩阵](compatibility.md)中的验收模板单独执行并保存证据哈希或链接。
