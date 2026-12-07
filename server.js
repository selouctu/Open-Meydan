#!/usr/bin/env node
/* Open Meydan server. Node 18+, no dependencies.
   PORT=3000 TALK=talks/demo MEYDAN_KEY=your-secret node server.js
   Optional: MEYDAN_PASSWORD (admin login), DATA_DIR (keeps the room across restarts), MEYDAN_NOINDEX=1 */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Core = require('./public/shared/core.js');
const Filter = require('./public/shared/filter.js');
const { Crowd } = require('./public/shared/crowd.js');
require('./public/shared/figur.js');
const Figur = globalThis.Figur;
const Admin = require('./lib/admin.js');
const Exam = require('./lib/exam.js');

const PORT = Number(process.env.PORT || 3000);
const TALK_DIR = path.resolve(process.env.TALK || path.join(__dirname, 'talks', 'demo'));
const PUB = path.join(__dirname, 'public');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : '';
const KEY = process.env.MEYDAN_KEY || crypto.randomBytes(9).toString('base64url');
const MAX_PEOPLE = Number(process.env.MAX_PEOPLE || 500);
const MAX_CONNS = MAX_PEOPLE * 2 + 80;
const VERSION = require('./package.json').version;

if (DATA_DIR) fs.mkdirSync(DATA_DIR, { recursive: true });
function dataFile(n) { return DATA_DIR ? path.join(DATA_DIR, n) : ''; }
function readJson(f) { try { return f && fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; } catch { return null; } }
function writeJson(f, obj) { if (!f) return; try { fs.writeFileSync(f + '.tmp', JSON.stringify(obj)); fs.renameSync(f + '.tmp', f); } catch (e) { console.error('Could not save ' + f + ': ' + e.message); } }

const talk = JSON.parse(fs.readFileSync(path.join(TALK_DIR, 'talk.json'), 'utf8'));
const NOINDEX = process.env.MEYDAN_NOINDEX === '1' || talk.noindex === true;
const room = Core.createRoom(talk, { filter: Filter, onlineOnly: true });
const publicTalk = Core.publicTalk(talk);
const crowd = Crowd(room, Figur.random);

// A secret that survives restarts when DATA_DIR is set: signs admin sessions and hides phone ids from the public stage
let SECRET = null;
try { const f = dataFile('secret.key'); if (f && fs.existsSync(f)) SECRET = Buffer.from(fs.readFileSync(f, 'utf8').trim(), 'hex'); } catch { /* new one */ }
if (!SECRET || SECRET.length < 32) { SECRET = crypto.randomBytes(32); const f = dataFile('secret.key'); if (f) fs.writeFileSync(f, SECRET.toString('hex'), { mode: 0o600 }); }

// ---------- Saved room ----------
const ROOM_FILE = dataFile('room.json');
if (ROOM_FILE && readJson(ROOM_FILE)) { room.load(readJson(ROOM_FILE)); console.log('Room restored: ' + room.R.people.size + ' people, step ' + (room.R.cur + 1)); }
let saveT = null;
function saveRoom(now) {
  if (!ROOM_FILE) return;
  clearTimeout(saveT); saveT = null;
  if (now) return writeJson(ROOM_FILE, room.save());
  saveT = setTimeout(() => writeJson(ROOM_FILE, room.save()), 1000);
}

const auth = Admin.create({ key: KEY, secret: SECRET, file: dataFile('admin.json'), password: process.env.MEYDAN_PASSWORD, hash: process.env.MEYDAN_PASSWORD_HASH });
const exam = Exam.create(talk.exam, { file: dataFile('exam.json'), filter: Filter });

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
const SEC = Object.assign({
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self'; font-src 'self'; script-src 'self'; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'"
}, NOINDEX ? { 'X-Robots-Tag': 'noindex, nofollow' } : {});
const PAGES = { '/': 'phone.html', '/stage': 'stage.html', '/live': 'stage.html', '/remote': 'remote.html', '/prompter': 'prompter.html', '/demo': 'demo.html', '/exam': 'exam.html' };

