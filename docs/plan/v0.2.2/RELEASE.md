# v0.2.2 · 发布备忘

**仅供用户发布时参考。当前未更改包版本。**

发布前核对 [package.json](../../../package.json)、[更新日志](../../../CHANGELOG.md)、[验收记录](ACCEPTANCE.md) 和 [发布工作流](../../../.github/workflows/publish.yml)。当前工作流在推送包含 package.json 变更的 main 分支时触发 npm 发布。推送前确认版本号和暂存内容。

以下命令在项目根目录分步执行。仅在确认发布 0.2.2 时使用。每步成功后再继续。

```powershell
git status --short --branch
npm pkg get version
git diff --cached --stat
```

确认当前分支是 main，包版本为 0.2.2，且本期发布文件已按需暂存后执行。

```powershell
git commit -m "chore: release v0.2.2"
git push origin main
gh run list --workflow=publish.yml --limit 3
npm view t3code-zh-cn@0.2.2 version
```

确认工作流成功、npm 已有目标版本，且 HEAD 仍为发布提交后再打标签。

```powershell
git tag -a v0.2.2 -m "Release v0.2.2"
git push origin v0.2.2
gh release create v0.2.2 --verify-tag --title "v0.2.2" --generate-notes
```

已有同名标签时先核对指向，避免覆盖。归档后在[规划导航](../README.md)切换下一版本。
