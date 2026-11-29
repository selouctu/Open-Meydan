#!/usr/bin/env node
/* Open Meydan server. Node 18+, no dependencies.
   PORT=3000 TALK=talks/demo MEYDAN_KEY=your-secret node server.js */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Core = require('./public/shared/core.js');
const Filter = require('./public/shared/filter.js');

const PORT = Number(process.env.PORT || 3000);
const TALK_DIR = path.resolve(process.env.TALK || path.join(__dirname, 'talks', 'demo'));
const PUB = path.join(__dirname, 'public');
const KEY = process.env.MEYDAN_KEY || crypto.randomBytes(9).toString('base64url');
const MAX_PEOPLE = Number(process.env.MAX_PEOPLE || 500);
const MAX_CONNS = MAX_PEOPLE * 2 + 50;

const talk = JSON.parse(fs.readFileSync(path.join(TALK_DIR, 'talk.json'), 'utf8'));
const room = Core.createRoom(talk, { filter: Filter, onlineOnly: true });
const publicTalk = JSON.parse(JSON.stringify(talk));
publicTalk.slides.forEach((s) => { delete s.notes; });

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const SEC = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self'; font-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'"
};
const PAGES = { '/': 'phone.html', '/stage': 'stage.html', '/remote': 'remote.html', '/demo': 'demo.html' };