function send(res, code, obj, extra) {
  const body = typeof obj === 'string' ? obj : JSON.stringify(obj);
  res.writeHead(code, Object.assign({ 'Content-Type': typeof obj === 'string' ? 'text/plain; charset=utf-8' : 'application/json', 'Cache-Control': 'no-store' }, SEC, extra || {}));
  res.end(body);
}
function file(res, full, cache, extra) {
  fs.readFile(full, (err, buf) => {
    if (err) return send(res, 404, 'Not found');
    res.writeHead(200, Object.assign({ 'Content-Type': TYPES[path.extname(full).toLowerCase()] || 'application/octet-stream', 'Cache-Control': cache || 'no-cache' }, SEC, extra || {}));
    res.end(buf);
  });
}
function inside(base, rel) {
  let d; try { d = decodeURIComponent(rel); } catch { return null; }   // malformed %-escapes must not crash the server
  if (d.includes('\0')) return null;
  const f = path.normalize(path.join(base, d)); return f.startsWith(base + path.sep) ? f : null;
}
function clientIp(req) {
  const ra = req.socket.remoteAddress || '?';
  // Behind a reverse proxy on the same machine or network, the real address is in X-Forwarded-For
  const local = /^(::1|127\.|::ffff:127\.|10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|::ffff:10\.|::ffff:172\.|::ffff:192\.168\.|fc|fd)/.test(ra);
  return local && req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : ra;
}
function isAdmin(req, url, b) {
  return auth.keyOk(req.headers['x-key']) || auth.keyOk(url.searchParams.get('k')) || auth.keyOk(b && b.k) || (auth.sessionOk(req) && Admin.sameOrigin(req));
}

// ---------- Public ids: the stage and the phones never see the real phone ids (those are the phones' passwords) ----------
const pubCache = new Map();
function pub(id) {
  if (!id) return id; let p = pubCache.get(id);
  if (!p) { p = 'p' + crypto.createHmac('sha256', SECRET).update('pub|' + id).digest('hex').slice(0, 15); pubCache.set(id, p); }
  return p;
}
function mask(o) {
  const out = Object.assign({}, o);
  if (o.people) out.people = o.people.map((p) => Object.assign({}, p, { id: pub(p.id) }));
  if (o.rank) out.rank = Object.assign({}, o.rank, { list: o.rank.list.map((x) => Object.assign({}, x, { id: pub(x.id) })) });
  if (o.spotlight && o.spotlight.id) out.spotlight = Object.assign({}, o.spotlight, { id: pub(o.spotlight.id) });
  if (o.emotes) out.emotes = o.emotes.map((e) => Object.assign({}, e, { id: pub(e.id) }));
  if (o.live && o.live.closest) out.live = Object.assign({}, o.live, { closest: o.live.closest.map((x) => Object.assign({}, x, { id: pub(x.id) })) });
  return out;
}

