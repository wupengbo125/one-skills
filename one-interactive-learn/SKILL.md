---
name: one-interactive-learn
description: 生成分章递进的交互式 HTML 课程（课程首页 + 全部章节 + 进度与通关测验）。用于系统学习一门知识、理解抽象概念（数学、机器学习、量化、算法、语言等），或要求用动画、拖拽、可视化讲解时触发。
---

# 互动课程

课程为一个**终点能力**服务：学完后学习者能做成一件具体的事。章节是通往它的最短路径，交互是让每一步都被亲手验证过。

本技能目录记为 `$SKILL`（本文件所在目录）。

## 流程

### 1. 定终点、画概念图、定章数
- 写一句终点能力：「学完能 ___」。用户只给主题时，按语境推断（「LightGBM 在股票上怎么跑」→ 能用时间切分训练模型并读懂样本外回测）。
- 列出从学习者现有水平走到终点必须掌握的核心概念，按依赖排序。一个核心概念 = 一章；一句话就能讲透的并入相邻章；需要两种不同直觉的拆成两章。
- 章数由概念图决定，与用户报的数字、主题名听起来多大无关。范围不对就纠正：只有 1–2 个核心概念 → 做 1–3 章小课；太宽 → 拆成几门课，先做第一门；缺前置 → 补前置章。纠正理由一句话告诉用户。

完成标准：每章都写得出「核心概念 + 一个具体悬念问题 + 本章主交互」，相邻两章之间没有跳步。

### 2. 搭骨架
- **选对落盘目录**（禁止把无关学科塞进业务代码库）：
  - 主题与当前项目强相关（如在量化项目里学 LightGBM 跑股票）→ `<项目>/learn/<slug>-course/`；
  - 主题与当前工作区无关（如在股票仓库里学微积分、英语）→ `~/onespace/learn/<slug>-course/`（或用户指定位置）；
  - 技能自身示范案例：[examples/binary-function-course/index.html](examples/binary-function-course/index.html)。
- 建 `<slug>-course/`，把 `$SKILL/assets/` 下的 `kit.css`、`kit.js`、`index.html` 复制进去。
- 写 `course.js`，它是章节表的唯一来源，首页、顶栏进度、上一章/下一章都读它：
  ```js
  window.COURSE = { slug, title, goal, chapters: [{ id: 'ch01', file: 'ch01-xxx.html', title, idea, day: 1 }] };
  ```

### 3. 生成全部章节
- 一次交付整门课。每章从 `$SKILL/assets/chapter.html` 起步，结构与规则见 [references/pedagogy-rules.md](references/pedagogy-rules.md)，组件见 [references/kit-api.md](references/kit-api.md)。
- 领域交互模式：数学/几何 → [references/math-viz.md](references/math-viz.md)；机器学习/量化 → [references/ml-quant.md](references/ml-quant.md)；其它领域按 pedagogy-rules 自行设计。
- 4 章及以上且能派子代理时，按章并行。每个子代理拿到：`course.js` 全文、本章与前后章的概念和悬念、`$SKILL` 路径，并被要求先读 pedagogy-rules 与 kit-api。

完成标准：`course.js` 里每个 `file` 都已写完，没有占位。

### 4. 验收
- 跑 `node $SKILL/scripts/check.cjs <slug>-course`，修到通过。
- 有浏览器工具时打开 `index.html` 和至少两章，走完 stepper 与测验，确认控制台零报错、画面随操作变化。
- 逐章对照 pedagogy-rules 每一条。

### 5. 交付
给出 `index.html` 链接、章数及定这个章数的一句理由。

## 续写与修改
加章、改章、调顺序：先改 `course.js`，再写或改对应章节文件，最后重跑验收。
