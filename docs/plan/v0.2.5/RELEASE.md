# v0.2.5 · 发布准备

用户已授权发布 GitHub 和 npm，桌面交互待单独验收。以下为发布前后的核对事项。

- [x] 汇总 A–D 的[进度](PROGRESS.md)、[验收记录](ACCEPTANCE.md)、宿主构建和未覆盖场景。
- [x] 确认 CLI 新旧用法、升级与回滚、隐私说明、兼容矩阵和更新记录一致。README 保留原图与安装方式顺序。
- [x] 在隔离环境记录检查、打包、安装、升级和还原结果。
- [ ] 用户授权发布后统一处理版本号、提交、标签和 GitHub Release。main 的 package.json 变化会触发 npm 发布流程。
- [ ] 分别核对 GitHub 标签、工作流、npm 公开版本、latest 与 CLI 入口。
