---
name: one-interactive-learn
description: 生成分章递进、带互动与动画的 HTML 学习课程。用于系统学习某门知识、理解抽象概念，或要求用互动网页与可视化讲解时触发。
---

# 互动学习课程生成器

将知识组织为**从入门到进阶、按章推进的交互式 HTML 课程**，先建大纲定进度，再逐章交付可动手操作的学习页面。

## 流程

1. **判断进度**：
   - 新开课程：在当前目录创建 `<topic>-course/syllabus.md`，按难度递进拆分章节与每日里程碑（`- [ ] Day N · ChXX: 标题 — 目标`）。
   - 继续学习：读取已有 `syllabus.md`，定位下一个未完成章节。
   - 单点速通：仅针对单个独立概念时，跳过建课直接生成 `<topic>-interactive.html`。

2. **生成当前章 HTML**：
   - 输出 `<topic>-course/chXX-<slug>.html`，零构建单文件离线可开，优先原生 Canvas 2D / SVG。
   - 交互由真实 JS 计算驱动（拖拽、滑块、逐步动画），每章含 3–4 个递进关卡（直觉入口 → 机制动画 → 参数实验台 → 小结与下一章链接）。
   - 规范与模式按需读取：
     - 教学规则（必读）：[references/pedagogy-rules.md](references/pedagogy-rules.md)
     - 布局、视觉、DPR 与事件自检（必读）：[references/html-architecture.md](references/html-architecture.md)
     - 数学与几何类：[references/math-viz.md](references/math-viz.md)
     - 机器学习与数据类：[references/ml-quant.md](references/ml-quant.md)

3. **更新进度并交付**：
   - 按 `html-architecture.md` 完成自检，确保无占位代码。
   - 更新 `syllabus.md` 状态，回复给出大纲路径、本章文件链接与下一章预告。
