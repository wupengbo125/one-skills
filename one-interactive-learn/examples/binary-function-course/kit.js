/* one-interactive-learn kit · 全课程共用的交互底座。API 见 references/kit-api.md */
(function () {
  'use strict';

  /* ---------- 小工具 ---------- */
  const resolve = t => (typeof t === 'string' ? document.querySelector(t) : t);
  const fmt = (v, d = 2) => { if (!isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : '—'; const m = 10 ** d, r = Math.round(v * m) / m; return (Object.is(r, -0) ? 0 : r).toString(); };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  function el(tag, attrs = {}, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach(c => c != null && e.append(c.nodeType ? c : document.createTextNode(c)));
    return e;
  }
  function rng(seed = 1) {
    return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const C = { panel: '#0b1222', grid: 'rgba(148,163,184,.14)', axis: '#94a3b8', text: '#e2e8f0', mute: '#94a3b8', blue: '#38bdf8', amber: '#f59e0b', green: '#10b981', rose: '#f43f5e', violet: '#a78bfa' };
  const heat = (t, a = 1) => { t = clamp(t, 0, 1); return `hsla(${215 - 185 * t},85%,${52 + 8 * t}%,${a})`; };
  const math = {
    d: (f, x, h = 1e-4) => (f(x + h) - f(x - h)) / (2 * h),
    dx: (f, x, y, h = 1e-4) => (f(x + h, y) - f(x - h, y)) / (2 * h),
    dy: (f, x, y, h = 1e-4) => (f(x, y + h) - f(x, y - h)) / (2 * h),
    integral: (f, a, b, n = 400) => { const h = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * h); return s * h; },
    range: (a, b, n) => (n <= 0 ? [a] : Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n))
  };

  /* ---------- 画布：DPR + 自适应 ---------- */
  function canvas(target, draw) {
    const cv = resolve(target), ctx = cv.getContext('2d');
    if (!cv.classList.contains('stage')) cv.classList.add('stage');
    const api = { cv, ctx, w: 0, h: 0, redraw };
    let queued = false;
    function redraw() {
      const dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect();
      api.w = r.width; api.h = r.height;
      const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, api.w, api.h);
      draw(ctx, api.w, api.h, api);
    }
    api.request = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; redraw(); }); };
    new ResizeObserver(() => api.request()).observe(cv);
    return api;
  }

  /* ---------- 2D 坐标平面 ---------- */
  function plane(w, h, o = {}) {
    const pad = o.pad ?? 28, xr = o.x || [-5, 5];
    let yr = o.y || [-3, 3];
    const iw = w - pad * 2, ih = h - pad * 2;
    if (o.equal) { const sx = iw / (xr[1] - xr[0]), cy = (yr[0] + yr[1]) / 2, half = ih / sx / 2; yr = [cy - half, cy + half]; }
    const X = x => pad + (x - xr[0]) / (xr[1] - xr[0]) * iw;
    const Y = y => pad + (yr[1] - y) / (yr[1] - yr[0]) * ih;
    const P = {
      xr, yr, X, Y, pad, w, h,
      ix: px => xr[0] + (px - pad) / iw * (xr[1] - xr[0]),
      iy: py => yr[1] - (py - pad) / ih * (yr[1] - yr[0]),
      grid(ctx, step = 1) {
        ctx.strokeStyle = C.grid; ctx.lineWidth = 1; ctx.beginPath();
        for (let x = Math.ceil(xr[0] / step) * step; x <= xr[1] + 1e-9; x += step) { ctx.moveTo(X(x), pad); ctx.lineTo(X(x), h - pad); }
        for (let y = Math.ceil(yr[0] / step) * step; y <= yr[1] + 1e-9; y += step) { ctx.moveTo(pad, Y(y)); ctx.lineTo(w - pad, Y(y)); }
        ctx.stroke(); return P;
      },
      axes(ctx, a = {}) {
        const step = a.step ?? 1, lx = a.xLabel ?? 'x', ly = a.yLabel ?? 'y';
        ctx.strokeStyle = C.axis; ctx.lineWidth = 1.2; ctx.beginPath();
        const y0 = clamp(Y(0), pad, h - pad), x0 = clamp(X(0), pad, w - pad);
        ctx.moveTo(pad, y0); ctx.lineTo(w - pad, y0); ctx.moveTo(x0, pad); ctx.lineTo(x0, h - pad); ctx.stroke();
        ctx.fillStyle = C.mute; ctx.font = '11px ui-monospace,monospace';
        if (a.ticks !== false) {
          ctx.textAlign = 'center';
          for (let x = Math.ceil(xr[0] / step) * step; x <= xr[1] + 1e-9; x += step) if (Math.abs(x) > 1e-9) ctx.fillText(a.fx ? a.fx(x) : fmt(x), X(x), y0 + 14);
          ctx.textAlign = 'right';
          for (let y = Math.ceil(yr[0] / step) * step; y <= yr[1] + 1e-9; y += step) if (Math.abs(y) > 1e-9) ctx.fillText(a.fy ? a.fy(y) : fmt(y), x0 - 5, Y(y) + 4);
        }
        ctx.font = '600 13px sans-serif';
        if (lx.length > 2) { ctx.textAlign = 'right'; ctx.fillText(lx, w - pad - 2, y0 - 8); }
        else { ctx.textAlign = 'left'; ctx.fillText(lx, w - pad + 4, y0 + 4); }
        ctx.textAlign = 'left'; ctx.fillText(ly, x0 + 6, pad - 8);
        return P;
      },
      curve(ctx, f, s = {}) {
        const a = s.from ?? xr[0], b = s.to ?? xr[1], n = s.n ?? Math.max(200, Math.round(iw));
        ctx.strokeStyle = s.color || C.blue; ctx.lineWidth = s.width || 2.2; ctx.setLineDash(s.dash || []);
        ctx.beginPath(); let pen = false;
        for (let i = 0; i <= n; i++) {
          const x = a + (b - a) * i / n, y = f(x);
          if (!isFinite(y) || y > yr[1] + (yr[1] - yr[0]) * 2 || y < yr[0] - (yr[1] - yr[0]) * 2) { pen = false; continue; }
          pen ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)); pen = true;
        }
        ctx.stroke(); ctx.setLineDash([]); return P;
      },
      line(ctx, x1, y1, x2, y2, s = {}) {
        ctx.strokeStyle = s.color || C.amber; ctx.lineWidth = s.width || 1.6; ctx.setLineDash(s.dash || []);
        ctx.beginPath(); ctx.moveTo(X(x1), Y(y1)); ctx.lineTo(X(x2), Y(y2)); ctx.stroke(); ctx.setLineDash([]); return P;
      },
      arrow(ctx, x1, y1, x2, y2, s = {}) {
        P.line(ctx, x1, y1, x2, y2, s);
        const ax = X(x2), ay = Y(y2), ang = Math.atan2(ay - Y(y1), ax - X(x1)), k = s.head || 9;
        ctx.fillStyle = s.color || C.amber; ctx.beginPath(); ctx.moveTo(ax, ay);
        ctx.lineTo(ax - k * Math.cos(ang - 0.4), ay - k * Math.sin(ang - 0.4)); ctx.lineTo(ax - k * Math.cos(ang + 0.4), ay - k * Math.sin(ang + 0.4)); ctx.fill(); return P;
      },
      dot(ctx, x, y, s = {}) {
        const r = s.r || 5; ctx.fillStyle = s.color || C.amber; ctx.beginPath(); ctx.arc(X(x), Y(y), r, 0, Math.PI * 2); ctx.fill();
        if (s.ring) { ctx.strokeStyle = s.color || C.amber; ctx.globalAlpha = .35; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(x), Y(y), r + 6, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
        if (s.label) { ctx.fillStyle = s.labelColor || C.text; ctx.font = '12px ui-monospace,monospace'; ctx.fillText(s.label, X(x) + r + 5, Y(y) - r - 3); }
        return P;
      },
      fill(ctx, pts, color) { ctx.fillStyle = color; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))); ctx.closePath(); ctx.fill(); return P; },
      text(ctx, s, x, y, st = {}) { ctx.fillStyle = st.color || C.text; ctx.font = st.font || '12px sans-serif'; ctx.textAlign = st.align || 'left'; ctx.fillText(s, X(x) + (st.dx || 0), Y(y) + (st.dy || 0)); ctx.textAlign = 'left'; return P; }
    };
    return P;
  }

  /* ---------- 3D 视图 ---------- */
  function view3d(w, h, o = {}) {
    const az = o.az ?? -0.75, el = o.el ?? 0.5, s = (o.scale ?? 1) * Math.min(w, h) / 6, cx = w / 2, cy = h * (o.cy ?? 0.58);
    const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
    const P = (x, y, z) => { const X = x * ca - y * sa, Y = x * sa + y * ca; return { x: cx + X * s, y: cy - (z * ce + Y * se) * s, d: -Y * ce + z * se }; };
    const V = {
      P,
      floor(ctx, z0 = 0, r = 2, step = 0.5) {
        ctx.strokeStyle = C.grid; ctx.lineWidth = 1; ctx.beginPath();
        for (let k = -r; k <= r + 1e-9; k += step) { let a = P(k, -r, z0), b = P(k, r, z0); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); a = P(-r, k, z0); b = P(r, k, z0); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
        ctx.stroke(); return V;
      },
      axes(ctx, z0 = 0, r = 2.3, top = 1.8) {
        const ax = (a, b, l, c) => { const A = P(...a), B = P(...b); ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); ctx.fillStyle = c; ctx.font = '600 13px sans-serif'; ctx.fillText(l, B.x + 4, B.y + 4); };
        ax([-r, 0, z0], [r + .1, 0, z0], 'x', C.axis); ax([0, -r, z0], [0, r + .1, z0], 'y', C.axis); ax([0, 0, z0], [0, 0, top], 'z', C.amber); return V;
      },
      /* 曲面片：返回可与其它物体一起深度排序的 items */
      surface(f, s = {}) {
        const r = s.r ?? 2, n = s.n ?? 28, d = 2 * r / n, zmap = s.zmap || (z => z), color = s.color || ((z) => heat(0.5)), alpha = s.alpha ?? 0.85, items = [];
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          const x = -r + i * d, y = -r + j * d;
          const q = [[x, y], [x + d, y], [x + d, y + d], [x, y + d]].map(([a, b]) => P(a, b, zmap(f(a, b))));
          const zc = f(x + d / 2, y + d / 2);
          items.push({ d: (q[0].d + q[1].d + q[2].d + q[3].d) / 4, draw: ctx => { ctx.beginPath(); ctx.moveTo(q[0].x, q[0].y); for (let k = 1; k < 4; k++) ctx.lineTo(q[k].x, q[k].y); ctx.closePath(); ctx.fillStyle = color(zc, alpha); ctx.fill(); ctx.strokeStyle = 'rgba(15,23,42,.35)'; ctx.lineWidth = 1; ctx.stroke(); } });
        }
        return items;
      },
      paint(ctx, items) { items.sort((a, b) => a.d - b.d).forEach(it => it.draw(ctx)); return V; }
    };
    return V;
  }
  function orbit(target, state, onChange) {
    const cv = resolve(target); cv.classList.add('grab'); let last = null;
    cv.addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); cv.classList.add('grabbing'); });
    cv.addEventListener('pointermove', e => {
      if (!last) return;
      state.az += (e.clientX - last[0]) * 0.01; state.el = clamp(state.el + (e.clientY - last[1]) * 0.01, 0.05, 1.5);
      last = [e.clientX, e.clientY]; onChange && onChange();
    });
    const end = () => { last = null; cv.classList.remove('grabbing'); };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  }

  /* ---------- 拖拽手柄（屏幕像素坐标） ---------- */
  function drag(target, o) {
    const cv = resolve(target); let active = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const hit = (x, y) => { const hs = o.handles(); let best = null, bd = Infinity; for (const hd of hs) { const d = Math.hypot(hd.x - x, hd.y - y), r = Math.max(18, (hd.r || 8) * 2); if (d < r && d < bd) { bd = d; best = hd; } } return best; };
    cv.addEventListener('pointerdown', e => { const [x, y] = pos(e), hd = hit(x, y); if (!hd) { o.onEmpty && o.onEmpty(x, y, e); return; } active = hd.id; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; o.onDown && o.onDown(active, x, y, e); });
    cv.addEventListener('pointermove', e => { const [x, y] = pos(e); if (active == null) { cv.style.cursor = hit(x, y) ? 'grab' : (o.cursor || 'default'); return; } o.onMove(active, x, y, e); });
    const end = e => { if (active == null) return; const id = active; active = null; cv.style.cursor = 'grab'; o.onUp && o.onUp(id, e); };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  }

  /* ---------- 动画循环 ---------- */
  function loop(fn) {
    let raf = 0, last = 0, t = 0;
    const api = {
      get running() { return !!raf; },
      start() { if (raf) return api; last = performance.now(); const step = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; if (fn(dt, t) === false) { raf = 0; return; } raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); return api; },
      stop() { cancelAnimationFrame(raf); raf = 0; return api; },
      reset() { api.stop(); t = 0; return api; }
    };
    return api;
  }
  /* 0→1 补间，结束自动停 */
  function tween(ms, onFrame, onDone) {
    const t0 = performance.now(); let raf = 0;
    const step = now => { const t = Math.min(1, (now - t0) / ms); onFrame(ease(t), t); if (t < 1) raf = requestAnimationFrame(step); else onDone && onDone(); };
    raf = requestAnimationFrame(step); return { cancel: () => cancelAnimationFrame(raf) };
  }

  /* ---------- 控件 ---------- */
  function slider(parent, o) {
    const id = 'ks' + Math.random().toString(36).slice(2, 8), show = o.fmt || (v => fmt(v));
    const input = el('input', { type: 'range', id, min: o.min, max: o.max, step: o.step ?? 0.01, value: o.value });
    const out = el('output', { class: 'num', for: id }, show(+o.value));
    const row = el('div', { class: 'kslider' }, el('label', { for: id, html: o.label }), input, out);
    resolve(parent).append(row);
    input.addEventListener('input', () => { out.textContent = show(+input.value); o.onInput && o.onInput(+input.value); });
    return { el: row, get value() { return +input.value; }, set(v, fire = true) { input.value = v; out.textContent = show(+input.value); fire && o.onInput && o.onInput(+input.value); } };
  }
  function buttons(parent, items, o = {}) {
    const box = el('div', { class: 'btns' }); resolve(parent).append(box); let cur = o.active ?? (o.toggle ? 0 : -1);
    const bs = items.map((it, i) => { const b = el('button', { class: 'kb', type: 'button', html: it.label }); b.onclick = () => { if (o.toggle) api.setActive(i); it.onClick && it.onClick(i); o.onChange && o.onChange(i); }; box.append(b); return b; });
    const api = { el: box, buttons: bs, setActive(i) { cur = i; bs.forEach((b, k) => b.classList.toggle('on', k === i)); }, get active() { return cur; } };
    if (o.toggle) api.setActive(cur);
    return api;
  }
  function readout(parent, items) {
    const box = el('div', { class: 'readout' }), map = {};
    items.forEach(it => { const b = el('b', { class: 'num' + (it.color ? ' hl-' + it.color : '') }, it.value ?? '—'); map[it.id] = b; box.append(el('div', {}, el('span', { html: it.label }), b)); });
    resolve(parent).append(box);
    return { el: box, set(id, v) { map[id].textContent = typeof v === 'number' ? fmt(v) : v; } };
  }

  /* 逐级推进：1 → 2 → 3 → 很多 → ∞。run(i) 返回解说 HTML */
  function stepper(parent, o) {
    const root = el('div'), bar = el('div', { class: 'btns' }), say = el('div', { class: 'say', html: o.intro || '' });
    root.append(bar, say); resolve(parent).append(root);
    let cur = -1;
    const bs = o.steps.map((s, i) => { const b = el('button', { class: 'kb', type: 'button', html: s.label }); b.onclick = () => go(i); bar.append(b); return b; });
    const reset = el('button', { class: 'kb ghost', type: 'button' }, '重来'); reset.onclick = () => { cur = -1; say.innerHTML = o.intro || ''; sync(); o.onReset && o.onReset(); }; bar.append(reset);
    function sync() { bs.forEach((b, k) => { b.disabled = k > cur + 1; b.classList.toggle('on', k === cur); }); }
    function go(i) { if (i > cur + 1) return; cur = i; const html = o.steps[i].run(i); if (html != null) say.innerHTML = html; sync(); o.onStep && o.onStep(i); }
    sync();
    return { el: root, go, get step() { return cur; }, say: html => (say.innerHTML = html), next: () => cur + 1 < bs.length && go(cur + 1) };
  }

  /* 先猜后看：学习者先押一个答案，再揭晓 */
  function predict(parent, o) {
    const box = el('div', { class: 'predict' }), fb = el('div', { class: 'fb' }), opts = el('div', { class: 'opts' });
    box.append(el('div', { class: 'q', html: o.q }), opts, fb); resolve(parent).append(box);
    let done = false;
    o.options.forEach((t, i) => {
      const b = el('button', { class: 'kb opt', type: 'button', html: t });
      b.onclick = () => {
        if (done) return; done = true;
        [...opts.children].forEach((x, k) => { if (k === o.answer) x.classList.add('right'); });
        if (i !== o.answer) b.classList.add('wrong');
        fb.innerHTML = (i === o.answer ? '<b class="hl-green">猜对了。</b> ' : '<b class="hl-rose">和直觉不一样。</b> ') + (o.explain || '');
        fb.classList.add('show'); o.onReveal && o.onReveal(i, i === o.answer);
      };
      opts.append(b);
    });
    return { el: box };
  }

  /* ---------- 课程进度 ---------- */
  const course = () => window.COURSE || { slug: 'course', title: '课程', chapters: [] };
  const store = {
    key: () => 'kit:' + course().slug,
    all() { try { return JSON.parse(localStorage.getItem(store.key())) || {}; } catch (e) { return {}; } },
    get(id) { return store.all()[id] || ''; },
    set(id, state) { const a = store.all(); if (a[id] === 'done' && state !== 'done') return; a[id] = state; try { localStorage.setItem(store.key(), JSON.stringify(a)); } catch (e) {} }
  };

  /* 章末测验：全部答对 → 本章通关 */
  function quiz(parent, o) {
    const root = el('div', { class: 'quiz' }), pass = el('div', { class: 'pass' }); resolve(parent).append(root);
    const ok = new Array(o.questions.length).fill(false);
    o.questions.forEach((q, qi) => {
      const box = el('div', { class: 'quiz-q' }), opts = el('div', { class: 'opts' }), fb = el('div', { class: 'fb' });
      box.append(el('div', { class: 'q', html: `${qi + 1}. ${q.q}` }), opts, fb);
      q.options.forEach((t, i) => {
        const b = el('button', { class: 'kb opt', type: 'button', html: t });
        b.onclick = () => {
          if (ok[qi]) return;
          [...opts.children].forEach(x => x.classList.remove('wrong'));
          if (i === q.answer) { b.classList.add('right'); ok[qi] = true; fb.innerHTML = '<b class="hl-green">对。</b> ' + (q.explain || ''); }
          else { b.classList.add('wrong'); fb.innerHTML = '<b class="hl-rose">再想想。</b> ' + (q.hint || ''); }
          fb.classList.add('show');
          if (ok.every(Boolean)) finish();
        };
        opts.append(b);
      });
      root.append(box);
    });
    root.append(pass);
    function finish() {
      const id = o.chapter || document.body.dataset.chapter; if (id) store.set(id, 'done');
      const cs = course().chapters, i = cs.findIndex(c => c.id === id), nx = cs[i + 1];
      pass.innerHTML = `<b class="hl-green">本章通关。</b> ${nx ? `下一章：<a href="${nx.file}">${nx.title}</a>` : `整门课程已完成，<a href="index.html">回到课程首页</a>`}`;
      pass.classList.add('show'); refreshNav();
    }
    if (store.get(o.chapter || document.body.dataset.chapter) === 'done') { pass.innerHTML = '<b class="hl-green">本章已通关。</b> 可以再做一遍巩固。'; pass.classList.add('show'); }
    return { el: root };
  }

  /* 章节外壳：顶栏进度 + 底部上一章/下一章 */
  let navRoot = null;
  function refreshNav() {
    if (!navRoot) return;
    const cs = course().chapters, id = document.body.dataset.chapter, all = store.all();
    navRoot.querySelector('.kit-dots').innerHTML = cs.map(c => `<a href="${c.file}" title="${c.title}" class="${all[c.id] || ''} ${c.id === id ? 'cur' : ''}"></a>`).join('');
  }
  function chapter(id) {
    document.body.dataset.chapter = id;
    const cs = course().chapters, i = cs.findIndex(c => c.id === id), me = cs[i] || {};
    store.set(id, 'visited');
    navRoot = el('nav', { class: 'kit-nav' }, el('div', { class: 'in' },
      el('a', { class: 'home', href: 'index.html' }, course().title),
      el('div', { class: 'kit-dots' }),
      el('span', { class: 'pos' }, i >= 0 ? `第 ${i + 1} / ${cs.length} 章` : '')));
    document.body.prepend(navRoot); refreshNav();
    const foot = document.getElementById('kit-foot');
    if (foot) {
      foot.className = 'kit-foot';
      const pv = cs[i - 1], nx = cs[i + 1];
      foot.append(pv ? el('a', { href: pv.file, html: `<span>← 上一章</span>${pv.title}` }) : el('a', { href: 'index.html', html: '<span>← 返回</span>课程首页' }));
      foot.append(nx ? el('a', { class: 'next', href: nx.file, html: `<span>下一章 →</span>${nx.title}` }) : el('a', { class: 'next', href: 'index.html', html: '<span>完成 →</span>课程首页' }));
    }
    if (!document.title && me.title) document.title = me.title;
    return me;
  }

  /* 课程首页 */
  function index(target) {
    const root = resolve(target), c = course(), all = store.all();
    const done = c.chapters.filter(x => all[x.id] === 'done').length;
    const next = c.chapters.find(x => all[x.id] !== 'done') || c.chapters[0];
    const label = { '': '未开始', visited: '学习中', done: '已通关' };
    root.innerHTML = '';
    root.append(
      el('div', { class: 'hero' }, el('div', { class: 'tag' }, '互动课程'), el('h1', {}, c.title), el('p', { html: c.goal || '' })),
      el('div', { class: 'bar' }, el('i', { style: `width:${c.chapters.length ? done / c.chapters.length * 100 : 0}%` })),
      el('div', { class: 'mute' }, `已通关 ${done} / ${c.chapters.length} 章`),
      next ? el('p', {}, el('a', { href: next.file, class: 'kb', style: 'display:inline-block;text-decoration:none;background:var(--blue);color:#0f172a;border-radius:8px;padding:8px 16px;font-weight:600' }, done ? `继续：${next.title}` : `开始：${next.title}`)) : null,
      el('div', { class: 'roadmap' }, c.chapters.map((x, i) => el('a', { class: 'chap', href: x.file },
        el('div', { class: 'day', html: `Day<b>${x.day ?? i + 1}</b>` }),
        el('div', {}, el('h3', {}, `${i + 1}. ${x.title}`), el('p', { html: x.idea || '' })),
        el('span', { class: 'badge ' + (all[x.id] || '') }, label[all[x.id] || '']))))
    );
  }

  window.Kit = { el, fmt, clamp, lerp, ease, rng, C, heat, math, canvas, plane, view3d, orbit, drag, loop, tween, slider, buttons, readout, stepper, predict, quiz, chapter, index, store };
})();
