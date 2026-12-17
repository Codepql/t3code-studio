# Aurora · 首轮视觉评审

[打开本地原型](index.html) · [播放操作回放](demo.webp) · [返回开发计划](../v0.2.0/spce.md)

直接用 Chrome 或 Edge 打开 index.html，保留同目录的 style.css 与 app.js。无需启动服务器。原型使用模拟数据，输入框仅在本页替换示例提问。顶部工具条仅供评审。

## A1 · 基线范围

2026-12-16。Windows，Chrome 1440 × 900，缩放 100%。本机 CLI 报告宿主 0.1.15 已安装补丁。未打开真实工作区。以下图片使用本仓库 v0.1.1 的 mountSessionDashboard 挂载到模拟聊天布局，隔离浏览器阻止网络请求。未确认本机装入的补丁版本，不能作为 Electron 桌面实拍。另见[仓库原有桌面图](../../preview.png)。

[展开](base-expanded.png) · [折叠](base-folded.png) · [弹窗](base-popup.png) · [停靠](base-docked.png) · [新会话与用量缺失](base-empty.png) · [长对话](base-long.png)

## A2 · 同场景对照

![左至右为极光、赛博、极简，上深下浅](compare.png)

| 设计 | 深色全窗 | 浅色全窗 | 深色弹窗 | 浅色弹窗 |
| --- | --- | --- | --- | --- |
| Aurora | [查看](Aurora-dark.png) | [查看](Aurora-light.png) | [查看](Aurora-dark-detail.png) | [查看](Aurora-light-detail.png) |
| Cyber | [查看](Cyber-dark.png) | [查看](Cyber-light.png) | [查看](Cyber-dark-detail.png) | [查看](Cyber-light-detail.png) |
| Minimal | [查看](Minimal-dark.png) | [查看](Minimal-light.png) | [查看](Minimal-dark-detail.png) | [查看](Minimal-light-detail.png) |

## A3 · 体验顺序

1. 关掉右侧面板，点「演示」，观察待机、思考、生成、执行、等待和完成。下拉菜单可另选失败、无数据。
2. 点击胶囊右侧箭头折叠。悬停预览，点击固定，再从浮层打开完整仪表盘。依次切换五页，Esc 关闭。
3. 同一状态下切换三种设计和明暗。缩窄窗口，检查浮层与输入框。顶部控件保留在原型中，正式版本不占该行。
4. [操作回放](demo.webp)为浏览器连续取帧生成的动图，经过缩放与重新定时，只展示交互顺序，不能判断实机帧率。

## A4 · 首选方案与后续调整

推荐 Aurora 作为 Pro 的视觉基准。深色稿以石墨底和青紫细线构成外轨，浅色稿用半透明紫影保留轮廓。数字和真实进度内环保持静止，外轨承担运动。小尺寸预览仍能看到同样的曲线。原型阶段选择，尚未由用户定稿。

Cyber 的刻度辨识度高，但点阵和多层刻度容易与小字争夺注意力。保留给 Ultra 方向，正式稿应让装饰刻度与真实进度清晰分离。Minimal 的留白最适合长时间驻留，保留作 Zen 方向，省去持续转动。

B 阶段建议先提取颜色与运动参数。C 阶段在真实宿主验证停靠宽度、工具栏和输入法。D 阶段再接入真实轮次，区分思考、输出和命令的轨道变化。当前只有演示状态，历史、洞察、Agent、任务为静态示例，未接入真实用量、文件变更或发送操作。

已在 Chrome 检查八种状态、折叠、悬停、点击固定、Esc、从弹窗进入面板与五页切换。320、390、768、1280 像素宽度下检查了页面横向溢出。尚未做桌面性能、真实数据或安装升级验收。
