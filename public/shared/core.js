/* Open Meydan core: the whole room as a state machine.
   Runs on the server (Node) and in the browser (offline demo). No dependencies. */
(function (g) {
  'use strict';

  var PHASES = {
    title: ['show'], text: null, image: ['show'], end: ['show'], chapter: ['show'],
    poll: ['open', 'reveal'], quiz: ['open', 'reveal'], scale: ['open', 'reveal'], estimate: ['open', 'reveal'],
    applause: ['ready', 'go', 'result'], tug: ['teams', 'go', 'result'], reflect: ['open'],
    qa: ['open'], words: ['open'], timer: ['ready', 'run'], leaderboard: ['show']
  };
  var VOTE = { poll: 1, quiz: 1, scale: 1, estimate: 1 };            // slides with an answer per person
  var CALM = { title: 1, text: 1, image: 1, chapter: 1, end: 1, leaderboard: 1, timer: 1 }; // waving and cheering allowed
  var THEMES = ['pixel', 'meydan', 'gameboy', 'classic', 'business'];
  var SOUNDS = ['slide', 'vote', 'crowd', 'timer', 'spotlight', 'celebrate'];
  var MAX_NAME = 16, MAX_Q = 140, MAX_WORD = 22, GRACE = 1500;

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
      if (VOTE[s.type] && s.spotlight) steps.push({ si: si, phase: 'spotlight', frag: 0 });
    });
    steps.forEach(function (st, i) { st.i = i; });
    return steps;
  }
  // Fingerprint of the slide order, so a saved room is only restored onto the same talk
  function shape(talk) { return (talk.slides || []).map(function (s) { return s.type + ':' + ((s.options || []).length); }).join('|'); }
  // What phones and the public stage may know before the reveal: no answers, no notes
  function publicTalk(talk) {
    var t = JSON.parse(JSON.stringify(talk));
    (t.slides || []).forEach(function (s) { delete s.notes; delete s.extra; delete s.correct; delete s.answer; delete s.explain; });
    delete t.exam; return t;
  }

  function createRoom(talk, opts) {
    opts = opts || {};
    var filter = opts.filter || { ok: function () { return true; } };
    var now = opts.now || function () { return Date.now(); };
    var rnd = opts.random || Math.random;
    var steps = buildSteps(talk);
    var chapters = []; (talk.slides || []).forEach(function (s, si) { if (s.type === 'chapter') chapters.push(si); });
    var R = {
      talk: talk, steps: steps, cur: 0, theme: THEMES.indexOf(talk.theme) >= 0 ? talk.theme : 'pixel', sound: talk.sound !== false, black: false,
      names: talk.names || 'some', fx: talk.animations !== false, size: 0, sounds: {}, startedAt: 0,
      people: new Map(), online: new Set(), banned: new Map(), forced: null, data: {}, spotlight: null, openedAt: {},
      emotes: [], snd: null, version: 0
    };
    var listeners = [];
    function changed() { R.version++; listeners.forEach(function (fn) { fn(); }); }
    function slideOf(i) { var st = steps[i == null ? R.cur : i]; return st ? talk.slides[st.si] : null; }
    function step() { return steps[R.cur]; }
    function data(si) { return R.data[si] || (R.data[si] = {}); }
    function chapterAt(si) { var k = -1; chapters.forEach(function (c, i) { if (c <= si) k = i; }); return k; }

    function enter() {
      var st = step(), s = slideOf(), d = data(st.si), t = now();
      R.spotlight = st.phase === 'spotlight' ? R.spotlight : null;
      if (VOTE[s.type] && st.phase === 'open') {
        if (!R.openedAt[st.si]) R.openedAt[st.si] = t;
        if (s.seconds && !d.endsAt && !d.closed) d.endsAt = t + s.seconds * 1000;     // quick round: the clock starts by itself
      }
      if (s.type === 'applause' && st.phase === 'go' && !d.endsAt) { d.endsAt = t + (s.seconds || 10) * 1000; d.taps = d.taps || {}; }
      if (s.type === 'tug' && st.phase === 'go' && !d.endsAt) { d.endsAt = t + (s.seconds || 20) * 1000; d.pull = d.pull || [0, 0]; }
      if (s.type === 'tug' && st.phase === 'teams') { d.team = d.team || {}; }
      if (s.type === 'timer' && st.phase === 'run' && !d.endsAt) d.endsAt = t + (s.seconds || 60) * 1000;
      if (st.phase === 'spotlight' && !R.spotlight) draw();
      if (R.cur > 0 && !R.startedAt) R.startedAt = t;
    }
    function open(si) {
      var d = data(si), st = step();
      if (st.si !== si || st.phase !== 'open' || d.closed) return false;
      return !(d.endsAt && now() > d.endsAt + GRACE);
    }

    // ---------- Audience ----------
    function join(id, name, look, o) {
      id = clean(id, 40); name = clean(name, MAX_NAME); o = o || {};
      if (!/^[a-z0-9]{6,40}$/i.test(id)) return { ok: false, error: 'id' };
      if (R.banned.has(id)) return { ok: false, error: 'removed' };
      var p = R.people.get(id), nameOk = name.length >= 2 && filter.ok(name);
      if (!nameOk && !p) return { ok: false, error: 'name' };
      if (!p) { p = { id: id, answers: {}, at: {}, joined: now(), opt: true }; R.people.set(id, p); }
      if (nameOk) { if (!p.hidden) p.name = name; else p.real = name; }
      p.look = look && typeof look === 'object' ? cleanLook(look) : (p.look || {});
      if (o.opt != null) p.opt = o.opt !== false;
      if (o.bot) p.bot = true;
      changed(); return { ok: true, nameOk: nameOk };
    }
    function cleanLook(l) { var o = {}; Object.keys(l).slice(0, 16).forEach(function (k) { if (/^[a-z]$/.test(k) && Number.isInteger(l[k]) && l[k] >= 0 && l[k] < 40) o[k] = l[k]; }); return o; }
    function person(id) { return R.people.get(id); }

    function answer(id, si, value) {
      var p = person(id), s = talk.slides[si];
      if (!p || !s || !VOTE[s.type] || !open(si)) return { ok: false, error: 'closed' };
      if (s.type === 'poll' || s.type === 'quiz') {
        var k = Number(value); if (!(Number.isInteger(k) && k >= 0 && k < (s.options || []).length)) return { ok: false };
        p.answers[si] = k;
      } else if (s.type === 'scale') {
        var min = s.min == null ? 0 : s.min, max = s.max == null ? 10 : s.max, v = Math.round(Number(value));
        if (!(v >= min && v <= max)) return { ok: false };
        p.answers[si] = v;
      } else if (s.type === 'estimate') {
        var x = Number(value);
        if (!isFinite(x) || Math.abs(x) > 1e12 || (s.min != null && x < s.min) || (s.max != null && x > s.max)) return { ok: false };
        p.answers[si] = Math.round(x * 1000) / 1000;
      }
      p.at[si] = now() - (R.openedAt[si] || now());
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
      var q = { id: 'q' + (d.items.length + 1) + Math.floor(rnd() * 1e4), text: text, by: id, name: s.anonymous ? '' : p.name, votes: {}, at: now() };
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
    // Private reflection: what people write stays on their phone. The room only learns that they are done.
    function done(id, si) {
      var p = person(id), s = talk.slides[si], d = data(si);
      if (!p || !s || s.type !== 'reflect' || step().si !== si) return { ok: false };
      d.done = d.done || {}; d.done[id] = 1; changed(); return { ok: true };
    }
    function emote(id, k) {
      var p = person(id), s = slideOf(), t = now();
      if (!p || !CALM[s.type] || t - (p.emoteAt || 0) < 2500) return { ok: false };
      p.emoteAt = t; R.emotes.push({ id: id, k: k === 'cheer' ? 'cheer' : 'wave', t: t });
      R.emotes = R.emotes.filter(function (e) { return t - e.t < 4000; }).slice(-60);
      changed(); return { ok: true };
    }
    function setOpt(id, on) { var p = person(id); if (!p) return { ok: false }; p.opt = !!on; changed(); return { ok: true }; }

    // ---------- Presenter ----------
    function go(i) { if (i < 0 || i >= steps.length || i === R.cur) return; R.cur = i; enter(); changed(); }
    function nextSlide() { var si = step().si, i = R.cur; while (i < steps.length - 1 && steps[i].si === si) i++; return i; }
    function cmd(c, arg) {
      var st = step(), s = slideOf(), d = data(st.si), p;
      if (c === 'next') go(R.cur + 1);
      else if (c === 'prev') go(R.cur - 1);
      else if (c === 'goto') go(Number(arg) || 0);
      else if (c === 'skip') go(nextSlide());
      else if (c === 'restart') { R.startedAt = 0; R.black = false; go(0); changed(); }
      else if (c === 'black') { R.black = !R.black; changed(); }
      else if (c === 'theme' && THEMES.indexOf(arg) >= 0) { R.theme = arg; changed(); }
      else if (c === 'sound') { R.sound = arg === 1 ? true : arg === 0 ? false : !R.sound; changed(); }
      else if (c === 'sndcat' && SOUNDS.indexOf(arg) >= 0) { R.sounds[arg] = R.sounds[arg] === false; changed(); }
      else if (c === 'sndstat' && ['ok', 'blocked', 'off'].indexOf(arg) >= 0) { R.snd = { s: arg, t: now() }; changed(); }
      else if (c === 'fx') { R.fx = arg === 1 ? true : arg === 0 ? false : !R.fx; changed(); }
      else if (c === 'names' && ['off', 'some', 'all'].indexOf(arg) >= 0) { R.names = arg; changed(); }
      else if (c === 'size') { R.size = arg === 0 ? 0 : Math.max(-3, Math.min(3, R.size + (Number(arg) > 0 ? 1 : -1))); changed(); }
      // Answer clock for polls, quizzes, scales and estimates
      else if (c === 'timer' && VOTE[s.type] && st.phase === 'open' && Number(arg) >= 5 && Number(arg) <= 600) { d.endsAt = now() + Number(arg) * 1000; d.closed = false; changed(); }
      else if (c === 'timerstop' && VOTE[s.type]) { d.endsAt = null; d.closed = false; changed(); }
      else if (c === 'close' && VOTE[s.type]) { d.endsAt = null; d.closed = true; changed(); }
      else if (c === 'draw') { draw(); changed(); }
      else if (c === 'undraw') { R.spotlight = null; changed(); }
      else if (c === 'pin') { d.pinned = d.pinned === arg ? null : arg; changed(); }
      else if (c === 'hideq' && Array.isArray(d.items)) { d.items = d.items.filter(function (q) { return q.id !== arg; }); changed(); }
      // People
      else if (c === 'kick' && (p = R.people.get(arg))) { R.banned.set(arg, { name: p.real || p.name, look: p.look }); R.people.delete(arg); R.online.delete(arg); if (R.forced === arg) R.forced = null; changed(); }
      else if (c === 'unban' && R.banned.has(arg)) { R.banned.delete(arg); changed(); }
      else if (c === 'hide' && (p = R.people.get(arg))) { if (p.hidden) { p.name = p.real || p.name; p.hidden = false; } else { p.real = p.name; p.name = null; p.hidden = true; } changed(); }
      else if (c === 'nodraw' && (p = R.people.get(arg))) { p.noDraw = !p.noDraw; if (p.noDraw && R.forced === arg) R.forced = null; changed(); }
      else if (c === 'force' && (p = R.people.get(arg))) { R.forced = R.forced === arg ? null : arg; p.noDraw = false; changed(); }
      else if (c === 'unforce') { R.forced = null; changed(); }
      else if (c === 'reset') { R.people.clear(); R.online.clear(); R.banned.clear(); R.forced = null; R.data = {}; R.openedAt = {}; R.spotlight = null; R.emotes = []; R.cur = 0; R.startedAt = 0; R.black = false; enter(); changed(); }
      else return false;
      return true;
    }

    // Spotlight: someone who got it right (quiz), came closest (estimate), took part (poll, scale) or clapped along.
    // Only people who allowed it. The presenter can line someone up in advance, it still looks like chance.
    function draw() {
      var st = step(), s = slideOf(), si = st.si, closest = s.type === 'estimate' ? estimateStats(si).closest : null;
      if (R.forced && R.people.has(R.forced)) { var f = R.people.get(R.forced); R.forced = null; R.spotlight = { id: f.id, name: f.name || '★', si: si, t: now() }; return; }
      function fits(p, strict) {
        if (p.opt === false || p.noDraw) return false;
        var a = p.answers[si];
        if (s.type === 'quiz') return strict ? a === s.correct : a != null;
        if (s.type === 'estimate') return strict ? !!closest.length && closest[0].id === p.id : a != null;
        if (VOTE[s.type]) return a != null;
        if (s.type === 'applause') return !!(data(si).taps || {})[p.id];
        if (s.type === 'tug') return !!(data(si).tp || {})[p.id];
        if (s.type === 'reflect') return !!(data(si).done || {})[p.id];
        return !strict;
      }
      var pool = [];
      [true, false].some(function (strict) {
        [true, false].some(function (onlineOnly) {
          R.people.forEach(function (p) { if ((!onlineOnly || !opts.onlineOnly || R.online.has(p.id) || p.bot) && fits(p, strict)) pool.push(p); });
          return pool.length;
        });
        return pool.length;
      });
      if (!pool.length) R.people.forEach(function (p) { if (p.opt !== false && !p.noDraw) pool.push(p); });
      var w = pool.length ? pool[Math.floor(rnd() * pool.length)] : null;
      R.spotlight = w ? { id: w.id, name: w.name || '★', si: si, t: now() } : { none: true, si: si, t: now() };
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
    function estimateStats(si) {
      var s = talk.slides[si], vals = [], truth = Number(s.answer);
      R.people.forEach(function (p) { if (p.answers[si] != null) vals.push({ id: p.id, name: p.name, v: p.answers[si], at: p.at[si] || 0 }); });
      var sorted = vals.map(function (x) { return x.v; }).sort(function (a, b) { return a - b; });
      var med = sorted.length ? (sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2) : null;
      var avg = sorted.length ? sorted.reduce(function (a, b) { return a + b; }, 0) / sorted.length : null;
      var closest = isFinite(truth) ? vals.slice().sort(function (a, b) { return Math.abs(a.v - truth) - Math.abs(b.v - truth) || a.at - b.at; }).slice(0, 3) : [];
      return { n: vals.length, median: med, avg: avg == null ? null : Math.round(avg * 100) / 100, min: sorted[0], max: sorted[sorted.length - 1], closest: closest };
    }
    function quizzes(scopeSi) {
      var list = [];
      talk.slides.forEach(function (s, si) {
        if (s.type !== 'quiz' || !R.openedAt[si]) return;
        if (scopeSi != null && (si > scopeSi || chapterAt(si) !== chapterAt(scopeSi))) return;
        list.push(si);
      });
      return list;
    }
    function ranking(scopeSi) {
      var asked = quizzes(scopeSi), list = [];
      R.people.forEach(function (p) {
        var score = 0, ms = 0;
        asked.forEach(function (si) { if (p.answers[si] === talk.slides[si].correct) { score++; ms += p.at[si] || 0; } });
        list.push({ id: p.id, name: p.name, look: p.look, score: score, ms: ms });
      });
      // Same score: the faster one wins
      list.sort(function (a, b) { return b.score - a.score || a.ms - b.ms || (a.name < b.name ? -1 : 1); });
      list.forEach(function (x, k) { x.place = k + 1; x.secs = Math.round(x.ms / 100) / 10; });
      return { of: asked.length, list: list };
    }
    var wordsMemo = {};
    function slideState(si, role) {
      var s = talk.slides[si], d = data(si), out = {}, past = step().phase !== 'open';
      if (VOTE[s.type]) { out.endsAt = d.endsAt || null; out.closed = !!d.closed || !!(d.endsAt && now() > d.endsAt); }
      if (s.type === 'poll' || s.type === 'quiz') out.tally = tally(si);
      if (s.type === 'scale') out.stats = scaleStats(si);
      if (s.type === 'estimate') { var es = estimateStats(si); out.stats = { n: es.n, median: past || role === 'remote' ? es.median : null, avg: past || role === 'remote' ? es.avg : null, min: past ? es.min : null, max: past ? es.max : null };
        if (past || role === 'remote') out.closest = es.closest.map(function (x) { return { id: x.id, name: x.name, v: x.v }; }); }
      if (s.type === 'applause') { var tot = 0, n = 0; Object.keys(d.taps || {}).forEach(function (k) { tot += d.taps[k]; n++; }); out.total = tot; out.n = n; out.endsAt = d.endsAt || null; }
      if (s.type === 'tug') { var c = [0, 0]; Object.keys(d.team || {}).forEach(function (k) { c[d.team[k]]++; }); out.size = c; out.pull = d.pull || [0, 0]; out.endsAt = d.endsAt || null; }
      if (s.type === 'qa') out.items = (d.items || []).map(function (q) { return { id: q.id, text: q.text, name: q.name, votes: Object.keys(q.votes).length }; })
        .sort(function (a, b) { return b.votes - a.votes || (a.id < b.id ? -1 : 1); }).slice(0, 30), out.pinned = d.pinned || null;
      if (s.type === 'words' && wordsMemo.v === R.version && wordsMemo.si === si) out.words = wordsMemo.list;
      else if (s.type === 'words') {
        // Same word in another spelling, ending or with a small typo counts together
        var groups = [], same = filter.same || function (a, b) { return a.toLowerCase() === b.toLowerCase(); };
        Object.keys(d.by || {}).forEach(function (k) { d.by[k].forEach(function (w) {
          var gr = null; for (var i = 0; i < groups.length && !gr; i++) if (same(groups[i].w, w)) gr = groups[i];
          if (gr) gr.n++; else groups.push({ w: w, n: 1 });
        }); });
        out.words = groups.sort(function (a, b) { return b.n - a.n; }).slice(0, 60);
        wordsMemo = { v: R.version, si: si, list: out.words };
      }
      if (s.type === 'reflect') out.done = Object.keys(d.done || {}).length;
      if (s.type === 'timer') out.endsAt = d.endsAt || null;
      return out;
    }
    // The solution of the current slide, once it is revealed (phones and the public stage never see it earlier)
    function solution(si, role) {
      var s = talk.slides[si], ph = step().phase;
      if (!(s.type === 'quiz' || s.type === 'estimate')) return null;
      if (role !== 'remote' && ph === 'open') return null;
      return { correct: s.correct, answer: s.answer, unit: s.unit, explain: s.explain || null };
    }
    // What everyone may see. Stage also gets the people (look, name, what they did on this slide).
    function snapshot(role) {
      var st = step(), s = slideOf(), si = st.si, d = data(si), t = now();
      var o = { v: R.version, cur: R.cur, n: steps.length, step: st, theme: R.theme, sound: R.sound, sounds: R.sounds, black: R.black,
        names: R.names, fx: R.fx, size: R.size, count: R.people.size, slide: si, live: slideState(si, role), key: solution(si, role),
        spotlight: R.spotlight, now: t, startedAt: R.startedAt,
        chapter: chapters.length ? { k: chapterAt(si), n: chapters.length, list: chapters.map(function (c) { return talk.slides[c].title || ''; }) } : null };
      if (s.type === 'leaderboard') {
        var r = ranking(s.scope === 'chapter' ? si : null);
        o.rank = { of: r.of, list: r.list.slice(0, role === 'phone' ? 2000 : 30).map(function (x) { return { id: x.id, name: x.name, look: role === 'phone' ? undefined : x.look, score: x.score, place: x.place, secs: x.secs }; }) };
      }
      if (role === 'stage' || role === 'remote') {
        o.emotes = R.emotes.filter(function (e) { return t - e.t < 4000; });
        o.people = [];
        var sc = {}; ranking().list.forEach(function (x) { sc[x.id] = x.score; });
        R.people.forEach(function (p) {
          var q = { id: p.id, name: p.name, look: p.look, a: VOTE[s.type] ? p.answers[si] : undefined, team: d.team ? d.team[p.id] : undefined,
            taps: (d.taps || {})[p.id] || (d.tp || {})[p.id] || 0, done: (d.done || {})[p.id] ? 1 : 0, w: d.by && d.by[p.id] ? 1 : 0, score: sc[p.id] || 0 };
          if (role === 'remote') { q.on = R.online.has(p.id) || !!p.bot; q.bot = !!p.bot; q.hidden = !!p.hidden; q.real = p.real || null; q.noDraw = !!p.noDraw; q.opt = p.opt !== false; q.forced = R.forced === p.id; q.joined = p.joined; }
          o.people.push(q);
        });
      }
      if (role === 'remote') {
        o.banned = []; R.banned.forEach(function (b, id) { o.banned.push({ id: id, name: b.name, look: b.look }); });
        o.forced = R.forced; o.snd = R.snd && t - R.snd.t < 40000 ? R.snd.s : null;
        var on = 0; R.people.forEach(function (p) { if (R.online.has(p.id) || p.bot) on++; }); o.online = on;
      }
      return o;
    }

    // ---------- Save and restore (the server keeps the room across restarts) ----------
    function save() {
      var people = []; R.people.forEach(function (p) { people.push(p); });
      var banned = []; R.banned.forEach(function (b, id) { banned.push([id, b]); });
      return { shape: shape(talk), cur: R.cur, theme: R.theme, sound: R.sound, sounds: R.sounds, black: R.black, names: R.names, fx: R.fx, size: R.size,
        startedAt: R.startedAt, people: people.filter(function (p) { return !p.bot; }), banned: banned, forced: R.forced, data: R.data, openedAt: R.openedAt };
    }
    function load(j) {
      if (!j || typeof j !== 'object') return false;
      ['theme', 'sound', 'sounds', 'names', 'fx', 'size'].forEach(function (k) { if (j[k] != null) R[k] = j[k]; });
      (j.people || []).forEach(function (p) { if (p && /^[a-z0-9]{6,40}$/i.test(p.id)) R.people.set(p.id, p); });
      (j.banned || []).forEach(function (b) { if (Array.isArray(b)) R.banned.set(b[0], b[1]); });
      if (j.shape === shape(talk) && j.cur >= 0 && j.cur < steps.length) {
        R.cur = j.cur; R.black = !!j.black; R.startedAt = j.startedAt || 0; R.data = j.data || {}; R.openedAt = j.openedAt || {};
        R.forced = R.people.has(j.forced) ? j.forced : null;
      } else R.people.forEach(function (p) { p.answers = {}; p.at = {}; });   // the talk changed: keep the people, not the answers
      enter(); changed(); return true;
    }

    enter();
    return { R: R, steps: steps, join: join, answer: answer, tap: tap, pickTeam: pickTeam, ask: ask, upvote: upvote, words: words,
      done: done, emote: emote, setOpt: setOpt, cmd: cmd, snapshot: snapshot, ranking: ranking, person: person, save: save, load: load,
      setOnline: function (id, on) { if (on) R.online.add(id); else R.online.delete(id); },
      onChange: function (fn) { listeners.push(fn); } };
  }

  var api = { createRoom: createRoom, buildSteps: buildSteps, publicTalk: publicTalk, shape: shape, PHASES: PHASES, VOTE: VOTE, CALM: CALM, THEMES: THEMES, SOUNDS: SOUNDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else g.MeydanCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
