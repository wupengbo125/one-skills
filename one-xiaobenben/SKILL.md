---
name: one-xiaobenben
description: 提炼当前会话的非公有经验并记入小本本（zhiwu-notes/AI 技术手册/小本本.md）。
disable-model-invocation: true
---
# one-xiaobenben

从当前会话提炼**下一位老师傅开新会话猜不到、且会反复复用**的非公有经验（私有结构、协作规矩、暗坑、关键取舍），正向表述，**每条 ≤ 50 字（单句）**，凭证只记环境变量名。

1. 定位 `zhiwu-notes`（按 `${github_dir}/zhiwu-notes`、`~/onespace/github/zhiwu-notes`、`~/zhiwu-notes` 顺序），`git pull --rebase` 后通读 `AI 技术手册/小本本.md`。
2. 对照现本按编号列出候选（新条目 `- [热度:1 | YYYY-MM] ...`、修正旧条保留热度、命中旧条 `热度 + 1` 并更新月份；只增改，淘汰权归用户），**先给用户确认，不写文件**；无可记则直说。
3. 用户拍板后写入并提交推送（commit 与 `git push` 分开执行）。