function keyOk(k) {
  const a = Buffer.from(String(k || '')), b = Buffer.from(KEY);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function send(res, code, obj, extra) {
  const body = typeof obj === 'string' ? obj : JSON.stringify(obj);
  res.writeHead(code, Object.assign({ 'Content-Type': typeof obj === 'string' ? 'text/plain; charset=utf-8' : 'application/json', 'Cache-Control': 'no-store' }, SEC, extra || {}));
  res.end(body);
}
function file(res, full, cache) {
  fs.readFile(full, (err, buf) => {
    if (err) return send(res, 404, 'Not found');
    res.writeHead(200, Object.assign({ 'Content-Type': TYPES[path.extname(full).toLowerCase()] || 'application/octet-stream', 'Cache-Control': cache || 'no-cache' }, SEC));
    res.end(buf);
  });
}
function inside(base, rel) {
  let d; try { d = decodeURIComponent(rel); } catch { return null; }   // malformed %-escapes must not crash the server
  if (d.includes('\0')) return null;
  const f = path.normalize(path.join(base, d)); return f.startsWith(base + path.sep) ? f : null;
}

// ---------- Live channels (Server-Sent Events) ----------
const chans = { phone: new Set(), stage: new Set(), remote: new Set() };
const conns = new Map();
function sse(res) {
  res.writeHead(200, Object.assign({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' }, SEC));
  res.write('retry: 2000\n\n');
}
function emit(res, ev, data) { try { res.write(`event: ${ev}\ndata: ${JSON.stringify(data)}\n\n`); } catch { /* closed */ } }
let pending = null;
function broadcast() {
  if (pending) return;
  pending = setTimeout(() => {
    pending = null;
    const ph = room.snapshot('phone'), st = room.snapshot('stage');
    chans.phone.forEach((r) => emit(r, 'state', ph));
    chans.stage.forEach((r) => emit(r, 'state', st));
    chans.remote.forEach((r) => emit(r, 'state', st));
  }, 120);
}
room.onChange(broadcast);
setInterval(() => { for (const set of Object.values(chans)) set.forEach((r) => { try { r.write(': ping\n\n'); } catch { /* closed */ } }); }, 20000).unref();
// While a timed interaction runs, push the clock so every screen ends together
setInterval(() => { const s = room.snapshot('phone'); if (s.live && s.live.endsAt && s.now < s.live.endsAt + 1500) broadcast(); }, 1000).unref();

// ---------- Simple rate limit per address ----------
const hits = new Map();
function limited(req, cost) {
  const ip = req.socket.remoteAddress || '?', t = Date.now();
  let b = hits.get(ip); if (!b) { b = { n: 60, t }; hits.set(ip, b); }
  b.n = Math.min(60, b.n + (t - b.t) / 250); b.t = t;
  if (b.n < cost) return true; b.n -= cost; return false;
}
setInterval(() => { const t = Date.now(); for (const [k, b] of hits) if (t - b.t > 60000) hits.delete(k); }, 60000).unref();

function body(req) {
  return new Promise((ok) => {
    let s = ''; req.on('data', (c) => { s += c; if (s.length > 8000) req.destroy(); });
    req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch { ok({}); } });
  });
}

const server = http.createServer(async (req, res) => {
  let url; try { url = new URL(req.url, 'http://x'); } catch { return send(res, 400, 'Bad request'); }
  const p = url.pathname;
  if (p === '/healthz') return send(res, 200, 'ok');

  if (req.method === 'GET' && PAGES[p]) return file(res, path.join(PUB, PAGES[p]));
  if (req.method === 'GET' && p === '/api/talk') {
    return send(res, 200, keyOk(url.searchParams.get('k')) ? talk : publicTalk);
  }
  if (req.method === 'GET' && p === '/api/events') {
    const role = url.searchParams.get('role');
    if (!chans[role]) return send(res, 400, { error: 'role' });
    if (role === 'remote' && !keyOk(url.searchParams.get('k'))) return send(res, 403, { error: 'key' });
    if (chans.phone.size + chans.stage.size + chans.remote.size >= MAX_CONNS) return send(res, 503, { error: 'full' });
    sse(res); chans[role].add(res);
    let id = String(url.searchParams.get('id') || '');
    if (!/^[a-z0-9]{6,40}$/i.test(id)) id = '';
    if (role === 'phone' && id) { conns.set(id, (conns.get(id) || 0) + 1); room.setOnline(id, true); }
    emit(res, 'state', room.snapshot(role === 'phone' ? 'phone' : 'stage'));
    req.on('close', () => {
      chans[role].delete(res);
      if (role === 'phone' && id) { const n = (conns.get(id) || 1) - 1; if (n > 0) conns.set(id, n); else { conns.delete(id); room.setOnline(id, false); } }
    });
    return;
  }
  const dm = req.method === 'GET' && p.match(/^\/demo\/talk(\.(?:de|tr))?\.json$/);
  if (dm) return file(res, path.join(__dirname, 'talks', 'demo', 'talk' + (dm[1] || '') + '.json'));
  if (req.method === 'GET' && p.startsWith('/demo/assets/')) {
    const f = inside(path.join(__dirname, 'talks', 'demo', 'assets'), p.slice(13));
    return f ? file(res, f, 'public, max-age=3600') : send(res, 404, 'Not found');
  }
  if (req.method === 'GET' && p.startsWith('/talk-assets/')) {
    const f = inside(path.join(TALK_DIR, 'assets'), p.slice(13));
    return f ? file(res, f, 'public, max-age=3600') : send(res, 404, 'Not found');
  }
  if (req.method === 'GET') {
    const f = inside(PUB, p);
    return f ? file(res, f, p.startsWith('/fonts/') ? 'public, max-age=604800, immutable' : 'no-cache') : send(res, 404, 'Not found');
  }

  if (req.method !== 'POST' || !p.startsWith('/api/')) return send(res, 404, 'Not found');
  if (limited(req, p === '/api/tap' ? 0.5 : 1)) return send(res, 429, { error: 'slow down' });
  const b = await body(req), id = String(b.id || '');
  let r;
  switch (p) {
    case '/api/join':
      if (!room.person(id) && room.R.people.size >= MAX_PEOPLE) return send(res, 429, { error: 'full' });
      r = room.join(id, b.name, b.look); room.setOnline(id, true); break;
    case '/api/answer': r = room.answer(id, Number(b.slide), b.value); break;
    case '/api/tap': r = room.tap(id, Number(b.slide), b.n); break;
    case '/api/team': r = room.pickTeam(id, Number(b.slide), Number(b.team)); break;
    case '/api/ask': r = room.ask(id, Number(b.slide), b.text); break;
    case '/api/upvote': r = room.upvote(id, Number(b.slide), String(b.qid || '')); break;
    case '/api/words': r = room.words(id, Number(b.slide), b.words); break;
    case '/api/cmd':
      if (!keyOk(b.k)) return send(res, 403, { error: 'key' });
      r = { ok: room.cmd(String(b.cmd || ''), b.arg) }; break;
    default: return send(res, 404, { error: 'unknown' });
  }
  send(res, r && r.ok ? 200 : 400, r || { ok: false });
});

server.listen(PORT, () => {
  console.log(`Open Meydan is running on http://localhost:${PORT}`);
  console.log(`  Audience: http://localhost:${PORT}/`);
  console.log(`  Stage:    http://localhost:${PORT}/stage`);
  console.log(`  Remote:   http://localhost:${PORT}/remote#k=${KEY}`);
  if (!process.env.MEYDAN_KEY) console.log('  (Random key. Set MEYDAN_KEY to keep it fixed.)');
});
