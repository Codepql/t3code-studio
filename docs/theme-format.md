# 主题文件格式

外观设置里的「导入 JSON / 导出 JSON」使用带格式版本的本地分享文件。它只描述可移植的外观参数，不包含脚本、任意 CSS、外部资源地址、壁纸文件、路径或账号信息。实现位于 `src/enhance/preferences/theme-library.mjs` 与 `src/enhance/preferences/appearance.mjs`。

## 文件结构

```json
{
  "version": 1,
  "name": "夜间冰川",
  "appearance": {
    "version": 1,
    "theme": "glacier",
    "mode": "dark",
    "motion": "pro",
    "material": "glass",
    "background": "aurora",
    "transparency": 0,
    "blur": 10,
    "glow": 11,
    "radius": 16,
    "backgroundStrength": 16,
    "backgroundMask": true,
    "backgroundPaused": false,
    "sound": false,
    "tint": ["#6541c7", "#b4a1ff"],
    "effects": {
      "orbit": true,
      "flow": true,
      "numbers": true,
      "spotlight": true,
      "particles": true,
      "celebration": true
    }
  }
}
```

## 顶层字段

| 字段 | 类型 | 规则 |
| --- | --- | --- |
| `version` | 整数 | 必须为 `1`；其他版本拒绝导入 |
| `name` | 字符串 | 去掉首尾空白后 1 至 48 个字符，不能包含控制字符 |
| `appearance` | 对象 | 只能是普通对象，字段见下表 |

顶层不允许出现除 `version`、`name`、`appearance` 以外的字段。文件大小必须在 2 字节至 96 KB 之间。

## appearance 字段

只接受以下字段；未知字段、错误类型或越界数值会拒绝整个文件：

| 字段 | 允许值 |
| --- | --- |
| `version` | 可选，存在时必须为 `1` |
| `theme` | `aurora`、`obsidian`、`glacier`、`porcelain`、`cyber`、`matrix`、`sakura`、`amber` |
| `mode` | `auto`（跟随宿主）、`light`、`dark` |
| `motion` | `zen`、`pro`、`ultra` |
| `material` | `glass`、`solid` |
| `background` | `aurora`、`stars`、`grid`、`matrix`、`particles`、`contours`。`wallpaper` 属于本地壁纸，不进入主题文件：导出时自动移除，导入文件出现 `wallpaper` 会被拒绝 |
| `transparency` | 整数 0–20 |
| `blur` | 整数 0–24 |
| `glow` | 整数 0–24 |
| `radius` | 整数 4–24 |
| `backgroundStrength` | 整数 0–35 |
| `backgroundMask` / `backgroundPaused` / `sound` | 布尔值 |
| `tint` | 恰好两个六位十六进制颜色，如 `["#6541c7","#b4a1ff"]`，分别对应浅色与深色光晕 |
| `effects` | 对象，可含 `orbit`、`flow`、`numbers`、`spotlight`、`particles`、`celebration`，值均为布尔值 |

未提供的字段由内置主题和默认外观补齐。内置主题本身不可被主题文件改写。

## 导入、预览与失败回退

1. 点击「导入 JSON」选择文件后先校验结构和字段，再**预览**到当前界面，不会立即写入存储。
2. 点「保存外观」确认保存；点「取消预览」或关闭面板会恢复导入前的已保存外观。
3. 校验失败、JSON 语法错误、文件过大或不支持的字段会显示提示（例如「主题文件格式无效」「主题文件含有不支持的外观字段」），**保留当前可用主题与设置**。
4. 本地收藏最多保存 16 项；同名收藏会覆盖旧项。损坏的本地收藏条目在读取时跳过，并尝试写回清理后的列表。

## 导出

- 导出的 JSON 只包含可移植外观字段，已移除 `wallpaper` 背景与所有本地壁纸数据。
- 优先使用系统文件选择器保存；不可用时回退为浏览器下载 `t3code-theme.json`，由用户自行保存。
- 不包含账号、项目名、路径、对话内容或任何外部资源地址。

## 旧配置迁移

外观设置保存在 `t3code-enhance:appearance`。读取时会把缺少版本号的旧配置规范化为 `version: 1` 并写回；未知字段与不支持的版本回退到有效默认值。损坏的 JSON 不会被静默覆盖，损坏的本地主题库条目则只跳过该条目。存储被禁用或空间不足时，预览仍可在当前窗口生效，存储操作会给出提示。

## Studio 分享扩展

普通「导出 JSON」沿用外观字段。选择「分享主题和快捷卡片」时可附加 `appearance.workspace`。其版本为 1，使用已知模板标识及经过规范化的配色、布局、图层、动效、标题、副标题、占位文案和最多 6 张快捷卡片。卡片提示词上限为 2000 字符。导出省略个人照片、昵称、签名与保存副本。导入只预览，保存后生效。请勿把私人配置备份作为主题包分享。
