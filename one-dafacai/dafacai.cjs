#!/usr/bin/env node
// 大发财系统 CLI：给 AI 读状态、派活、记账
const fs = require('fs');
const os = require('os');
const path = require('path');

const base = (fs.existsSync(path.join(os.homedir(), '.config/dafacai/base_url'))
  ? fs.readFileSync(path.join(os.homedir(), '.config/dafacai/base_url'), 'utf8')
  : 'https://dafacai.wupengbo125.workers.dev').trim().replace(/\/$/, '');
const token = fs.readFileSync(path.join(os.homedir(), '.config/dafacai/token'), 'utf8').trim();

async function call(method, p, body) {
  const res = await fetch(base + p, {
    method,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  try { return JSON.parse(text); } catch { return { code: res.status, raw: text }; }
}

const cmd = process.argv[2];
const args = process.argv.slice(3);
const flags = {};
for (let i = 0; i < args.length; i += 1) {
  if (args[i].startsWith('--')) flags[args[i].slice(2)] = args[i + 1];
  else if (!flags._id) flags._id = args[i];
}

(async () => {
  let out;
  if (cmd === 'state') out = await call('GET', '/api/v1/state');
  else if (cmd === 'tasks') out = await call('GET', '/api/v1/tasks');
  else if (cmd === 'active') out = await call('POST', '/api/v1/active', { task_id: Number(flags._id), by: 'ai' });
  else if (cmd === 'log') out = await call('POST', '/api/v1/logs', { task_id: Number(flags._id), secs: Number(flags.secs || 0) });
  else if (cmd === 'add') out = await call('POST', '/api/v1/tasks', { title: flags.title, cat: flags.cat, points: flags.points, minutes: flags.minutes });
  else out = { usage: 'state | tasks | active <id> | log <id> [--secs N] | add --title X --cat 体魄 --points N --minutes N' };
  console.log(JSON.stringify(out, null, 2));
})().catch((e) => { console.error(JSON.stringify({ error: e.message })); process.exit(1); });
