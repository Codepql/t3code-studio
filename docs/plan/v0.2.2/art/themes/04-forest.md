# 04 · 森系物语

[美术入口](../README.md) · [模板清单](../../specs/c-themes.md)

- 构图与材质：奶白与鼠尾草绿、森林透光、纸质卡
- 界面文案：慢慢来，也会很快。 / 在安静的时光里，让灵感自然生长。
- 独立动效：树影摇曳
- 素材前缀：04-forest

## 构图与出图

背景、强调、正文依次为 #F1F4E4 / #64814D / #253D31。合成焦点 75% × 58%。左侧 6–49% 留给标题，底部 15% 避开主体细节。窄窗将文字移至图上方，保持主体完整。

| 图层 | 中文提示词 | English prompt |
| --- | --- | --- |
| 背景 | 2560×1440 横幅，清晨森林和薄雾，斑驳阳光，左侧低对比留白，#F1F4E4 / #64814D / #253D31 | Wide 2560×1440 panorama, Misty woodland at dawn with dappled light, subtle empty left half, #F1F4E4 / #64814D / #253D31 |
| 主体 | 1440×1440 透明底，苔藓石台上蜷睡的小鹿，朝左，完整轮廓 | Isolated Fawn asleep on a mossy ledge, facing left, intact silhouette, transparent 1440×1440 |
| 装饰 | 512×512 透明底，提取主体的单个点缀元素，锐利边缘 | Single small accent from Fawn asleep on a mossy ledge, crisp edges, transparent 512×512 |

排除文字、界面、水印、截断主体和重复轮廓。Exclude lettering, UI, watermarks, clipped subjects and duplicates. 动效单独实现，缩略图由实际合成稿导出。
