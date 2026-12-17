# 07 · 灵感宇宙

[美术入口](../README.md) · [模板清单](../../specs/c-themes.md)

- 构图与材质：彩色手绘、涂鸦贴纸、拼贴卡
- 界面文案：先有灵感，再说别的！ / 今天也要认真地胡思乱想。
- 独立动效：贴纸弹跳
- 素材前缀：07-inspiration

## 构图与出图

背景、强调、正文依次为 #FFFAE9 / #F07837 / #23374F。合成焦点 74% × 43%。左侧 6–49% 留给标题，底部 15% 避开主体细节。窄窗将文字移至图上方，保持主体完整。

| 图层 | 中文提示词 | English prompt |
| --- | --- | --- |
| 背景 | 2560×1440 横幅，象牙纸拼贴，黄绿油画棒纹理，左侧低对比留白，#FFFAE9 / #F07837 / #23374F | Wide 2560×1440 panorama, Ivory collage with lime and yellow oil pastel marks, subtle empty left half, #FFFAE9 / #F07837 / #23374F |
| 主体 | 1440×1440 透明底，涂鸦火箭拖出彩色纸带，朝左，完整轮廓 | Isolated Doodle rocket trailing colorful streamers, facing left, intact silhouette, transparent 1440×1440 |
| 装饰 | 512×512 透明底，提取主体的单个点缀元素，锐利边缘 | Single small accent from Doodle rocket trailing colorful streamers, crisp edges, transparent 512×512 |

排除文字、界面、水印、截断主体和重复轮廓。Exclude lettering, UI, watermarks, clipped subjects and duplicates. 动效单独实现，缩略图由实际合成稿导出。
