# v0.2.3 · 发布准备清单

> 用户明确授权自动检查与官方资源副本通过后先发布 GitHub v0.2.3，并允许现有流程发布 npm。实机交互尚未逐项验收。

## 发布前检查

- [x] 按[兼容矩阵](../../compatibility.md)完成官方原生中文版副本测试，记录构建与还原摘要。确认 npm 包名和仓库归属、新包更新源与旧包迁移说明。

- [ ] A–H 八个阶段全部完成，`PROGRESS.md` 为 100%。
- [x] `npm run check` 与 `npm test` 全部通过。
- [x] `npm run pack:check` 确认打包产物已移除 `data/` 下冗余词典与 `tools/build-dict.mjs`，包体积符合预期。
- [ ] [ACCEPTANCE.md](ACCEPTANCE.md) 中核心场景 AC-01 至 AC-14 已由用户实机验收通过。
- [x] [CHANGELOG.md](../../../CHANGELOG.md)、[README.md](../../../README.md) 与 [compatibility.md](../../compatibility.md) 已同步更新，并注明旧版（≤0.1.16）汉化请固定安装 `0.2.2`。

## 发布步骤

1. 在 GitHub 仓库 `Settings → General → Repository name` 将仓库重命名为 `t3code-studio`（GitHub 会自动保留旧链接重定向）。
2. 确认 `package.json` 的 `name` 为 `t3code-studio`、版本号更新为 `0.2.3`，并按需重命名本地目录。
3. 推送含 `package.json` 变更的 `main` 会触发 npm 发布工作流。推送 `v0.2.3` 标签并创建 GitHub Release。
4. 旧包弃用需要单独确认。如后续决定弃用，为旧包添加迁移提示：
   ```sh
   npm deprecate t3code-zh-cn "已更名为 t3code-studio（T3 Code 增强套件），请改用 npx t3code-studio@latest；旧版（<=0.1.16）如需汉化请安装 t3code-zh-cn@0.2.2"
   ```
