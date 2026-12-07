/* Online exam: multiple choice on the phones, after or between the slides.
   Points right after handing in, the solutions with explanations once you close the exam.
   Configured in talk.json under "exam". */
'use strict';
const fs = require('node:fs');
const crypto = require('node:crypto');

function create(cfg, o) {
  o = o || {};
  const qs = cfg && Array.isArray(cfg.questions) ? cfg.questions.filter((q) => q && q.q && Array.isArray(q.options) && q.options.length >= 2) : [];
  const enabled = qs.length > 0;
  const v = crypto.createHash('sha1').update(JSON.stringify(cfg || {})).digest('hex').slice(0, 10);
  let S = { open: false, since: 0, res: {} };
  try { if (o.file && fs.existsSync(o.file)) S = Object.assign(S, JSON.parse(fs.readFileSync(o.file, 'utf8'))); } catch { /* start empty */ }
  function save() { if (!o.file) return; try { fs.writeFileSync(o.file + '.tmp', JSON.stringify(S)); fs.renameSync(o.file + '.tmp', o.file); } catch { /* ignore */ } }
  const score = (a) => qs.reduce((n, q, i) => n + (a[i] === q.correct ? 1 : 0), 0);
  const current = () => Object.entries(S.res).filter(([, r]) => r.v === v).map(([id, r]) => Object.assign({ id }, r));

  function view(id) {
    if (!enabled) return { enabled: false };
    const mine = /^[a-z0-9]{6,40}$/i.test(id) && S.res[id] && S.res[id].v === v ? S.res[id] : null;
    const me = mine ? { score: score(mine.a), of: qs.length, a: mine.a, name: mine.name } : null;
    if (me && !S.open) me.review = qs.map((q) => ({ q: q.q, options: q.options, correct: q.correct, explain: q.explain || '' }));
    const base = { enabled: true, open: S.open, title: cfg.title || '', intro: cfg.intro || '', minutes: cfg.minutes || 0, me };
    if (!S.open) return base;
    return Object.assign(base, { v, since: S.since, now: Date.now(), questions: qs.map((q) => ({ q: q.q, options: q.options })) });
  }
  function submit(id, b) {
    if (!enabled || !S.open) return { ok: false, error: 'closed' };
    if (!/^[a-z0-9]{6,40}$/i.test(id)) return { ok: false, error: 'id' };
    if (b.v !== v) return { ok: false, error: 'changed' };
    const name = String(b.name || '').replace(/\s+/g, ' ').trim().slice(0, 24);
    if (name.length < 2 || (o.filter && !o.filter.ok(name))) return { ok: false, error: 'name' };
    if (S.res[id] && S.res[id].v === v) return { ok: false, error: 'done', score: score(S.res[id].a), of: qs.length };
    const a = qs.map((q, i) => { const x = Array.isArray(b.a) ? b.a[i] : null; return Number.isInteger(x) && x >= 0 && x < q.options.length ? x : null; });
    S.res[id] = { name, v, a, t: Date.now() }; save();
    return { ok: true, score: score(a), of: qs.length };
  }
  function cmd(c) {
    if (!enabled) return false;
    if (c === 'open') { if (!S.open) S.since = Date.now(); S.open = true; }
    else if (c === 'close') S.open = false;
    else if (c === 'clear') S.res = {};
    else return false;
    save(); return true;
  }
  // For the admin pages: results and how each question went
  function report() {
    const list = current().map((r) => Object.assign(r, { score: score(r.a) })).sort((x, y) => y.score - x.score || x.name.localeCompare(y.name));
    const n = list.length, avg = n ? list.reduce((s, r) => s + r.score, 0) / n : 0;
    const questions = qs.map((q, i) => {
      const counts = q.options.map(() => 0); let none = 0;
      list.forEach((r) => { if (r.a[i] == null) none++; else counts[r.a[i]]++; });
      return { q: q.q, options: q.options, correct: q.correct, explain: q.explain || '', counts, none, right: n ? counts[q.correct] / n : 0 };
    });
    const dist = Array.from({ length: qs.length + 1 }, (_, s) => list.filter((r) => r.score === s).length);
    return { title: cfg ? cfg.title || '' : '', of: qs.length, n, avg, best: n ? list[0].score : null, list, questions, dist, open: S.open, old: Object.values(S.res).filter((r) => r.v !== v).length };
  }
  return { enabled, view, submit, cmd, report, save, status: () => ({ open: S.open, n: current().length, of: qs.length }) };
}
module.exports = { create };
