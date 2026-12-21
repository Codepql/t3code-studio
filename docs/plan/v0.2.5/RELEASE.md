# v0.2.5 · 发布记录

用户已授权发布 GitHub 和 npm，桌面交互待单独验收。以下为发布前后的核对事项。

- [x] 汇总 A–D 的[进度](PROGRESS.md)、[验收记录](ACCEPTANCE.md)、宿主构建和未覆盖场景。
- [x] 确认 CLI 新旧用法、升级与回滚、隐私说明、兼容矩阵和更新记录一致。README 保留原图与安装方式顺序。
- [x] 在隔离环境记录检查、打包、安装、升级和还原结果。
- [x] 用户授权发布后统一处理版本号、提交、标签和 GitHub Release。main 的 package.json 变化会触发 npm 发布流程。
- [x] 分别核对 GitHub 标签、工作流、npm 公开版本、latest 与 CLI 入口。

## 核对结果

- [GitHub Release v0.2.5](https://github.com/Codepql/t3code-studio/releases/tag/v0.2.5) 为正式版，附注标签指向 [0efc40e](https://github.com/Codepql/t3code-studio/commit/0efc40e888ec6f820c66f5a40baef184cb5af996)。
- [Windows 兼容性检查](https://github.com/Codepql/t3code-studio/actions/runs/50736814584)和 [npm 发布工作流](https://github.com/Codepql/t3code-studio/actions/runs/50736814587)均成功。工作流结束时注册表仍显示旧版，随后单独复查已确认公开。
- npm 官方注册表的 [latest](https://registry.npmjs.org/t3code-studio/latest) 在发布后复查时指向 [0.2.5](https://www.npmjs.com/package/t3code-studio/v/0.2.5)。实际下载包共 84 个文件，SHA512 校验通过，来源提交与标签一致，入口为 `bin/t3code-studio.mjs`。
- 49 项自动化测试通过。Windows 0.1.16 隔离资源副本的检查、安装、升级和还原结果见[兼容矩阵](../../compatibility.md)。[桌面场景](ACCEPTANCE.md)尚未逐项验收。