// ---------- Live channels (Server-Sent Events) ----------
const chans = { phone: new Set(), stage: new Set(), remote: new Set() };
const conns = new Map();
let stageAdmins = 0;
function sse(res) {
  res.writeHead(200, Object.assign({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' }, SEC));
  res.write('retry: 2000\n\n');
}
function emit(res, ev, data) { try { res.write(`event: ${ev}\ndata: ${JSON.stringify(data)}\n\n`); } catch { /* closed */ } }
function status() {
  return { people: room.R.people.size, phones: chans.phone.size, stages: chans.stage.size, controlling: stageAdmins, remotes: chans.remote.size, bots: crowd.size, exam: exam.enabled ? exam.status() : null, uptime: Math.round(process.uptime()), version: VERSION };
}
function remoteState() { const st = room.snapshot('remote'); st.server = status(); return st; }
let pending = null;
function broadcast() {
  if (pending) return;
  pending = setTimeout(() => {
    pending = null;
    if (chans.phone.size) { const ph = JSON.stringify(mask(room.snapshot('phone'))); chans.phone.forEach((r) => { try { r.write('event: state\ndata: ' + ph + '\n\n'); } catch { /* closed */ } }); }
    if (chans.stage.size) { const st = JSON.stringify(mask(room.snapshot('stage'))); chans.stage.forEach((r) => { try { r.write('event: state\ndata: ' + st + '\n\n'); } catch { /* closed */ } }); }
    if (chans.remote.size) { const rs = remoteState(); chans.remote.forEach((r) => emit(r, 'state', rs)); }
  }, 120);
}
room.onChange(() => { broadcast(); saveRoom(); });
setInterval(() => { for (const set of Object.values(chans)) set.forEach((r) => { try { r.write(': ping\n\n'); } catch { /* closed */ } }); }, 20000).unref();
// While a timed interaction runs, push the clock so every screen ends together
setInterval(() => { const s = room.snapshot('phone'); if ((s.live && s.live.endsAt && s.now < s.live.endsAt + 1500) || (s.emotes && s.emotes.length)) broadcast(); }, 1000).unref();
// Rehearsal audience
setInterval(() => { if (crowd.size) crowd.tick(); }, 350).unref();
setInterval(() => { if (chans.remote.size) broadcast(); }, 5000).unref();

// ---------- Simple rate limit per address ----------
const hits = new Map();
function limited(req, cost) {
  const ip = clientIp(req), t = Date.now();
  let b = hits.get(ip); if (!b) { b = { n: 60, t }; hits.set(ip, b); }
  b.n = Math.min(60, b.n + (t - b.t) / 250); b.t = t;
  if (b.n < cost) return true; b.n -= cost; return false;
}
setInterval(() => { const t = Date.now(); for (const [k, b] of hits) if (t - b.t > 60000) hits.delete(k); }, 60000).unref();

function body(req, max) {
  return new Promise((ok) => {
    let s = ''; req.on('data', (c) => { s += c; if (s.length > (max || 8000)) { req.destroy(); ok(null); } });
    req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch { ok({}); } });
    req.on('error', () => ok(null));
  });
}
function form(req) {
  return new Promise((ok) => {
    let s = ''; req.on('data', (c) => { s += c; if (s.length > 4000) { req.destroy(); ok({}); } });
    req.on('end', () => ok(Object.fromEntries(new URLSearchParams(s))));
    req.on('error', () => ok({}));
  });
}
function materials() {
  try { return fs.readdirSync(path.join(TALK_DIR, 'material')).filter((n) => /^[\w.-]+\.(pdf|docx|pptx|xlsx|txt|md|png|jpg)$/i.test(n)).sort(); } catch { return []; }
}
function redirect(res, to, extra) { res.writeHead(303, Object.assign({ Location: to }, extra || {})); res.end(); }

const server = http.createServer(async (req, res) => {
  let url; try { url = new URL(req.url, 'http://x'); } catch { return send(res, 400, 'Bad request'); }
  const p = url.pathname.length > 1 ? url.pathname.replace(/\/$/, '') : url.pathname;
  if (p === '/healthz') return send(res, 200, 'ok');
  if (p === '/robots.txt') return send(res, 200, NOINDEX ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nDisallow: /admin\nDisallow: /remote\nDisallow: /prompter\n');

  // ---------- Admin pages (server-rendered, no scripts) ----------
  if (p.startsWith('/admin')) return Admin.route(req, res, p, url, {
    auth, talk, exam, materials, materialDir: path.join(TALK_DIR, 'material'), types: TYPES, sec: SEC, form, redirect, clientIp, status, version: VERSION, noindex: NOINDEX
  });
  if (p === '/privacy') return Admin.privacy(res, talk, SEC);

  if (req.method === 'GET' && PAGES[p]) return file(res, path.join(PUB, PAGES[p]));
  if (req.method === 'GET' && p === '/api/talk') return send(res, 200, isAdmin(req, url) ? talk : publicTalk);
  if (req.method === 'GET' && p === '/api/whoami') return send(res, 200, { admin: isAdmin(req, url), session: auth.sessionOk(req), version: VERSION, exam: exam.enabled });
  if (req.method === 'GET' && p === '/api/me') {
    // A phone lost its storage but still knows its id: give back name, look and answers
    const id = String(url.searchParams.get('id') || ''), m = room.person(id);
    if (!m || m.bot) return send(res, 404, { error: room.R.banned.has(id) ? 'removed' : 'unknown' });
    return send(res, 200, { name: m.hidden ? m.real : m.name, look: m.look, opt: m.opt !== false, answers: m.answers, pub: pub(id) });
  }
  if (req.method === 'GET' && p === '/api/exam') return send(res, 200, exam.view(String(url.searchParams.get('id') || '')));
  if (req.method === 'GET' && p === '/api/events') {
    let role = url.searchParams.get('role');
    if (role === 'viewer') role = 'stage';
    if (!chans[role]) return send(res, 400, { error: 'role' });
    const admin = isAdmin(req, url);
    if (role === 'remote' && !admin) return send(res, 403, { error: 'key' });
    if (chans.phone.size + chans.stage.size + chans.remote.size >= MAX_CONNS) return send(res, 503, { error: 'full' });
    sse(res); chans[role].add(res);
    const ctl = role === 'stage' && admin && url.searchParams.get('control') === '1';
    if (ctl) stageAdmins++;
    let id = String(url.searchParams.get('id') || '');
    if (!/^[a-z0-9]{6,40}$/i.test(id)) id = '';
    if (role === 'phone' && id) { conns.set(id, (conns.get(id) || 0) + 1); room.setOnline(id, true); }
    emit(res, 'state', role === 'remote' ? remoteState() : mask(room.snapshot(role === 'phone' ? 'phone' : 'stage')));
    if (role === 'phone' && id && room.R.banned.has(id)) emit(res, 'removed', {});
    broadcast();
    req.on('close', () => {
      chans[role].delete(res); if (ctl) stageAdmins--;
      if (role === 'phone' && id) { const n = (conns.get(id) || 1) - 1; if (n > 0) conns.set(id, n); else { conns.delete(id); room.setOnline(id, false); } }
      broadcast();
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
  const b = await body(req, p === '/api/exam' ? 20000 : 8000);
  if (!b) return send(res, 413, { error: 'too big' });
  const id = String(b.id || '');
  let r;
  switch (p) {
    case '/api/join':
      if (!room.person(id) && room.R.people.size >= MAX_PEOPLE) return send(res, 429, { error: 'full' });
      r = room.join(id, b.name, b.look, { opt: b.opt });
      if (r.ok) { room.setOnline(id, true); r.pub = pub(id); }
      break;
    case '/api/answer': r = room.answer(id, Number(b.slide), b.value); break;
    case '/api/tap': r = room.tap(id, Number(b.slide), b.n); break;
    case '/api/team': r = room.pickTeam(id, Number(b.slide), Number(b.team)); break;
    case '/api/ask': r = room.ask(id, Number(b.slide), b.text); break;
    case '/api/upvote': r = room.upvote(id, Number(b.slide), String(b.qid || '')); break;
    case '/api/words': r = room.words(id, Number(b.slide), b.words); break;
    case '/api/done': r = room.done(id, Number(b.slide)); break;
    case '/api/emote': r = room.emote(id, String(b.k || '')); break;
    case '/api/opt': r = room.setOpt(id, b.opt !== false); break;
    case '/api/exam': r = exam.submit(id, b); break;
    case '/api/cmd': {
      if (!isAdmin(req, url, b)) return send(res, 403, { error: 'key' });
      const c = String(b.cmd || '');
      if (c === 'bots') {
        const n = Math.round(Number(b.arg) || 0);
        if (n > 0) { for (let i = 0; i < Math.min(200, n) && room.R.people.size < MAX_PEOPLE; i++) crowd.add(); } else crowd.remove();
        r = { ok: true, bots: crowd.size };
      } else if (c === 'exam') r = { ok: exam.cmd(String(b.arg || '')) };
      else r = { ok: room.cmd(c, b.arg) };
      if (c === 'reset') crowd.sync();
      broadcast();
      break;
    }
    default: return send(res, 404, { error: 'unknown' });
  }
  send(res, r && r.ok ? 200 : (r && r.error === 'removed' ? 403 : 400), r || { ok: false });
});
server.keepAliveTimeout = 65000;
server.requestTimeout = 0;

server.listen(PORT, () => {
  console.log(`Open Meydan ${VERSION} is running on http://localhost:${PORT}`);
  console.log(`  Audience: http://localhost:${PORT}/`);
  console.log(`  Stage:    http://localhost:${PORT}/stage#k=${KEY}`);
  console.log(`  Remote:   http://localhost:${PORT}/remote#k=${KEY}`);
  console.log(`  Prompter: http://localhost:${PORT}/prompter#k=${KEY}`);
  console.log(`  Admin:    http://localhost:${PORT}/admin  (log in with ${auth.hasPassword() ? 'your password or ' : ''}the key)`);
  if (!process.env.MEYDAN_KEY) console.log('  (Random key. Set MEYDAN_KEY to keep it fixed.)');
  if (!DATA_DIR) console.log('  (No DATA_DIR: the room lives in memory only and is gone after a restart.)');
});
// On update or stop: save, then close every live connection so all screens reconnect to the new version
function shutdown() {
  saveRoom(true); exam.save();
  for (const set of Object.values(chans)) set.forEach((r) => { try { r.end(); } catch { /* */ } });
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
