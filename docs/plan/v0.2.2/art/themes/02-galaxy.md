# 02 · 星际远航

[美术入口](../README.md) · [模板清单](../../specs/c-themes.md)

- 构图与材质：深蓝星球地平线、宇航员、透明仪表
- 界面文案：下一站，未知宇宙。 / 你的每一行代码，都在拓展新的边界。
- 独立动效：星轨流动
- 素材前缀：02-galaxy

## 构图与出图

背景、强调、正文依次为 #101433 / #84CAFF / #E5EEFF。合成焦点 73% × 40%。左侧 6–49% 留给标题，底部 15% 避开主体细节。窄窗将文字移至图上方，保持主体完整。

| 图层 | 中文提示词 | English prompt |
| --- | --- | --- |
| 背景 | 2560×1440 横幅，星球弧面与远方星云，冷色逆光，左侧低对比留白，#101433 / #84CAFF / #E5EEFF | Wide 2560×1440 panorama, Backlit planetary horizon and distant nebula, subtle empty left half, #101433 / #84CAFF / #E5EEFF |
| 主体 | 1440×1440 透明底，漂浮的白色宇航员与细缆，朝左，完整轮廓 | Isolated Suspended astronaut in white with a thin tether, facing left, intact silhouette, transparent 1440×1440 |
| 装饰 | 512×512 透明底，提取主体的单个点缀元素，锐利边缘 | Single small accent from Suspended astronaut in white with a thin tether, crisp edges, transparent 512×512 |

排除文字、界面、水印、截断主体和重复轮廓。Exclude lettering, UI, watermarks, clipped subjects and duplicates. 动效单独实现，缩略图由实际合成稿导出。
