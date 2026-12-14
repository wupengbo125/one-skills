---
name: one-zhiwu-notes
description: 读写、检索与整理「纸坞」(Zhiwu) Markdown 笔记与 AI 记忆仓库（本地 Git 优先，操作前后与远端同步）。
---
# one-zhiwu-notes

通过本地 Git 仓库读写用户的「纸坞」(Zhiwu) Markdown 笔记与按需记忆文档，前后同步远端以保证多端一致。

## 仓库路径

按顺序查找本地目录：
1. `${github_dir}/zhiwu-notes`（若已设置 `$github_dir`）
2. `~/onespace/github/zhiwu-notes`
3. `~/zhiwu-notes`（如 `/home/spark/zhiwu-notes`）

若本地尚无该目录，先克隆远端仓库（默认 `wupengbo125/zhiwu-notes`）到上述位置后再操作。

## 工作流

1. **操作前先拉取**：在仓库目录执行 `git pull --rebase`，确保基于云端最新内容操作。
2. **本地直接处理**：直接在本地检索（如 `rg`）、阅读、新建、编辑、移动或删除 `.md` 文件。
   - 未指定目录时默认放入 `one/`；AI 常用记忆在 `memory/`，技术手册在 `AI 技术手册/`（均按需查阅，不预加载）。
   - 笔记首行使用 `# 标题`，与纸坞标题解析一致。
3. **记忆赋能计数**：若查阅含 `[hits:N]` 标记的记忆文档且实际用到了某条知识，用完把对应条目的 `[hits:N]` 加 1，随手提交推送。
4. **操作完必须推送**：有改动时立即 `git add -A && git commit -m "<简明说明>"`，然后单独执行 `git push`，不在本地留未提交改动。

## 注意事项

- 若 `git pull --rebase` 出现冲突，先读取双方内容合并后再提交推送，不要 `git push --force`。
- 禁止在笔记、commit 信息或输出中泄露 `GITHUB_TOKEN`。
