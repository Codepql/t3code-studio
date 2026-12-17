# 资产清单

[美术入口](README.md)

每个文件单独登记，缺图注明受影响任务。

| 任务 | 素材 | 本地路径 | 来源与授权 | 状态 |
| --- | --- | --- | --- | --- |
| A1 | 首页风格参考 | [首页](references/workspaces.png) | 用户提供的截图，仅参考 | 参考已归档 |
| A2 | 卡皮造型参考 | [卡皮](references/capy.png) | 用户提供的图片，分发许可待核实 | 参考已归档 |
| A1 | 城市与工作台 | [场景](../prototype/a/scene.js) | 本地绘制，供原型 | 原型 |
| A2 | 三组逐帧样片 | [角色](../prototype/a/capy.js) | 依用户参考绘制，正式发布前核实许可 | 原型 |
| C2 | sakura · bg | [sakura-bg.webp](../../../../src/enhance/design/art/sakura-bg.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | sakura · hero | [sakura-hero.webp](../../../../src/enhance/design/art/sakura-hero.webp) | Bject 实拍，CC BY 4.0，见 [NOTICE](../../../../NOTICE.md) | 已制作 |
| C2 | sakura · thumb | [sakura-thumb.webp](../../../../src/enhance/design/art/sakura-thumb.webp) | 同一照片等比缩小并转为 WebP | 已制作 |
| C2 | galaxy · bg | [galaxy-bg.webp](../../../../src/enhance/design/art/galaxy-bg.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | galaxy · hero | [galaxy-hero.webp](../../../../src/enhance/design/art/galaxy-hero.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | galaxy · thumb | [galaxy-thumb.webp](../../../../src/enhance/design/art/galaxy-thumb.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | wealth · bg | [wealth-bg.webp](../../../../src/enhance/design/art/wealth-bg.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | wealth · hero | [wealth-hero.webp](../../../../src/enhance/design/art/wealth-hero.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | wealth · thumb | [wealth-thumb.webp](../../../../src/enhance/design/art/wealth-thumb.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | forest · bg | [forest-bg.webp](../../../../src/enhance/design/art/forest-bg.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | forest · hero | [forest-hero.webp](../../../../src/enhance/design/art/forest-hero.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | forest · thumb | [forest-thumb.webp](../../../../src/enhance/design/art/forest-thumb.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | cyberpunk · bg | [cyberpunk-bg.webp](../../../../src/enhance/design/art/cyberpunk-bg.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | cyberpunk · hero | [cyberpunk-hero.webp](../../../../src/enhance/design/art/cyberpunk-hero.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | cyberpunk · thumb | [cyberpunk-thumb.webp](../../../../src/enhance/design/art/cyberpunk-thumb.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | black-gold · bg | [black-gold-bg.webp](../../../../src/enhance/design/art/black-gold-bg.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | black-gold · hero | [black-gold-hero.webp](../../../../src/enhance/design/art/black-gold-hero.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | black-gold · thumb | [black-gold-thumb.webp](../../../../src/enhance/design/art/black-gold-thumb.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | inspiration · bg | [inspiration-bg.webp](../../../../src/enhance/design/art/inspiration-bg.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | inspiration · hero | [inspiration-hero.webp](../../../../src/enhance/design/art/inspiration-hero.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | inspiration · thumb | [inspiration-thumb.webp](../../../../src/enhance/design/art/inspiration-thumb.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | capybara · bg | [capybara-bg.webp](../../../../src/enhance/design/art/capybara-bg.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | capybara · hero | [capybara-hero.webp](../../../../src/enhance/design/art/capybara-hero.webp) | 本期 AI 生成，项目内置 | 已制作 |
| C2 | capybara · thumb | [capybara-thumb.webp](../../../../src/enhance/design/art/capybara-thumb.webp) | 本期 AI 生成，项目内置 | 已制作 |
| F3 | 卡皮像素图集 | [capy.png](../../../../src/enhance/design/capy.png) | 参考用户图片，以项目内[生成器](../../../../tools/build-capy.mjs)绘制 | 3 套装扮 × 16 组动作 × 8 帧 × 两种细节 |

I1 三套装扮共用上表图集，行号见[动画映射](CAPY-ANIMATION.md)。B、D、E、G、H、J 复用现有素材或界面绘制，无独立位图需求。

## C2 交付说明

八套背景、透明主体与合成缩略图来自本期生成的两张图集，未复制参考项目素材。背景 623×308，主体宽 356，缩略图 156×78。各套装饰采用 [CSS 动效](../../../../src/enhance/design/workspace.mjs) 替代单独的 accent 位图，支持静态回退。焦点横坐标见[模板表](../../../../src/enhance/design/workspace-templates.mjs)的 x 百分比，纵向居中。插画以 WebP 随包内嵌，渲染时只设置当前模板的大图，图库缩略图延迟解码。
