#!/usr/bin/env node
/* 课程验收：node check.cjs <course-dir>
 * 查 course.js 章节表、文件存在、占位符残留、内联脚本语法。全部通过退出码 0。 */
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.resolve(process.argv[2] || '.');
const errs = [], warn = [];
const read = f => fs.readFileSync(path.join(dir, f), 'utf8');

for (const f of ['kit.css', 'kit.js', 'index.html', 'course.js']) if (!fs.existsSync(path.join(dir, f))) errs.push(`缺文件 ${f}`);
let COURSE = null;
try { const sb = { window: {} }; vm.runInNewContext(read('course.js'), sb); COURSE = sb.window.COURSE; } catch (e) { errs.push(`course.js 无法执行：${e.message}`); }
if (COURSE) {
  if (!COURSE.slug || !COURSE.title || !COURSE.goal) errs.push('course.js 缺 slug/title/goal');
  const ids = new Set();
  (COURSE.chapters || []).forEach((c, i) => {
    const tag = `第 ${i + 1} 章 ${c.file || '?'}`;
    if (!c.id || !c.file || !c.title || !c.idea) errs.push(`${tag}：缺 id/file/title/idea`);
    if (ids.has(c.id)) errs.push(`${tag}：id 重复`); ids.add(c.id);
    if (!c.file || !fs.existsSync(path.join(dir, c.file))) { errs.push(`${tag}：文件不存在`); return; }
    const html = read(c.file);
    if (/\{\{[^}]+\}\}/.test(html)) errs.push(`${tag}：残留模板占位符 {{…}}`);
    if (/TODO|FIXME/.test(html)) errs.push(`${tag}：残留 TODO`);
    if (!html.includes(`Kit.chapter('${c.id}')`) && !html.includes(`Kit.chapter("${c.id}")`)) errs.push(`${tag}：没有调用 Kit.chapter('${c.id}')`);
    for (const k of ['Kit.predict', 'Kit.stepper', 'Kit.quiz']) if (!html.includes(k)) errs.push(`${tag}：缺少 ${k}`);
    const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
    scripts.forEach((s, k) => { try { new vm.Script(s, { filename: `${c.file}#script${k}` }); } catch (e) { errs.push(`${tag}：脚本语法错误 ${e.message}`); } });
    const kb = Buffer.byteLength(html) / 1024; if (kb > 120) warn.push(`${tag}：${kb.toFixed(0)}KB，偏大`);
  });
  if (!(COURSE.chapters || []).length) errs.push('course.js 没有章节');
}
warn.forEach(w => console.log('⚠ ' + w));
if (errs.length) { errs.forEach(e => console.log('✗ ' + e)); process.exit(1); }
console.log(`✓ ${COURSE.title}：${COURSE.chapters.length} 章全部通过`);
