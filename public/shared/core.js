/* Open Meydan core: the whole room as a state machine.
   Runs on the server (Node) and in the browser (offline demo). No dependencies. */
(function (g) {
  'use strict';

  var PHASES = {
    title: ['show'], text: null, image: ['show'], end: ['show'],
    poll: ['open', 'reveal'], quiz: ['open', 'reveal'], scale: ['open', 'reveal'],
    applause: ['ready', 'go', 'result'], tug: ['teams', 'go', 'result'],
    qa: ['open'], words: ['open'], timer: ['ready', 'run'], leaderboard: ['show']
  };
  var MAX_NAME = 16, MAX_Q = 140, MAX_WORD = 22;

  function clean(s, max) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, max); }

  // Expand slides into clickable steps. A text slide reveals one point per click.
  function buildSteps(talk) {
    var steps = [];
    (talk.slides || []).forEach(function (s, si) {
      var ph = PHASES[s.type];
      if (s.type === 'text') {
        var n = (s.points || []).length;
        for (var f = 0; f <= n; f++) steps.push({ si: si, phase: 'show', frag: f });
        return;
      }
      if (!ph) return;
      ph.forEach(function (p) { steps.push({ si: si, phase: p, frag: 0 }); });
      if ((s.type === 'poll' || s.type === 'quiz' || s.type === 'scale') && s.spotlight) steps.push({ si: si, phase: 'spotlight', frag: 0 });
    });
    steps.forEach(function (st, i) { st.i = i; });
    return steps;
  }

  function createRoom(talk, opts) {
    opts = opts || {};
    var filter = opts.filter || { ok: function () { return true; } };
    var now = opts.now || function () { return Date.now(); };
    var rnd = opts.random || Math.random;
    var steps = buildSteps(talk);
    var R = {
      talk: talk, steps: steps, cur: 0, theme: talk.theme || 'pixel', sound: talk.sound !== false, black: false,
      people: new Map(), online: new Set(), data: {}, spotlight: null, openedAt: {}, version: 0
    };
    var listeners = [];
    function changed() { R.version++; listeners.forEach(function (fn) { fn(); }); }
    function slideOf(i) { var st = steps[i == null ? R.cur : i]; return st ? talk.slides[st.si] : null; }
    function step() { return steps[R.cur]; }
    function data(si) { return R.data[si] || (R.data[si] = {}); }

    function enter() {
      var st = step(), s = slideOf(), d = data(st.si), t = now();
      R.spotlight = st.phase === 'spotlight' ? R.spotlight : null;
      if ((s.type === 'poll' || s.type === 'quiz' || s.type === 'scale') && st.phase === 'open' && !R.openedAt[st.si]) R.openedAt[st.si] = t;
      if (s.type === 'applause' && st.phase === 'go' && !d.endsAt) { d.endsAt = t + (s.seconds || 10) * 1000; d.taps = d.taps || {}; }
      if (s.type === 'tug' && st.phase === 'go' && !d.endsAt) { d.endsAt = t + (s.seconds || 20) * 1000; d.pull = d.pull || [0, 0]; }
      if (s.type === 'tug' && st.phase === 'teams') { d.team = d.team || {}; }
      if (s.type === 'timer' && st.phase === 'run' && !d.endsAt) d.endsAt = t + (s.seconds || 60) * 1000;
      if (st.phase === 'spotlight' && !R.spotlight) draw();
    }

    // ---------- Audience ----------
    function join(id, name, look) {
      id = clean(id, 40); name = clean(name, MAX_NAME);
      if (!/^[a-z0-9]{6,40}$/i.test(id)) return { ok: false, error: 'id' };
      if (name.length < 2 || !filter.ok(name)) return { ok: false, error: 'name' };
      var p = R.people.get(id);
      if (!p) { p = { id: id, answers: {}, at: {}, joined: now() }; R.people.set(id, p); }
      p.name = name; p.look = look && typeof look === 'object' ? look : {};
      changed(); return { ok: true };
    }
    function person(id) { return R.people.get(id); }

    function answer(id, si, value) {
      var p = person(id), s = talk.slides[si], st = step();
      if (!p || !s || st.si !== si || st.phase !== 'open') return { ok: false };
      if (s.type === 'poll' || s.type === 'quiz') {
        var k = Number(value); if (!(k >= 0 && k < (s.options || []).length)) return { ok: false };
        p.answers[si] = k; p.at[si] = now() - (R.openedAt[si] || now());
      } else if (s.type === 'scale') {
        var min = s.min == null ? 0 : s.min, max = s.max == null ? 10 : s.max, v = Math.round(Number(value));
        if (!(v >= min && v <= max)) return { ok: false };
        p.answers[si] = v;
      } else return { ok: false };
      changed(); return { ok: true };
    }
    function tap(id, si, n) {
      var p = person(id), s = talk.slides[si], st = step(), d = data(si), t = now();
      n = Math.max(0, Math.min(25, Math.floor(Number(n) || 0)));
      if (!p || !n || st.si !== si || st.phase !== 'go' || !d.endsAt || t > d.endsAt + 500) return { ok: false };
      if (s.type === 'applause') { d.taps[id] = (d.taps[id] || 0) + n; }
      else if (s.type === 'tug') { var tm = (d.team || {})[id]; if (tm == null) tm = d.team[id] = autoTeam(d); d.pull[tm] += n; d.tp = d.tp || {}; d.tp[id] = (d.tp[id] || 0) + n; }
      else return { ok: false };
      changed(); return { ok: true };
    }
    function autoTeam(d) { var c = [0, 0]; Object.keys(d.team).forEach(function (k) { c[d.team[k]]++; }); return c[0] <= c[1] ? 0 : 1; }
    function pickTeam(id, si, t) {
      var p = person(id), s = talk.slides[si], st = step(), d = data(si);
      if (!p || !s || s.type !== 'tug' || st.si !== si || st.phase !== 'teams' || (t !== 0 && t !== 1)) return { ok: false };
      d.team[id] = t; changed(); return { ok: true };
    }
    function ask(id, si, text) {
      var p = person(id), s = talk.slides[si], d = data(si);
      text = clean(text, MAX_Q);
      if (!p || !s || s.type !== 'qa' || step().si !== si || text.length < 4 || !filter.ok(text, true)) return { ok: false };
      d.items = d.items || [];
      if (d.items.filter(function (q) { return q.by === id; }).length >= 3) return { ok: false, error: 'limit' };
      var q = { id: 'q' + (d.items.length + 1) + Math.floor(rnd() * 1e4), text: text, by: id, name: p.name, votes: {}, at: now() };
      q.votes[id] = 1; d.items.push(q); changed(); return { ok: true, qid: q.id };
    }
    function upvote(id, si, qid) {
      var p = person(id), d = data(si), q = (d.items || []).find(function (x) { return x.id === qid; });
      if (!p || !q || step().si !== si) return { ok: false };
      if (q.votes[id]) delete q.votes[id]; else q.votes[id] = 1;
      changed(); return { ok: true };
    }
    function words(id, si, list) {
      var p = person(id), s = talk.slides[si], d = data(si);
      if (!p || !s || s.type !== 'words' || step().si !== si) return { ok: false };
      var w = (Array.isArray(list) ? list : []).map(function (x) { return clean(x, MAX_WORD); })
        .filter(function (x) { return x.length >= 2 && filter.ok(x); }).slice(0, s.max || 3);
      d.by = d.by || {}; d.by[id] = w; changed(); return { ok: true, words: w };
    }

    // ---------- Presenter ----------
    function go(i) { if (i < 0 || i >= steps.length || i === R.cur) return; R.cur = i; enter(); changed(); }
    function cmd(c, arg) {
      if (c === 'next') go(R.cur + 1);
      else if (c === 'prev') go(R.cur - 1);
      else if (c === 'goto') go(Number(arg) || 0);
      else if (c === 'black') { R.black = !R.black; changed(); }
      else if (c === 'theme' && ['pixel', 'meydan', 'gameboy', 'classic', 'reddot', 'business'].indexOf(arg) >= 0) { R.theme = arg; changed(); }
      else if (c === 'sound') { R.sound = arg === 1 ? true : arg === 0 ? false : !R.sound; changed(); }
      else if (c === 'draw') { draw(); changed(); }
      else if (c === 'pin') { var d = data(step().si); d.pinned = d.pinned === arg ? null : arg; changed(); }
      else if (c === 'kick' && R.people.has(arg)) { R.people.delete(arg); changed(); }
      else if (c === 'reset') { R.people.clear(); R.data = {}; R.openedAt = {}; R.spotlight = null; R.cur = 0; changed(); }
      else return false;
      return true;
    }

    // Spotlight: someone who got it right (quiz), took part (poll, scale) or pulled hardest for the winners (tug)
    function draw() {
      var st = step(), s = slideOf(), si = st.si, pool = [];
      R.people.forEach(function (p) {
        if (opts.onlineOnly && !R.online.has(p.id)) return;
        var a = p.answers[si];
        if (s.type === 'quiz' && a === s.correct) pool.push(p);
        else if ((s.type === 'poll' || s.type === 'scale') && a != null) pool.push(p);
        else if (s.type === 'applause' && (data(si).taps || {})[p.id]) pool.push(p);
      });
      if (!pool.length) R.people.forEach(function (p) { pool.push(p); });
      var w = pool.length ? pool[Math.floor(rnd() * pool.length)] : null;
      R.spotlight = w ? { id: w.id, name: w.name, si: si } : { none: true, si: si };
    }

    // ---------- Read models ----------
    function tally(si) {
      var s = talk.slides[si], t = (s.options || []).map(function () { return 0; });
      R.people.forEach(function (p) { var a = p.answers[si]; if (a != null && t[a] != null) t[a]++; });
      return t;
    }
    function scaleStats(si) {
      var vals = []; R.people.forEach(function (p) { if (p.answers[si] != null) vals.push(p.answers[si]); });
      var avg = vals.length ? vals.reduce(function (a, b) { return a + b; }, 0) / vals.length : null;
      return { n: vals.length, avg: avg == null ? null : Math.round(avg * 10) / 10 };
    }
    function ranking() {
      var quiz = []; talk.slides.forEach(function (s, si) { if (s.type === 'quiz') quiz.push(si); });
      var asked = quiz.filter(function (si) { return R.openedAt[si]; });
      var list = [];
      R.people.forEach(function (p) {
        var score = 0, ms = 0;
        asked.forEach(function (si) { if (p.answers[si] === talk.slides[si].correct) { score++; ms += p.at[si] || 0; } });
        list.push({ id: p.id, name: p.name, look: p.look, score: score, ms: ms });
      });
      list.sort(function (a, b) { return b.score - a.score || a.ms - b.ms || (a.name < b.name ? -1 : 1); });
      list.forEach(function (x, k) { x.place = k + 1; });
      return { of: asked.length, list: list };
    }
    function slideState(si) {
      var s = talk.slides[si], d = data(si), out = {};
      if (s.type === 'poll' || s.type === 'quiz') out.tally = tally(si);
      if (s.type === 'scale') out.stats = scaleStats(si);
      if (s.type === 'applause') { var tot = 0, n = 0; Object.keys(d.taps || {}).forEach(function (k) { tot += d.taps[k]; n++; }); out.total = tot; out.n = n; out.endsAt = d.endsAt || null; }
      if (s.type === 'tug') { var c = [0, 0]; Object.keys(d.team || {}).forEach(function (k) { c[d.team[k]]++; }); out.size = c; out.pull = d.pull || [0, 0]; out.endsAt = d.endsAt || null; }
      if (s.type === 'qa') out.items = (d.items || []).map(function (q) { return { id: q.id, text: q.text, name: q.name, votes: Object.keys(q.votes).length }; })
        .sort(function (a, b) { return b.votes - a.votes || (a.id < b.id ? -1 : 1); }).slice(0, 30), out.pinned = d.pinned || null;
      if (s.type === 'words') { var f = {}; Object.keys(d.by || {}).forEach(function (k) { d.by[k].forEach(function (w) { var key = w.toLowerCase(); f[key] = f[key] || { w: w, n: 0 }; f[key].n++; }); }); out.words = Object.keys(f).map(function (k) { return f[k]; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 60); }
      if (s.type === 'timer') out.endsAt = d.endsAt || null;
      return out;
    }
    // What everyone may see. Stage also gets the people (look, name, what they did on this slide).
    function snapshot(role) {
      var st = step(), s = slideOf(), si = st.si, d = data(si);
      var o = { v: R.version, cur: R.cur, n: steps.length, step: st, theme: R.theme, sound: R.sound, black: R.black,
        count: R.people.size, slide: si, live: slideState(si), spotlight: R.spotlight, now: now() };
      if (s.type === 'leaderboard') { var r = ranking(); o.rank = { of: r.of, list: r.list.slice(0, role === 'stage' ? 24 : 300).map(function (x) { return { id: x.id, name: x.name, look: role === 'stage' ? x.look : undefined, score: x.score, place: x.place }; }) }; }
      if (role === 'stage' || role === 'remote') {
        o.people = [];
        R.people.forEach(function (p) {
          o.people.push({ id: p.id, name: p.name, look: p.look, a: p.answers[si], team: d.team ? d.team[p.id] : undefined,
            taps: (d.taps || {})[p.id] || (d.tp || {})[p.id] || 0, score: 0 });
        });
        var r2 = ranking(); var sc = {}; r2.list.forEach(function (x) { sc[x.id] = x.score; }); o.people.forEach(function (p) { p.score = sc[p.id] || 0; });
      }
      return o;
    }

    enter();
    return { R: R, steps: steps, join: join, answer: answer, tap: tap, pickTeam: pickTeam, ask: ask, upvote: upvote, words: words,
      cmd: cmd, snapshot: snapshot, ranking: ranking, person: person,
      setOnline: function (id, on) { if (on) R.online.add(id); else R.online.delete(id); },
      onChange: function (fn) { listeners.push(fn); } };
  }

  var api = { createRoom: createRoom, buildSteps: buildSteps, PHASES: PHASES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else g.MeydanCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
