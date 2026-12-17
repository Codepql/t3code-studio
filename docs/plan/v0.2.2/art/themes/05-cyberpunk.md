# 05 · 赛博霓虹

[美术入口](../README.md) · [模板清单](../../specs/c-themes.md)

- 构图与材质：蓝紫夜城、切角边框、网格
- 界面文案：SYSTEM ONLINE / 初始化完成，等待你的下一条指令。
- 独立动效：扫描线、电流
- 素材前缀：05-cyberpunk

## 构图与出图

背景、强调、正文依次为 #090E24 / #5FFFE1 / #EBF7FF。合成焦点 76% × 46%。左侧 6–49% 留给标题，底部 15% 避开主体细节。窄窗将文字移至图上方，保持主体完整。

| 图层 | 中文提示词 | English prompt |
| --- | --- | --- |
| 背景 | 2560×1440 横幅，雨夜高楼与蓝紫霓虹，逆光雾，左侧低对比留白，#090E24 / #5FFFE1 / #EBF7FF | Wide 2560×1440 panorama, Rainy violet skyline with luminous blue haze, subtle empty left half, #090E24 / #5FFFE1 / #EBF7FF |
| 主体 | 1440×1440 透明底，悬空环形信号塔，青色电弧，朝左，完整轮廓 | Isolated Hovering signal ring tower with cyan arcs, facing left, intact silhouette, transparent 1440×1440 |
| 装饰 | 512×512 透明底，提取主体的单个点缀元素，锐利边缘 | Single small accent from Hovering signal ring tower with cyan arcs, crisp edges, transparent 512×512 |

排除文字、界面、水印、截断主体和重复轮廓。Exclude lettering, UI, watermarks, clipped subjects and duplicates. 动效单独实现，缩略图由实际合成稿导出。
