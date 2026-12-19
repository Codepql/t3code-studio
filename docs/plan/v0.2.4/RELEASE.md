# v0.2.4 · 发布记录

用户授权发布 GitHub v0.2.4，并允许 main 的现有工作流提交 npm。GitHub 发布与 npm 公开可安装状态分别核对。

| 发布前检查 | 结果 |
| --- | --- |
| 代码及测试 | npm run check 通过，Node 测试 47 项通过，0 失败 |
| 打包预检 | npm pack --dry-run 包含 76 个文件，含 CLI、Windows 脚本及新模块 |
| 资源副本 | Windows 官方 0.1.16，构建 64fe9a63cd58，check、apply、upgrade、restore 通过。见[兼容矩阵](../../compatibility.md) |
| 文档 | 变更记录、隐私说明与 README 功能说明已更新，图片及两种安装方式顺序保持不变 |
| 人工验收 | [17 个场景](ACCEPTANCE.md)尚未逐项验收，包括桌面交互与真实发布场景 |

## 发布结果查询

- [GitHub 标签与 Release](https://github.com/Codepql/t3code-studio/releases/tag/v0.2.4)
- [npm 发布流程及公开状态摘要](https://github.com/Codepql/t3code-studio/actions/workflows/publish.yml)
- [npm 目标版本](https://www.npmjs.com/package/t3code-studio/v/0.2.4)

只有公开的 latest、版本号、包名与 CLI 入口一致时，才将本版本视为可通过 npx 最新版安装。若仍需维护者确认，避免重复提交。
