## Context

当前仓库保留了上游 2848 条提交，`.git` 约 476MB；同时混入了约 252MB 的上游 Mintlify 文档站（`documentation/`，581 个文件）及若干无引用的工具/运营残留文件。本 fork 实际使用 `offline/` 下的 embedded 构建流程，目标是：

1. 将 git 历史截断为最近两天（2026-12-14 与 2026-12-15）的提交，并彻底清理旧对象。
2. 清理无用文档，并把现有文档调整为符合本 fork 的离线构建流程。

## 1. 重写 Git 历史（仅保留最近两天 + 一次文档清理提交）

仓库当前只有 `master` 分支、无标签，工作区干净。

- 重写前在 `/tmp` 创建临时 `git bundle` 备份，验证成功后再删除。
- 基于 `2815722e` 和 `ce8e5c65` 的树与提交元数据（作者、作者时间、提交信息）用 `git commit-tree` 重建无父提交的起点和第二个提交，不引入旧历史父链：
  1. `chore(ci): pause fork-irrelevant workflows`（2026-12-14）
  2. `feat: add embedded mode for browser extension with local configuration`（2026-12-15）
- 两个重建提交的树都先剔除本次删除的文档路径，避免 252MB 的旧文档 blob 继续留在新历史里（否则 `.git` 无法缩小）。
- 在其上新增第三个文档清理提交（日期为今天，仍属于最近两天）：`docs: trim fork-irrelevant docs and document offline build`。
- 更新 `master` 指向新历史，随后执行 `git reflog expire --expire=now --all`、`git gc --prune=now --aggressive` 清理旧对象，确认 `.git` 明显缩小。
- 执行 `git push --force-with-lease origin master` 同步远端，并用 `git ls-remote` 校验远端 `master` 指向新 HEAD。

> ⚠️ 此为破坏性历史改写：旧提交会从本地和远端分支中移除。临时备份仅用于失败回滚，成功后会删除。

## 2. 删除无用文件

```text
documentation/                 上游 Mintlify 文档站（581 文件，约 252MB，无本地引用）
docs/                          仅含一份上游 RQ-1806 设计稿，无本地引用
.hive/                         上游工具任务记录 issues.jsonl，无引用
community-guidelines.md        未被引用的上游社区规则（含占位符）
eligible-student-domains.md    未被引用的学生计划域名列表
.all-contributorsrc            对应贡献者区块已不存在
.cursorrules                   已过时（引用不存在的 public/，未覆盖 offline 流程）
```

保留：`.github/`、`CONTRIBUTING.md`、`CODE_OF_CONDUCT.md`、`LICENSE` 以及各子项目 README。

## 3. 文档调整

- **`README.md`**：精简为 fork 版入口文档：项目简介与上游归属说明、环境要求、embedded 离线构建/加载步骤，并链接 `offline/README.md`；保留开发、项目结构、贡献与许可入口；移除大段营销内容和失效配置描述。
- **`getting-started.md`**：把 `bash offline/build-embedded.sh` + 加载 `browser-extension/mv3/dist` 设为推荐流程，链接 `./offline/README.md`；原有本地服务开发与模块 README 链接作为可选开发方式保留。
- **`app/README.md`**：补充 `build:embedded` 构建方式及指向 `../offline/README.md` 的说明，保留现有 `npm run start` 本地开发说明。
- **`claude.md`**：补充 `offline/`、embedded 模式、本地配置说明；标明 `../requestly-desktop-app/` 与 `../requestly-cloud/` 是上游关联仓库，本 fork 中不存在。
- **`app/claude.md`**：补充 embedded 运行模式，修正对不存在的同级仓库的表述。
- **`offline/README.md`**：内容已与脚本一致，保持为 embedded 流程的唯一详细说明，仅按需校正链接。

本次只改文档/元数据文件，不改动 `app/`、`browser-extension/`、`common/` 等源码逻辑。

## 4. 验证

- `git log --oneline --all --decorate` 仅显示重建后的 3 条提交，时间均在 2026-12-14/15。
- `git rev-list --count HEAD` 为 3，且 `git fsck --full` 通过。
- `git rev-list --objects --all` 与 `git cat-file -e 558391df` 确认旧历史及删除文档对象已不可达/已清理。
- `du -sh .git` 与 `git count-objects -vH` 确认体积明显下降。
- `git grep` 检查仓库中不再引用已删除路径，README 中的相对链接对应文件均存在。
- 对比旧 tip 与新 HEAD：除删除的文档和编辑的 Markdown 文件外，源码树无变化。
- `git ls-remote origin refs/heads/master` 与本地 `HEAD` 一致，工作区干净。