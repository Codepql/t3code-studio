# 03 · 财神驾到

[美术入口](../README.md) · [模板清单](../../specs/c-themes.md)

- 构图与材质：红金国潮、祥云、财神与元宝、印章按钮
- 界面文案：今天先把项目搞赚钱！ / 功德 +1，Bug -1，收入翻倍。
- 独立动效：金币闪烁
- 素材前缀：03-wealth

## 构图与出图

背景、强调、正文依次为 #FFF1D4 / #C42F22 / #662310。合成焦点 78% × 49%。左侧 6–49% 留给标题，底部 15% 避开主体细节。窄窗将文字移至图上方，保持主体完整。

| 图层 | 中文提示词 | English prompt |
| --- | --- | --- |
| 背景 | 2560×1440 横幅，朱红宫墙与烫金祥云，暖侧光，左侧低对比留白，#FFF1D4 / #C42F22 / #662310 | Wide 2560×1440 panorama, Vermilion palace, gold foil clouds, warm side light, subtle empty left half, #FFF1D4 / #C42F22 / #662310 |
| 主体 | 1440×1440 透明底，捧元宝的圆脸财神，立体剪纸，朝左，完整轮廓 | Isolated Round-faced wealth deity with ingot in layered cut paper, facing left, intact silhouette, transparent 1440×1440 |
| 装饰 | 512×512 透明底，提取主体的单个点缀元素，锐利边缘 | Single small accent from Round-faced wealth deity with ingot in layered cut paper, crisp edges, transparent 512×512 |

排除文字、界面、水印、截断主体和重复轮廓。Exclude lettering, UI, watermarks, clipped subjects and duplicates. 动效单独实现，缩略图由实际合成稿导出。
