---
name: one-zhiwu-notes
description: 读写、检索与整理用户的「笔记本」(zhiwu-notes) 及「小本本」(AI 技术手册/小本本.md)，本地 Git 优先，操作前后与远端同步。
disable-model-invocation: true
---
# one-zhiwu-notes

通过本地 Git 仓库读写用户的「笔记本」（`zhiwu-notes`）和「小本本」（`AI 技术手册/小本本.md`），平时不主动加载，仅在用户要求查或记时按需使用，操作前后同步远端。

## 仓库路径

按顺序查找本地目录：
1. `${github_dir}/zhiwu-notes`（若已设置 `$github_dir`）
2. `~/onespace/github/zhiwu-notes`
3. `~/zhiwu-notes`（如 `/home/spark/zhiwu-notes`）

若本地尚无该目录，先克隆远端仓库（默认 `wupengbo125/zhiwu-notes`）到上述位置后再操作。

## 工作流

1. **操作前先拉取**：在仓库目录执行 `git pull --rebase`，确保基于云端最新内容操作。
2. **本地直接处理**：直接在本地检索（如 `rg`）、阅读、新建、编辑、移动或删除 `.md` 文件。
   - 常规笔记未指定目录时默认放入 `one/`，首行使用 `# 标题`。
   - 对话中学到的非公有经验、偏好或踩坑，按用户指令记入 `AI 技术手册/小本本.md`，格式为 `- [热度:1 | YYYY-MM] ...`。
3. **热度计数与清理权**：查到并实际用到小本本某条内容时，将该条 `热度 + 1` 并更新月份，随手提交推送。AI 绝不擅自删除小本本中的旧条目，删留完全由用户决定。
4. **操作完必须推送**：有改动时立即 `git add -A && git commit -m "<简明说明>"`，然后单独执行 `git push`，不在本地留未提交改动。

## 注意事项

- 若 `git pull --rebase` 出现冲突，先读取双方内容合并后再提交推送，不要 `git push --force`。
- 禁止在笔记、commit 信息或输出中泄露 `GITHUB_TOKEN`。
