---
name: one-dafacai
description: 大发财系统的 AI 入口。读宿主状态与任务池、决定今天派哪件、记账。用户说“系统派活”“今天做什么”“看看我状态”“加一条任务”时使用。
disable-model-invocation: true
---

# 大发财系统

线上 https://dafacai.wupengbo.pages.dev 。脚本同目录 `dafacai.cjs`。

## 凭证

- token：`~/.config/dafacai/token`，48 位 hex
- 接口地址：`~/.config/dafacai/base_url`
- 本机缺任一个文件，直接问宿主补，不要自己编，也不要写进技能或笔记

## 命令

```bash
node dafacai.cjs state                 # 全量：等级/功时/四属性/连击/宝箱/今日流水/当前激活任务
node dafacai.cjs tasks                 # 任务池 + 今天是否已做
node dafacai.cjs active <task_id>      # 把某条设为“正在做的那一件”（界面立刻跟着变）
node dafacai.cjs log <task_id> --secs 900   # 记一次完成；计时任务必须跑满分钟
node dafacai.cjs add --title "出门逛一逛" --cat 心性 --points 25 --minutes 30
```

## 派活规则（AI 自己判断，别死抄示例）

- 看 `state`：四属性里哪项最低、最近七天哪类做得少，就往那边补
- 只激活一条，不要一次列一堆给用户
- 任务要具体、可当场做、有明确结束点；倒垃圾这类谁都能想到的活，少派
- 用户说过烦的事（重复、无意义、纯耗时间）不要再派

## 边界

- 只能读状态、派活、记账、新增任务；不改用户历史记录
- 口令登录是给宿主用的，AI 走 Bearer Token，不碰口令
