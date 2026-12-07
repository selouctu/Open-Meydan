#!/usr/bin/env node
/* Starts the server on a free port and checks the parts that matter for safety:
   no secret phone ids on the public stage, admin only with key or login, solutions hidden until the reveal. */
'use strict';
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const PORT = 3900 + Math.floor(Math.random() * 90), KEY = 'test-key-' + Date.now(), BASE = 'http://127.0.0.1:' + PORT;
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'meydan-'));
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: Object.assign({}, process.env, { PORT, MEYDAN_KEY: KEY, DATA_DIR: data, MEYDAN_PASSWORD: 'correct horse battery' }), stdio: 'ignore' });
const post = (p, b, h) => fetch(BASE + p, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, h || {}), body: JSON.stringify(b) }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) }));
const get = (p) => fetch(BASE + p).then(async (r) => ({ status: r.status, headers: r.headers, text: await r.text() }));
async function sse(role, ms) {
  const ctl = new AbortController(), r = await fetch(BASE + '/api/events?role=' + role, { signal: ctl.signal }); let txt = '';
  const rd = r.body.getReader(); const t = setTimeout(() => ctl.abort(), ms);
  try { for (;;) { const { value, done } = await rd.read(); if (done) break; txt += Buffer.from(value).toString(); } } catch { /* aborted */ }
  clearTimeout(t); return txt;
}
(async () => {
  for (let i = 0; i < 50; i++) { try { await get('/healthz'); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
  const id = 'secretphone' + Date.now();
  assert.equal((await post('/api/join', { id, name: 'Ayşe', look: { h: 1 } })).status, 200);
  assert.equal((await post('/api/cmd', { cmd: 'next' })).status, 403, 'no steering without key');
  assert.equal((await post('/api/cmd', { cmd: 'next', k: 'wrong' })).status, 403);
  assert.equal((await post('/api/cmd', { cmd: 'goto', arg: 0, k: KEY })).status, 200);
  const stage = await sse('stage', 600);
  assert.ok(stage.includes('Ayşe') && !stage.includes(id), 'the public stage never sees the phone id');
  const talk = JSON.parse((await get('/api/talk')).text);
  assert.ok(talk.slides.every((s) => s.correct == null && s.notes == null), 'public talk has no solutions or notes');
  assert.equal((await sse('remote', 300)).includes('state'), false, 'remote needs a key');
  const h = (await get('/stage')).headers; assert.ok(h.get('content-security-policy')); assert.equal(h.get('x-content-type-options'), 'nosniff');
  // Admin login
  const bad = await fetch(BASE + '/admin/login', { method: 'POST', redirect: 'manual', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'pw=nope' });
  assert.ok(!bad.headers.get('set-cookie'));
  const ok = await fetch(BASE + '/admin/login', { method: 'POST', redirect: 'manual', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'pw=correct+horse+battery' });
  const cookie = (ok.headers.get('set-cookie') || '').split(';')[0]; assert.ok(cookie.startsWith('meydan_admin='));
  assert.equal((await post('/api/cmd', { cmd: 'black' }, { Cookie: cookie })).status, 200, 'logged in admin can steer');
  assert.equal((await post('/api/cmd', { cmd: 'black' }, { Cookie: cookie, Origin: 'https://evil.example' })).status, 403, 'no steering from other sites');
  const me = JSON.parse((await get('/api/me?id=' + id)).text); assert.equal(me.name, 'Ayşe');
  srv.kill('SIGTERM'); await new Promise((r) => setTimeout(r, 600));
  assert.ok(fs.existsSync(path.join(data, 'room.json')), 'room saved on shutdown');
  console.log('Server checks passed.');
})().catch((e) => { console.error(e); srv.kill(); process.exit(1); });
