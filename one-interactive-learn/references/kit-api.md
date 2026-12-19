# Kit API

章节页引入顺序：`kit.css` → `course.js` → `kit.js` → 本章脚本。全局对象 `Kit`。所有控件只改本章 `state`，再调画布的 `request()` 重绘。

## 外壳与进度
| 调用 | 作用 |
|---|---|
| `Kit.chapter('ch01')` | 脚本第一行。插入顶栏（课程名、各章进度点、第 i/N 章），在 `#kit-foot` 生成上一章/下一章，记「学习中」 |
| `Kit.quiz(parent, { questions: [{ q, options, answer, explain, hint }] })` | 章末测验，全部答对记「已通关」并给出下一章链接 |
| `Kit.index('#app')` | 首页渲染（模板已写好，无需改） |

## 画布
```js
const view = Kit.canvas('#c1', (ctx, w, h, api) => { /* 每次重绘 */ });
view.request();   // 合并到下一帧重绘；DPR 与尺寸自适应已处理
```
canvas 加 class：默认高 420px；`tall` 500 / `short` 300 / `square` 正方形。

**2D 平面** `const P = Kit.plane(w, h, { x: [a, b], y: [c, d], pad: 28, equal: false })`
- 坐标：`P.X(x)`、`P.Y(y)` 数学→像素；`P.ix(px)`、`P.iy(py)` 像素→数学
- 绘制（可链式）：`grid(ctx, step)`、`axes(ctx, { step, xLabel, yLabel, fx, fy, ticks })`、`curve(ctx, f, { color, width, dash, from, to })`、`line(ctx, x1, y1, x2, y2, s)`、`arrow(...)`、`dot(ctx, x, y, { r, color, label, ring })`、`fill(ctx, [[x, y], ...], color)`、`text(ctx, s, x, y, { color, align, dx, dy })`

**3D** `const V = Kit.view3d(w, h, { az, el, scale, cy })`
- `V.P(x, y, z)` → `{ x, y, d }`（d 越大越近）；`V.floor(ctx, z0, r, step)`、`V.axes(ctx, z0)`
- `V.surface(f, { r, n, zmap, color: (z, a) => css, alpha })` 返回面片 items；自建物体写成 `{ d, draw: ctx => {} }` 与面片一起 `V.paint(ctx, items)` 深度排序
- `Kit.orbit('#c1', state, () => view.request())`：拖动旋转，改 `state.az / state.el`

## 交互
- `Kit.drag('#c1', { handles: () => [{ id, x, y, r }], onMove(id, px, py), onDown, onUp, onEmpty(px, py) })`：像素坐标手柄，命中半径自动放大、悬停变手型；配 `P.ix/iy` 换回数学坐标
- `Kit.loop((dt, t) => { ...; return false 停止 })` → `{ start, stop, reset, running }`
- `Kit.tween(ms, (e, t) => {}, onDone)`：0→1 缓动，自动结束

## 控件（parent 可传选择器或元素）
- `Kit.slider(parent, { label, min, max, step, value, fmt, onInput })` → `{ value, set(v, fire) }`
- `Kit.buttons(parent, [{ label, onClick }], { toggle: true, active: 0, onChange })` → `{ setActive(i), active }`
- `Kit.readout(parent, [{ id, label, color }])` → `{ set(id, v) }`；color 取 blue/amber/green/rose/violet
- `Kit.stepper(parent, { intro, steps: [{ label, run(i) => 解说HTML }], onReset })` → `{ go(i), next(), step, say(html) }`；按钮按顺序解锁
- `Kit.predict(parent, { q, options, answer, explain, onReveal(i, right) })`

## 工具
`Kit.fmt(v, d)`、`clamp`、`lerp`、`ease`、`rng(seed)`、`heat(t, alpha)` 冷→暖色、`C` 调色板、`el(tag, attrs, ...kids)`、
`Kit.math.d(f, x)`、`dx(f, x, y)`、`dy(f, x, y)`、`integral(f, a, b)`、`range(a, b, n)`

## 样式类
`section.card > h2 + p.lead`、`.lab`（左画布右面板，`.even` 对半）、`.side`、`.say`、`.formula`、`details.why`、`table.kt`、`ul.take`、`.num`、`.mute`、`.hl-blue/amber/green/rose/violet`
