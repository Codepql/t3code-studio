# 14 · 技术架构与性能预算

[总计划与进度](../spce.md) · 上一篇 [13 外观与个性化设置中心](spce-13.md) · 下一篇 [15 版本路线与开发交接](spce-15.md)

**B5、F5、G4、L1–L4 · 跨版本**

模块树见原文，实际代码链接见[总计划第 5 节](../spce.md#5-代码入口与实现约束)。数据读取、显示状态、绘制、销毁分别验证。优先按已交付组件拆分，保持轻量注入。

## 接入顺序

1. 将新依赖显式传入 buildEnhanceExpression 产生的浏览器脚本。新增源文件同步维护 patch.mjs 中的 enhanceFiles、语法检查和 npm 文件清单。
2. 每个挂载点提供销毁路径。重复挂载前释放旧监听、订阅、定时器、动画帧和图形资源。用生成的注入脚本做真实挂载，检查模块作用域遗漏。
3. 现有两处轮询只更新数据。静态内容按变化刷新，动画按可见性调度。先降低粒子数量，再降级模糊与光晕，始终保留关键文字。
4. 对照基线分别录制待机、连续生成、代码滚动、中文输入、切换主题、面板连续开关、隐藏恢复。记录帧耗时 P95、CPU、GPU、内存和残留节点。目标与命令见[总计划第 6 节](../spce.md#6-验收与发布操作)。

## 原始提案全文节选

以下原样保留本项提案，含示例和候选设计。完整附件见[原始文本](../../original-proposal.txt)。

```text
四、技术架构也建议同步升级
目前的项目里，src/enhance/index.mjs 和 session-view.mjs 已经承担了大量界面与交互逻辑。继续往里面堆特效，后续维护成本会越来越高。

建议逐步拆出独立的视觉系统。
src/enhance/
├── design/
│   ├── tokens.mjs          # 颜色、间距、圆角、阴影
│   ├── themes.mjs          # 主题系统
│   ├── typography.mjs      # 字体与数字排版
│   └── motion.mjs          # 统一动效参数
│
├── effects/
│   ├── energy-core.mjs     # 动态能量核心
│   ├── particles.mjs       # 粒子系统
│   ├── ambient-light.mjs   # 环境光
│   ├── waveform.mjs        # 动态波形
│   └── spotlight.mjs       # 鼠标跟随光效
│
├── components/
│   ├── dynamic-island.mjs
│   ├── glass-card.mjs
│   ├── animated-number.mjs
│   ├── agent-graph.mjs
│   └── mission-report.mjs
│
└── preferences/
    ├── appearance.mjs
    └── settings.mjs
技术上优先考虑 CSS、SVG、Canvas 和 Web Animations API，尽量保持当前轻量化、内置注入的安装方式。

另外，我注意到当前会话视图和逐轮数据视图分别有 750ms、800ms 的定时更新机制。加入高频视觉动效后，建议将数据更新与动画渲染分离，避免重复渲染造成卡顿。

炫酷的前提是流畅。

建议将以下指标作为设计目标：
- 动效尽量稳定在 60 FPS
- 窗口隐藏后暂停非必要动画
- 静态状态下减少 CPU、GPU 占用
- 不影响聊天输入和代码滚动
- 支持系统减少动态效果设置
- 所有重型特效均可独立关闭
```
