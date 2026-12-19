---
name: one-interactive-learn
description: 生成分章递进的交互式 HTML 课程（课程首页 + 全部章节 + 进度与通关测验）或轻量单文件交互教程，并按热度迭代沉淀教学规矩与反例。用于系统学习一门知识、理解抽象概念（数学、机器学习、量化、算法、语言等）、要求用动画/拖拽/可视化讲解，或在打磨教程时沉淀吐槽、反例与好样板时触发。
disable-model-invocation: true
---

# one-interactive-learn

课程为一个**终点能力**服务：学完后学习者能做成一件具体的事。章节是通往它的最短路径，交互是让每一步都被亲手验证过；每次打磨中指出的槽点按热度沉淀为可复用的教学规矩。

本技能目录记为 `$SKILL`（本文件所在目录）。

## 交付模式

- **默认模式（分章交互课程）**：系统学一门知识时，直接输出完整的多章节课程目录（`index.html` + `course.js` + 全部章节 + `kit.css` / `kit.js`）。
- **单文件模式（escape hatch）**：仅当用户明确要求单文件 HTML 教程或轻量单主题速览时，直接输出单个独立可运行的 `.html` 文件（内置章节导航），同样严格遵守 [references/pedagogy-rules.md](references/pedagogy-rules.md)。

## 流程

### 1. 定终点、画概念图、定章数

- 写一句终点能力：「学完能 ___」。用户只给主题时，按语境推断（「LightGBM 在股票上怎么跑」-> 能用时间切分训练模型并读懂样本外回测）。
- 列出从学习者现有水平走到终点必须掌握的核心概念，按依赖排序。一个核心概念 = 一章；一句话就能讲透的并入相邻章；需要两种不同直觉的拆成两章。
- 章数由概念图决定，与用户报的数字、主题名听起来多大无关。范围不对就纠正：只有 1-2 个核心概念 -> 做 1-3 章小课；太宽 -> 拆成几门课，先做第一门；缺前置 -> 补前置章。纠正理由一句话告诉用户。
- **直接出成品，不中途审大纲**：把学习路线图直接做进课程首页/页面导航，不先发文字目录停下来让新手审。

完成标准：每章都写得出「核心概念 + 一个具体悬念问题 + 本章主交互」，相邻两章之间没有跳步。

### 2. 搭骨架

- **选对落盘目录**（禁止把无关学科塞进业务代码库）：
  - 主题与当前项目强相关（如在量化项目里学 LightGBM 跑股票）-> `<项目>/learn/<slug>-course/`；
  - 主题与当前工作区无关（如在股票仓库里学微积分、英语）-> `~/onespace/learn/<slug>-course/`（或用户指定位置）；
  - 技能自身示范案例：[examples/binary-function-course/index.html](examples/binary-function-course/index.html)。
- 建 `<slug>-course/`，把 `$SKILL/assets/` 下的 `kit.css`、`kit.js`、`index.html` 复制进去。
- 写 `course.js`，它是章节表的唯一来源，首页、顶栏进度、上一章/下一章都读它：

```js
window.COURSE = { slug, title, goal, chapters: [{ id: 'ch01', file: 'ch01-xxx.html', title, idea, day: 1 }] };
```

### 3. 生成全部章节

- 一次交付整门课。每章从 `$SKILL/assets/chapter.html` 起步，结构与规则见 [references/pedagogy-rules.md](references/pedagogy-rules.md)，组件见 [references/kit-api.md](references/kit-api.md)。
- 领域交互模式：数学/几何 -> [references/math-viz.md](references/math-viz.md)；机器学习/量化 -> [references/ml-quant.md](references/ml-quant.md)；其它领域按 pedagogy-rules 自行设计。
- 4 章及以上且能派子代理时，按章并行。每个子代理拿到：`course.js` 全文、本章与前后章的概念和悬念、`$SKILL` 路径，并被要求先读 pedagogy-rules 与 kit-api。

完成标准：`course.js` 里每个 `file` 都已写完，没有占位。

### 4. 验收

- 跑 `node $SKILL/scripts/check.cjs <slug>-course`，修到通过。
- 有浏览器工具时打开 `index.html` 和至少两章，走完 stepper 与测验，确认控制台零报错、画面随操作变化。
- 逐章对照 [references/pedagogy-rules.md](references/pedagogy-rules.md) 每一条。

### 5. 交付

给出 `index.html` 链接、章数及定这个章数的一句理由。

## 续写与修改

加章、改章、调顺序：先改 `course.js`，再写或改对应章节文件，最后重跑验收。

## 迭代与记坑机制

每次用户在教程里指出槽点、噪点，或认可某个好样板时：

1. **提炼成通用规矩**：把本次具体毛病抽成换个主题也能复用的规矩，正向表述，单句不超过 50 字，附一组简短的「错 / 对」对照，写入 [references/pedagogy-rules.md](references/pedagogy-rules.md)。
2. **热度标记**：新条目标记 `- [热度:1 | YYYY-MM] ...`；后续再次命中或显式复用时，`热度 + 1` 并更新月份。
3. **先确认再写入**：按编号列出拟新增、修改或升温的条目，等用户拍板后再更新规则文件。AI 只增改不擅自删旧条，淘汰权归用户。
4. **定期瘦身提醒**：规矩超过 15 条时，主动提示可合并的重复项与长期停在 `热度:1` 的旧项，由用户拍板删留。
5. **沉淀好样板**：用户认可某个课程或页面为好样板时，提炼其结构、交互节奏与排版亮点，记入 [references/pedagogy-rules.md](references/pedagogy-rules.md) 的「好样板参考」。
