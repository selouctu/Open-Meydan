/* Open Meydan stage: the big screen. Shows slides, the crowd of avatars and every interaction live. */
(function () {
  'use strict';
  var W = 1600, H = 900;
  var KEY = decodeURIComponent((location.hash.match(/k=([^&]+)/) || [])[1] || '');
  var LIVE = /^\/live/.test(location.pathname) || /[?&]live/.test(location.search);   // public view: follows the stage, never steers
  var PREVIEW = /[?&]preview/.test(location.search);                                    // small copy inside the prompter
  var link = new MeydanLink({ key: KEY }), control = false;
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('cv'), slideBox = $('slide'), crowd = $('crowd');
  var talk, T, S = null, theme = null, cur = { si: -1, phase: '', frag: -1, step: -1 }, mod = null, clockOff = 0;
  if (link.demo) document.body.classList.add('local');
  if (/embed/.test(location.search)) document.body.classList.add('embed');
  if (LIVE) document.body.classList.add('live');
  if (PREVIEW) document.body.classList.add('preview');

  // ---------- helpers ----------
  function el(tag, cls, text, parent) {
    var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e;
  }
  function pos(e, x, y, w, h) { if (x != null) e.style.left = x + 'px'; if (y != null) e.style.top = y + 'px'; if (w != null) e.style.width = w + 'px'; if (h != null) e.style.height = h + 'px'; }
  function now() { return Date.now() + clockOff; }
  var CAT = { slide: 'slide', frag: 'slide', open: 'vote', reveal: 'vote', join: 'crowd', clap: 'crowd', tick: 'timer', last: 'timer', end: 'timer', go: 'timer',
    roll: 'spotlight', win: 'celebrate', fanfare: 'celebrate', level: 'slide' };
  function sfx(n) { if (S && S.sound && !PREVIEW && (S.sounds || {})[CAT[n]] !== false) MeydanSfx.play(n); }
  function fx() { return !S || S.fx !== false; }
  function fit() {
    var s = Math.min(innerWidth / W, innerHeight / H);
    cv.style.transform = 'translate(' + (innerWidth - W * s) / 2 + 'px,' + (innerHeight - H * s) / 2 + 'px) scale(' + s + ')';
  }
  addEventListener('resize', fit); fit();
  function qrSvg(url) {
    try { var q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch (e) { return ''; }
  }
  function joinUrl() { return (talk && talk.joinUrl) || (location.origin + '/'); }
  function bare(u) { return String(u).replace(/^https?:\/\//, '').replace(/\/$/, ''); }
  function confetti(n) {
    if (!fx()) return;
    var fxb = $('fx'), cols = ['--c0', '--c1', '--c2', '--c3', '--c4', '--c5'];
    for (var i = 0; i < (n || 90); i++) {
      var c = el('i', 'cf', null, fxb);
      c.style.left = (Math.random() * W) + 'px'; c.style.background = 'var(' + cols[i % 6] + ')';
      c.style.animationDelay = (Math.random() * 0.8) + 's'; c.style.animationDuration = (2 + Math.random() * 1.6) + 's';
      setTimeout(function (x) { return function () { x.remove(); }; }(c), 4600);
    }
  }

  // ---------- crowd ----------
  var mates = new Map(), lastTaps = {}, cheerUntil = {};
  function inner(p) {
    return '<div class="fg" data-state="idle"' + (p.score >= 3 ? ' data-lv="' + Math.min(6, p.score) + '"' : '') + '>' + Figur.svg(p.look) + '</div>';
  }
  function mate(p) {
    var m = mates.get(p.id);
    if (!m) {
      var e = el('div', 'mate new', null, crowd);
      m = { el: e, id: p.id, x: Math.random() < 0.5 ? -60 : W + 60, y: 880, s: 0.8, st: '', look: '', name: '' };
      e.style.transform = 'translate(' + (m.x - 24) + 'px,' + (m.y - 80) + 'px) scale(.8)';
      e.style.setProperty('--d', (-Math.random() * 2).toFixed(2) + 's');
      mates.set(p.id, m);
      requestAnimationFrame(function () { e.classList.remove('new'); });
      if (cur.step >= 0) sfxJoin();
    }
    var lk = JSON.stringify(p.look || {}) + '|' + Math.min(6, p.score || 0);
    if (lk !== m.look || p.name !== m.name || m.theme !== theme) {
      m.look = lk; m.name = p.name; m.theme = theme;
      m.el.innerHTML = inner(p); if (p.name) el('span', 'nm', p.name, m.el);
      m.st = ''; m.you = false; m.rw = -1;
    }
    return m;
  }
  var joinT = 0;
  function sfxJoin() { var t = Date.now(); if (t - joinT > 140) { joinT = t; sfx('join'); } }
  function setState(m, st) {
    if (m.st === st) return; m.st = st;
    var f = m.el.firstChild; if (f && f.classList && f.classList.contains('fg')) f.setAttribute('data-state', st);
    m.el.classList.toggle('walk', st === 'walk'); m.el.classList.toggle('cheer', st === 'cheer'); m.el.classList.toggle('think', st === 'think');
  }
  // Pack n figures into a box, bottom row first, as big as fits.
  function pack(n, x0, x1, yb, yt, maxS) {
    var out = [], s = maxS || 1, cols, rows, rowH, w;
    for (; s > 0.28; s -= 0.04) {
      w = 46 * s; rowH = 80 * s * 0.62; cols = Math.max(1, Math.floor((x1 - x0) / w)); rows = Math.max(1, Math.floor((yb - yt) / rowH) + 1);
      if (cols * rows >= n) break;
    }
    w = 46 * s; rowH = 80 * s * 0.62; cols = Math.max(1, Math.floor((x1 - x0) / w));
    for (var i = 0; i < n; i++) {
      var r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols), c = i % cols;
      var x = (x0 + x1) / 2 + (c - (inRow - 1) / 2) * w + ((r % 2) ? w * 0.25 : 0);
      out.push({ x: x, y: yb - r * rowH, s: s, r: r });
    }
    return out;
  }
  function strip(list, o, map, extra) {
    o = o || {};
    var ps = pack(list.length, o.x0 || 70, o.x1 || 1530, o.yb || 884, o.yt || 760, o.max || 1);
    list.forEach(function (p, i) { map[p.id] = Object.assign({ x: ps[i].x, y: ps[i].y, s: ps[i].s, r: ps[i].r }, extra || {}); });
  }
  var MAXV = 360, waveUntil = {}, seenEmote = {};
  function grow() { return Math.pow(1.18, (S && S.size) || 0); }
  function placeCrowd() {
    if (!S || !S.people) return;
    var people = S.people.slice(0, MAXV), map = {}, G = grow();
    if (mod && mod.place) mod.place(people, map); else strip(people, { yt: 780 }, map);
    var sp = S.spotlight && !S.spotlight.none && spotShown ? S.spotlight.id : null;
    var seen = {}, many = people.length > 34, t = Date.now(), calm = MeydanCore_CALM[talk.slides[S.slide].type], showRw = calm && people.length <= 80;
    people.forEach(function (p) {
      var m = mate(p), q = map[p.id] || { x: -80, y: 880, s: 0.6, hidden: true };
      seen[p.id] = 1;
      if (sp === p.id) q = { x: 800, y: 830, s: 3.4, st: 'cheer', star: true };
      else if (G !== 1 && !q.hidden) q = Object.assign({}, q, { s: Math.min(2.4, q.s * G) });
      var moved = Math.abs(q.x - m.x) > 3 || Math.abs(q.y - m.y) > 3 || Math.abs(q.s - m.s) > 0.02;
      if (moved) {
        m.x = q.x; m.y = q.y; m.s = q.s;
        m.el.style.transform = 'translate(' + (q.x - 24).toFixed(1) + 'px,' + (q.y - 80).toFixed(1) + 'px) scale(' + q.s.toFixed(3) + ')';
        m.el.style.zIndex = q.star ? 900 : Math.round(q.y);
        m.el.style.setProperty('--inv', Math.min(2.6, 1 / Math.max(0.3, q.s)).toFixed(2));
        m.walkUntil = t + 900;
      }
      var st = q.st || 'idle';
      if (waveUntil[p.id] > t) st = 'wave';
      if (cheerUntil[p.id] > t) st = 'cheer';
      if (m.walkUntil > t && !q.star) st = 'walk';
      setState(m, st);
      m.el.classList.toggle('dim', !!q.dim); m.el.classList.toggle('gone', !!q.hidden);
      var rw = showRw && !q.star ? Math.min(6, p.score || 0) : 0;
      if (rw !== m.rw) { m.rw = rw; var old = m.el.querySelector('.rw'); if (old) old.remove(); if (rw) m.el.insertAdjacentHTML('afterbegin', Figur.reward(rw)); }
      var you = link.demo && link.meId() === p.id;
      if (you !== !!m.you) { m.you = you; m.el.classList.toggle('you', you); var tg = m.el.querySelector('.youtag'); if (you && !tg) el('b', 'youtag', T('you'), m.el); if (!you && tg) tg.remove(); }
      var named = S.names === 'off' ? false : S.names === 'all' ? !q.noname && !q.hidden : (!!q.named || (!many && q.s > 0.55 && !q.r));
      m.el.classList.toggle('named', !q.star && !q.noname && named); m.el.classList.toggle('star', !!q.star);
    });
    mates.forEach(function (m, id) { if (!seen[id]) { m.el.remove(); mates.delete(id); } });
    var more = $('more'); if (S.people.length > MAXV) { if (!more) { more = el('div', 'more', null, crowd); more.id = 'more'; pos(more, 1450, 850); } more.textContent = '+' + (S.people.length - MAXV); } else if (more) more.remove();
  }
  setInterval(function () { if (S) placeCrowd(); }, 400);

  var MeydanCore_CALM = { title: 1, text: 1, image: 1, chapter: 1, end: 1, leaderboard: 1, timer: 1 };
  function countUp(node, to, ms, fmt) {
    if (!fx()) { node.textContent = fmt(to); return; }
    var t0 = Date.now(), from = 0;
    (function step() { var k = Math.min(1, (Date.now() - t0) / ms), e = 1 - Math.pow(1 - k, 3); node.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); })();
  }
  function num(v, dec) { return v == null ? '–' : Number(v).toLocaleString(talk.lang === 'tr' ? 'tr-TR' : talk.lang === 'de' ? 'de-DE' : 'en-GB', { maximumFractionDigits: dec == null ? 2 : dec }); }
  // Answer clock and "closed" sign in the corner of every vote
  function voteClock(st) {
    var L = st.live || {}, c = slideBox.querySelector('.vclock');
    if (!L.endsAt && !L.closed) { if (c) c.remove(); return; }
    if (!c) c = el('div', 'vclock', '', slideBox);
    var left = L.endsAt ? Math.max(0, Math.ceil((L.endsAt - now()) / 1000)) : 0;
    c.textContent = L.closed || !left ? T('timeUp') : '⏱ ' + left;
    c.classList.toggle('low', !L.closed && left > 0 && left <= 5); c.classList.toggle('shut', !!L.closed || !left);
    if (left !== voteClock.last && left > 0 && left <= 5 && cur.phase === 'open') sfx(left === 1 ? 'last' : 'tick');
    if (left === 0 && voteClock.last > 0) sfx('end');
    voteClock.last = left;
  }

  // ---------- slide types ----------
  function head(box, s, stateText) {
    var h = el('div', 'qhead', null, box), l = el('div', null, null, h);
    if (s.eyebrow) el('div', 'eyebrow', s.eyebrow, l);
    el('h2', null, s.question || s.title || '', l);
    var st = el('div', 'state', stateText || '', h); return st;
  }
  function optColor(k) { return 'var(--c' + (k % 6) + ')'; }
  function undecided(people, key, map) { strip(people.filter(function (p) { return p[key] == null; }), { yb: 888, yt: 846, max: 0.48 }, map, { st: 'think', dim: true }); }

  var TYPES = {
    title: {
      build: function (s, box) {
        var g = el('div', 'sl t-title', null, box), l = el('div', null, null, g);
        if (s.eyebrow) el('div', 'eyebrow', s.eyebrow, l);
        el('h1', null, s.title || talk.title || 'Open Meydan', l);
        if (s.subtitle) el('div', 'sub', s.subtitle, l);
        if (s.speaker || talk.speaker) el('div', 'who', s.speaker || talk.speaker, l);
        var j = el('div', 'bigjoin', null, g);
        if (link.demo) { j.classList.add('demojoin'); el('b', null, '→', j); el('div', null, T('demoJoin'), j); }
        else { var q = el('div', 'q', null, j); q.innerHTML = qrSvg(joinUrl()); el('b', null, bare(joinUrl()), j); el('span', null, T('join'), j); }
        document.body.classList.add('hide-hud');
      },
      place: function (people, map) { strip(people, { yt: 730 }, map); }
    },
    text: {
      build: function (s, box) {
        var g = el('div', 'sl', null, box);
        if (s.eyebrow) el('div', 'eyebrow', s.eyebrow, g);
        el('h2', null, s.title || '', g);
        if (s.subtitle) el('div', 'sub', s.subtitle, g);
        var ul = el('ul', 'points', null, g); (s.points || []).forEach(function (p) { el('li', null, p, ul); });
        this.ul = ul;
      },
      frag: function (f) { var li = this.ul.children; for (var i = 0; i < li.length; i++) li[i].classList.toggle('on', i < f); },
      place: function (people, map) { strip(people, { yt: 810 }, map); }
    },
    image: {
      build: function (s, box) {
        var g = el('div', 'sl t-image', null, box), img = el('img', null, null, g);
        img.src = link.asset(s.src); img.alt = s.alt || s.caption || '';
        if (s.caption) el('div', 'cap', s.caption, g);
      },
      place: function (people, map) { strip(people, { yt: 840, max: 0.7 }, map); }
    },
    end: {
      build: function (s, box) {
        var g = el('div', 'sl t-end', null, box);
        if (s.eyebrow) el('div', 'eyebrow', s.eyebrow, g);
        el('h1', null, s.title || T('thanks'), g);
        if (s.subtitle) el('div', 'sub', s.subtitle, g).style.margin = '24px auto 0';
        if (s.link) el('div', 'link', bare(s.link), g);
        setTimeout(function () { confetti(120); sfx('fanfare'); }, 400);
      },
      place: function (people, map) { strip(people, { yt: 700 }, map, { st: 'cheer' }); }
    },

    // Poll and quiz: each answer is a column, people walk under the option they picked.
    poll: {
      build: function (s, box) {
        var g = el('div', 'sl', null, box); this.st = head(g, s, T('vote'));
        var n = (s.options || []).length, gap = 24, cw = (1440 - gap * (n - 1)) / n; this.cw = cw; this.cards = []; this.cols = [];
        var self = this;
        (s.options || []).forEach(function (o, k) {
          var x = 80 + k * (cw + gap), col = el('div', 'col', null, box);
          col.style.setProperty('--oc', optColor(k)); pos(col, x + 6, null, cw - 12); self.cols.push(col);
          var c = el('div', 'opt', null, box); c.style.setProperty('--oc', optColor(k)); c.setAttribute('data-k', k % 6); pos(c, x, null, cw);
          el('div', 'k', String.fromCharCode(65 + k), c); el('div', 'l', o, c); self.cards.push({ el: c, pc: el('div', 'pc', '', c), x: x });
        });
        this.box = box;
      },
      phase: function (ph, s) {
        var rev = ph !== 'open'; slideBox.classList.toggle('reveal', rev);
        var self = this, K = S.key || {};
        if (s.type === 'quiz' && rev && K.correct != null) {
          this.cards.forEach(function (c, k) { c.el.classList.toggle('right', k === K.correct); c.el.classList.toggle('wrong', k !== K.correct); self.cols[k].classList.toggle('right', k === K.correct); });
          if (K.explain && !this.ex) this.ex = el('div', 'explain', K.explain, this.box);
        }
      },
      live: function (st, s) {
        var t = st.live.tally || [], tot = t.reduce(function (a, b) { return a + b; }, 0), self = this;
        if (s.type === 'quiz' && st.key && st.key.correct != null && !this.keyed) { this.keyed = 1; this.phase(cur.phase, s); }
        this.st.innerHTML = ''; el('b', null, String(tot), this.st); this.st.appendChild(document.createTextNode(' / ' + st.count));
        voteClock(st);
        t.forEach(function (v, k) {
          var pc = tot ? Math.round(v / tot * 100) : 0;
          self.cards[k].pc.textContent = pc + '%'; self.cols[k].style.height = (tot ? (v / tot) * 470 : 0) + 'px';
        });
      },
      place: function (people, map) {
        var s = talk.slides[S.slide], self = this, rev = cur.phase !== 'open', by = {}, K = S.key || {};
        people.forEach(function (p) { if (p.a != null) (by[p.a] = by[p.a] || []).push(p); });
        (s.options || []).forEach(function (o, k) {
          var list = by[k] || [], ps = pack(list.length, self.cards[k].x + 10, self.cards[k].x + self.cw - 10, 812, 350, 1);
          list.forEach(function (p, i) {
            var right = s.type === 'quiz' && rev && k === K.correct, wrong = s.type === 'quiz' && rev && K.correct != null && k !== K.correct;
            map[p.id] = { x: ps[i].x, y: ps[i].y, s: ps[i].s, r: ps[i].r, st: right ? 'cheer' : 'idle', dim: wrong };
          });
        });
        undecided(people, 'a', map);
      }
    },

    // Scale: everyone stands on a line above their number. Reveal drops the average.
    scale: {
      build: function (s, box) {
        var g = el('div', 'sl', null, box); this.st = head(g, s, T('vote'));
        var min = s.min == null ? 0 : s.min, max = s.max == null ? 10 : s.max, self = this;
        this.min = min; this.max = max; this.xOf = function (v) { return 160 + (v - min) / Math.max(1, max - min) * 1280; };
        el('div', 'axis', null, box);
        var every = max - min > 12 ? Math.ceil((max - min) / 10) : 1;
        for (var v = min; v <= max; v += every) { var tk = el('div', 'tick', String(v), box); pos(tk, self.xOf(v)); }
        var lb = s.labels || [];
        if (lb[0]) { var a = el('div', 'ends', lb[0], box); pos(a, 160); }
        if (lb[1]) { var b = el('div', 'ends', lb[1], box); b.style.right = '160px'; }
        this.mean = el('div', 'mean', null, box); el('i', null, null, this.mean); this.mb = el('b', null, '', this.mean);
      },
      phase: function (ph) { slideBox.classList.toggle('reveal', ph !== 'open'); },
      live: function (st) {
        var sts = st.live.stats || {};
        this.st.innerHTML = ''; el('b', null, String(sts.n || 0), this.st); this.st.appendChild(document.createTextNode(' / ' + st.count));
        voteClock(st);
        if (sts.avg != null) { pos(this.mean, this.xOf(sts.avg)); this.mb.textContent = T('avg') + ' ' + String(sts.avg).replace('.', talk.lang === 'de' ? ',' : '.'); }
      },
      place: function (people, map) {
        var by = {}, self = this, cw = 1280 / Math.max(1, this.max - this.min);
        people.forEach(function (p) { if (p.a != null) (by[p.a] = by[p.a] || []).push(p); });
        Object.keys(by).forEach(function (v) {
          var x = self.xOf(Number(v)), ps = pack(by[v].length, x - cw * 0.48, x + cw * 0.48, 712, 230, 1);
          by[v].forEach(function (p, i) { map[p.id] = { x: ps[i].x, y: ps[i].y, s: ps[i].s, r: ps[i].r }; });
        });
        undecided(people, 'a', map);
      }
    },

    // Applause meter: everyone taps, the meter shows how loud the room is right now.
    applause: {
      build: function (s, box) {
        var g = el('div', 'sl', null, box); if (s.eyebrow) el('div', 'eyebrow', s.eyebrow, g); el('h2', null, s.title || s.question || '', g);
        this.lv = el('div', 'level', '', box);
        var m = el('div', 'meter', null, box); this.fill = el('i', null, null, m);
        var l = el('div', 'meter-l', null, box); for (var i = 0; i < 5; i++) el('span', null, T('lv' + i), l);
        this.big = el('div', 'big', '', box); this.hist = []; this.peak = 0; this.secs = s.seconds || 10;
      },
      phase: function (ph) {
        this.ph = ph;
        if (ph === 'ready') { this.big.innerHTML = ''; this.big.appendChild(document.createTextNode(String(this.secs))); el('small', null, T('ready') + ' ' + T('seconds'), this.big); }
        if (ph === 'go') sfx('go');
        if (ph === 'result') { sfx('win'); if (this.peak > 0.45) confetti(110); }
      },
      live: function (st) {
        var L = st.live, t = Date.now(), total = L.total || 0;
        this.hist.push([t, total]); while (this.hist.length > 2 && t - this.hist[0][0] > 1500) this.hist.shift();
        var dt = Math.max(0.5, (t - this.hist[0][0]) / 1000), rate = (total - this.hist[0][1]) / dt;
        var f = Math.min(1, rate / Math.max(3, st.count * 4));
        if (this.ph === 'go') this.peak = Math.max(this.peak, f);
        var show = this.ph === 'result' ? this.peak : f;
        this.fill.style.width = (show * 100).toFixed(1) + '%';
        this.lv.textContent = this.ph === 'ready' ? T('ready') : (show > 0.02 ? (this.ph === 'result' ? T('peak') + ': ' : '') + T('lv' + Math.min(4, Math.floor(show * 5))) : (this.ph === 'go' ? T('tapNow') : ''));
        if (this.ph !== 'ready') {
          if (String(total) !== this.lastTotal) { this.lastTotal = String(total); this.big.classList.remove('pulse'); void this.big.offsetWidth; this.big.classList.add('pulse'); if (this.ph === 'go' && total) sfx('clap'); }
          this.big.innerHTML = ''; this.big.appendChild(document.createTextNode(String(total)));
          var left = L.endsAt ? Math.max(0, Math.ceil((L.endsAt - now()) / 1000)) : 0;
          el('small', null, this.ph === 'go' && left > 0 ? left + ' ' + T('seconds') : T('taps'), this.big);
        }
      },
      place: function (people, map) { strip(people, { yt: 760 }, map); }
    },

    // Tug of war: pick a side, then tap to pull the rope.
    tug: {
      build: function (s, box) {
        var g = el('div', 'sl', null, box); if (s.eyebrow) el('div', 'eyebrow', s.eyebrow, g); el('h2', null, s.question || s.title || '', g);
        var names = s.teams || ['A', 'B'], self = this; this.tm = [];
        [0, 1].forEach(function (k) {
          var t = el('div', 'team', null, box); pos(t, k ? 1000 : 80); t.style.setProperty('--tc', optColor(k));
          self.tm.push({ el: t, b: el('b', null, names[k], t), n: el('span', null, '', t) });
        });
        this.rope = el('div', 'rope', null, box); el('i', null, null, this.rope); el('em', null, null, this.rope);
        el('div', 'mid', null, box); this.win = el('div', 'winner', '', box); this.off = 0; this.names = names;
      },
      phase: function (ph) {
        this.ph = ph; this.rope.style.opacity = ph === 'teams' ? 0.25 : 1;
        if (ph === 'go') sfx('go');
        if (ph === 'result') sfx('win');
      },
      live: function (st) {
        var L = st.live, p = L.pull || [0, 0], sz = L.size || [0, 0], self = this;
        var off = Math.max(-1, Math.min(1, (p[1] - p[0]) / (p[0] + p[1] + 30))) * 330; this.off = off;
        this.rope.style.transform = 'translateX(' + off.toFixed(1) + 'px)';
        var left = L.endsAt ? Math.max(0, Math.ceil((L.endsAt - now()) / 1000)) : 0;
        [0, 1].forEach(function (k) {
          self.tm[k].n.textContent = sz[k] + ' ' + T('joined') + (self.ph !== 'teams' ? '  |  ' + p[k] + ' ' + T('pulls') : '');
          self.tm[k].el.classList.toggle('win', self.ph === 'result' && p[k] > p[1 - k]);
        });
        var w = p[0] === p[1] ? -1 : (p[0] > p[1] ? 0 : 1);
        this.win.classList.toggle('on', this.ph === 'result');
        this.win.textContent = this.ph === 'result' ? (w < 0 ? '=' : this.names[w] + ' ' + T('wins')) : '';
        if (this.ph === 'result' && w >= 0) this.win.style.color = optColor(w);
        if (this.ph === 'go' && left === 0) this.win.classList.add('on'), this.win.textContent = T('ended');
        if (this.ph === 'result' && !this.done && w >= 0) { this.done = true; confetti(100); }
      },
      place: function (people, map) {
        var self = this, A = [], B = [], none = [];
        people.forEach(function (p) { if (p.team === 0) A.push(p); else if (p.team === 1) B.push(p); else none.push(p); });
        var L = S.live, p = L.pull || [0, 0], w = p[0] === p[1] ? -1 : (p[0] > p[1] ? 0 : 1);
        if (this.ph === 'teams') {
          var pa = pack(A.length, 110, 650, 812, 380, 1), pb = pack(B.length, 950, 1490, 812, 380, 1);
          A.forEach(function (x, i) { map[x.id] = pa[i]; }); B.forEach(function (x, i) { map[x.id] = pb[i]; });
          strip(none, { x0: 600, x1: 1000, yb: 888, yt: 840, max: 0.5 }, map, { st: 'think', dim: true });
          return;
        }
        // On the rope: one line per side, extra rows stand behind
        function line(list, dir, team) {
          var per = 22, s = list.length > 44 ? 0.62 : list.length > 22 ? 0.78 : 0.95;
          list.forEach(function (x, i) {
            var r = Math.floor(i / per), c = i % per;
            map[x.id] = { x: 800 + dir * (70 + c * 34 * s + r * 12) + self.off, y: 662 - r * 26, s: s - r * 0.06,
              st: self.ph === 'result' ? (w === team ? 'cheer' : 'idle') : (x.taps ? 'walk' : 'idle'), dim: self.ph === 'result' && w >= 0 && w !== team, noname: true };
          });
        }
        line(A, -1, 0); line(B, 1, 1);
        strip(none, { x0: 600, x1: 1000, yb: 888, yt: 846, max: 0.45 }, map, { dim: true });
      }
    },

    // Questions to the speaker, sorted by votes. The speaker pins one from the remote.
    qa: {
      build: function (s, box) {
        var g = el('div', 'sl', null, box); this.st = head(g, s, T('ask'));
        this.pin = el('div', 'qa-pin', null, box); this.pin.hidden = true;
        this.list = el('div', 'qa-list', null, box); this.empty = el('div', 'empty', T('noQuestions'), box);
      },
      live: function (st) {
        var L = st.live, items = L.items || [], pin = items.find(function (q) { return q.id === L.pinned; });
        slideBox.classList.toggle('has-pin', !!pin); this.pin.hidden = !pin; this.empty.hidden = !!items.length;
        if (pin) { this.pin.textContent = pin.text; el('small', null, pin.name + '  |  ' + pin.votes + ' ' + T('votes'), this.pin); }
        var show = items.filter(function (q) { return q !== pin; }).slice(0, pin ? 4 : 8), key = JSON.stringify(show) + (pin ? pin.id : '');
        if (key === this.key) return; this.key = key;
        var self = this, seen = this.seen || (this.seen = {}); this.list.innerHTML = '';
        show.forEach(function (q) {
          var d = el('div', 'qa-i' + (seen[q.id] ? '' : ' fresh'), null, self.list), b = el('b', null, String(q.votes), d); el('small', null, T('votes'), b);
          d.appendChild(document.createTextNode(q.text)); el('span', null, q.name, d); seen[q.id] = 1;
        });
      },
      place: function (people, map) { strip(people, { yt: 820, max: 0.8 }, map); }
    },

    // Word cloud: three words each, the most common grow.
    words: {
      build: function (s, box) {
        var g = el('div', 'sl', null, box); this.st = head(g, s, '');
        this.cloud = el('div', 'cloud', null, box); this.empty = el('div', 'empty', T('words'), box); this.ws = {};
      },
      live: function (st) {
        var list = st.live.words || [], self = this, max = list.length ? list[0].n : 1, placed = [], keep = {};
        this.empty.hidden = !!list.length;
        list.forEach(function (w, i) {
          var fs0 = Math.round(28 + 72 * Math.sqrt(w.n / max)), key = w.w.toLowerCase(), fs = fs0, spot = null;
          // Measure the real word in the real font (a canvas guess was too small for the pixel font, so words overlapped).
          // No room left: try the word a bit smaller before leaving it out.
          var pr = self.probe || (self.probe = el('span', 'w probe', '', self.cloud)); pr.textContent = w.w;
          [1, 0.8, 0.64].some(function (k) {
            fs = Math.max(22, Math.round(fs0 * k)); pr.style.fontSize = fs + 'px';
            var bw = pr.offsetWidth + 22, bh = pr.offsetHeight + 8;
            for (var a = 0; a < 1400 && !spot; a++) {
              var ang = a * 0.37, rr = a * 1.2, x = 720 + Math.cos(ang) * rr * 1.8, y = 280 + Math.sin(ang) * rr * 0.9;
              if (x - bw / 2 < 0 || x + bw / 2 > 1440 || y - bh / 2 < 0 || y + bh / 2 > 560) continue;
              var hit = placed.some(function (b) { return Math.abs(b.x - x) * 2 < b.w + bw && Math.abs(b.y - y) * 2 < b.h + bh; });
              if (!hit) spot = { x: x, y: y, w: bw, h: bh };
            }
            return !!spot;
          });
          if (!spot) return; placed.push(spot); keep[key] = 1;
          var e = self.ws[key]; if (!e) { e = self.ws[key] = el('div', 'w', w.w, self.cloud); e.style.color = optColor(i); if (cur.step >= 0) sfx('frag'); }
          e.style.fontSize = fs + 'px'; pos(e, spot.x, spot.y);
        });
        Object.keys(this.ws).forEach(function (k) { if (!keep[k]) { self.ws[k].remove(); delete self.ws[k]; } });
        this.st.textContent = '';
      },
      place: function (people, map) { strip(people, { yt: 830, max: 0.75 }, map); }
    },

    timer: {
      build: function (s, box) {
        var g = el('div', 'sl', null, box); if (s.eyebrow) el('div', 'eyebrow', s.eyebrow, g); el('h2', null, s.title || '', g);
        var r = el('div', 'ring', null, box); this.ring = r;
        r.innerHTML = '<svg viewBox="0 0 200 200"><circle class="bgc" cx="100" cy="100" r="88"/><circle class="fgc" cx="100" cy="100" r="88" stroke-dasharray="553" stroke-dashoffset="0"/></svg>';
        this.num = el('div', 'num', '', r); this.fg = r.querySelector('.fgc'); this.secs = s.seconds || 60; this.last = null;
      },
      phase: function (ph) { this.ph = ph; if (ph === 'run') sfx('go'); },
      tick: function () {
        var L = S.live, total = this.secs, left = this.ph === 'run' && L.endsAt ? Math.max(0, (L.endsAt - now()) / 1000) : total;
        var sec = Math.ceil(left), mm = Math.floor(sec / 60), ss = sec % 60;
        this.num.textContent = total >= 60 ? mm + ':' + (ss < 10 ? '0' : '') + ss : String(sec);
        this.fg.setAttribute('stroke-dashoffset', String(553 * (1 - left / total)));
        this.ring.classList.toggle('low', this.ph === 'run' && sec <= 5);
        if (this.ph === 'run' && sec !== this.last) { if (sec <= 5 && sec > 0) sfx(sec === 1 ? 'last' : 'tick'); if (sec === 0 && this.last != null) sfx('end'); this.last = sec; }
      },
      place: function (people, map) { strip(people, { yt: 800, max: 0.8 }, map); }
    },

    // Chapter: the talk as a game. Every chapter is a level on a map, the crowd walks along.
    chapter: {
      build: function (s, box) {
        var C = S.chapter || { k: 0, n: 1, list: [s.title] }, g = el('div', 'sl t-chapter', null, box);
        el('div', 'eyebrow', s.eyebrow || (T('level') + ' ' + (C.k + 1) + ' / ' + C.n), g);
        el('h1', null, s.title || '', g); if (s.subtitle) el('div', 'sub', s.subtitle, g);
        var map = el('div', 'lvmap', null, box), n = C.list.length, x0 = 140, x1 = 1460, y = 560;
        var path = el('div', 'lvpath', null, map); pos(path, x0, y - 4, x1 - x0, 8);
        var done = el('div', 'lvdone', null, map); pos(done, x0, y - 4, n > 1 ? (x1 - x0) * C.k / (n - 1) : 0, 8);
        this.nodes = [];
        C.list.forEach(function (t, k) {
          var x = n > 1 ? x0 + (x1 - x0) * k / (n - 1) : 800, nd = el('div', 'lvnode' + (k < C.k ? ' done' : k === C.k ? ' now' : ''), null, map);
          pos(nd, x - 34, y - 34, 68, 68); el('b', null, String(k + 1), nd);
          var lb = el('div', 'lvlab' + (k === C.k ? ' now' : ''), t, map); pos(lb, x - 110, y + 52, 220);
        });
        this.x = n > 1 ? x0 + (x1 - x0) * C.k / (n - 1) : 800;
        if (fx()) { var w = el('div', 'wipe', null, box); for (var i = 0; i < 80; i++) { var q = el('i', null, null, w); q.style.animationDelay = ((i % 16) * 0.025 + Math.floor(i / 16) * 0.04).toFixed(3) + 's'; } setTimeout(function () { w.remove(); }, 1400); }
        setTimeout(function () { sfx('level'); confetti(40); }, 350);
      },
      place: function (people, map) {
        var x = this.x, ps = pack(people.length, Math.max(70, x - 420), Math.min(1530, x + 420), 884, 690, 0.9);
        people.forEach(function (p, i) { map[p.id] = { x: ps[i].x, y: ps[i].y, s: ps[i].s, r: ps[i].r, st: 'idle' }; });
      }
    },

    // Estimate: everyone guesses a number. The reveal lines people up along their guesses and drops the true value.
    estimate: {
      build: function (s, box) {
        var g = el('div', 'sl', null, box); this.st = head(g, s, T('vote')); if (s.subtitle) el('div', 'sub', s.subtitle, g);
        if (s.unit) el('div', 'unitTag', s.unit, box);
        this.q = el('div', 'estq', '?', box); this.box = box; this.revealed = false;
      },
      phase: function (ph) { slideBox.classList.toggle('reveal', ph !== 'open'); if (ph !== 'open') this.reveal(); },
      reveal: function () {
        var st = S.live.stats || {}, K = S.key || {}, s = talk.slides[S.slide], self = this;
        if (this.revealed || K.answer == null) return; this.revealed = true; this.q.remove();
        var vals = (S.people || []).filter(function (p) { return p.a != null; }).map(function (p) { return p.a; });
        var lo = Math.min.apply(null, vals.concat([Number(K.answer)])), hi = Math.max.apply(null, vals.concat([Number(K.answer)]));
        if (s.min != null) lo = Math.max(lo, s.min); if (s.max != null) hi = Math.min(hi, s.max);
        if (hi === lo) { hi = lo + 1; } var pad = (hi - lo) * 0.06; lo -= pad; hi += pad;
        this.xOf = function (v) { return 140 + (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * 1320; };
        el('div', 'axis est', null, this.box);
        [0, 0.25, 0.5, 0.75, 1].forEach(function (f) { var v = lo + (hi - lo) * f, tk = el('div', 'tick', num(v, Math.abs(hi - lo) > 20 ? 0 : 1), self.box); pos(tk, self.xOf(v)); });
        var tr = el('div', 'truth', null, this.box); pos(tr, this.xOf(Number(K.answer))); el('i', null, null, tr);
        var tb = el('b', null, '', tr); el('small', null, T('estTruth'), tb); var tn = el('span', null, '', tb);
        countUp(tn, Number(K.answer), 1600, function (v) { return num(Math.abs(Number(K.answer)) >= 20 ? Math.round(v) : v, 1) + (s.unit ? ' ' + s.unit : ''); });
        if (st.median != null) { var md = el('div', 'median', null, this.box); pos(md, this.xOf(st.median)); el('i', null, null, md); el('b', null, T('median') + ' ' + num(st.median, 1), md); }
        var cl = S.live.closest || [];
        if (cl.length) { var c = el('div', 'closest', null, this.box); el('p', null, '★ ' + T('closest'), c); cl.forEach(function (x, k) { var d = el('div', null, null, c); el('b', null, String(k + 1), d); el('span', null, x.name || '?', d); el('i', null, num(x.v, 2), d); }); }
        setTimeout(function () { sfx('win'); confetti(70); }, 1500);
      },
      live: function (st) {
        var sts = st.live.stats || {};
        this.st.innerHTML = ''; el('b', null, String(sts.n || 0), this.st); this.st.appendChild(document.createTextNode(' ' + T('guesses') + ' / ' + st.count));
        voteClock(st);
        if (cur.phase !== 'open') this.reveal();
      },
      place: function (people, map) {
        var self = this;
        if (!this.revealed) {
          var did = people.filter(function (p) { return p.a != null; });
          strip(did, { yt: 700, max: 1 }, map); undecided(people, 'a', map); return;
        }
        var cl = (S.live.closest || []).map(function (x) { return x.id; }), by = {};
        people.forEach(function (p) { if (p.a != null) { var b = Math.round(self.xOf(p.a) / 40); (by[b] = by[b] || []).push(p); } });
        Object.keys(by).forEach(function (b) {
          var x = Number(b) * 40, ps = pack(by[b].length, x - 20, x + 20, 650, 300, 0.85);
          by[b].forEach(function (p, i) { map[p.id] = { x: ps[i].x, y: ps[i].y, s: ps[i].s, r: ps[i].r, st: cl.indexOf(p.id) >= 0 ? 'cheer' : 'idle', named: cl.indexOf(p.id) >= 0 }; });
        });
        undecided(people, 'a', map);
      }
    },

    // Reflection: a question for everyone, answered privately on the phone. The stage only counts who is done.
    reflect: {
      build: function (s, box) {
        var g = el('div', 'sl', null, box); this.st = head(g, s, '');
        el('div', 'sub lock', '🔒 ' + T('reflectStage'), g);
        if (s.options && s.options.length) { var o = el('div', 'refopts', null, box); s.options.forEach(function (x, k) { var d = el('div', null, null, o); d.style.setProperty('--oc', optColor(k)); el('b', null, String.fromCharCode(65 + k), d); el('span', null, x, d); }); }
        this.big = el('div', 'big refbig', '', box);
      },
      live: function (st) {
        var n = st.live.done || 0; this.big.innerHTML = ''; this.big.appendChild(document.createTextNode(n + ' / ' + st.count)); el('small', null, T('doneOf'), this.big);
        if (n !== this.n && this.n != null && n > this.n) sfx('join'); this.n = n;
      },
      place: function (people, map) {
        var yes = people.filter(function (p) { return p.done; }), no = people.filter(function (p) { return !p.done; });
        strip(no, { x0: 70, x1: 760, yt: 760 }, map, { st: 'think' }); strip(yes, { x0: 840, x1: 1530, yt: 760 }, map, { st: 'cheer' });
      }
    },

    leaderboard: {
      build: function (s, box) {
        var g = el('div', 'sl', null, box); el('div', 'eyebrow', s.eyebrow || (s.scope === 'chapter' && S.chapter && S.chapter.k >= 0 ? T('level') + ' ' + (S.chapter.k + 1) + ' · ' + T('leader') : T('leader')), g); el('h2', null, s.title || T('leader'), g);
        this.box = box; this.key = '';
      },
      live: function (st) {
        var r = st.rank || { list: [], of: 0 }, key = JSON.stringify(r); if (key === this.key) return; this.key = key;
        this.box.querySelectorAll('.podium,.ranks').forEach(function (x) { x.remove(); });
        var spots = [[0, 560, 300], [1, 300, 220], [2, 820, 160]], self = this; this.tops = {};
        spots.forEach(function (sp) {
          var p = r.list[sp[0]]; if (!p) return;
          var d = el('div', 'podium', null, self.box); pos(d, sp[1] - 120, 820 - sp[2], 240, sp[2]); d.style.setProperty('--pc', optColor(sp[0]));
          el('b', null, String(p.place), d); el('span', null, p.name || '…', d); el('small', null, p.score + ' / ' + r.of + ' ' + T('right'), d);
          self.tops[p.id] = { x: sp[1], y: 820 - sp[2], s: sp[0] === 0 ? 2.2 : 1.8, st: 'cheer', noname: true };
        });
        var ul = el('div', 'ranks', null, this.box);
        r.list.slice(3, 10).forEach(function (p) { var d = el('div', null, null, ul); el('b', null, String(p.place), d); el('span', null, p.name || '…', d); el('i', null, p.score + '/' + r.of + (p.score ? ' · ' + num(p.secs, 1) + ' s' : ''), d); });
        if (!this.cheered && r.list.length) { this.cheered = true; setTimeout(function () { confetti(100); sfx('fanfare'); }, 500); }
      },
      place: function (people, map) {
        var tops = this.tops || {};
        people.forEach(function (p) { map[p.id] = tops[p.id] || { x: 800, y: 950, s: 0.5, hidden: true }; });
      }
    }
  };
  TYPES.quiz = TYPES.poll;

  // ---------- spotlight ----------
  var spotKey = '', spotShown = false, spotTimer = null;
  function spotlight() {
    var sp = S.spotlight, box = $('spot'), key = sp ? JSON.stringify(sp) + S.slide : '';
    if (key === spotKey) return; spotKey = key; clearInterval(spotTimer); spotShown = false;
    if (!sp) { box.hidden = true; return; }
    box.hidden = false; $('spotk').textContent = T('drawing');
    var n = $('spotn'); n.classList.remove('win');
    if (sp.none) { n.textContent = T('nobody'); return; }
    var names = (S.people || []).map(function (p) { return p.name; }), k = 0, t0 = Date.now();
    sfx('roll');
    spotTimer = setInterval(function () {
      n.textContent = names.length ? names[Math.floor(Math.random() * names.length)] : '?';
      if (Date.now() - t0 > 2100) {
        clearInterval(spotTimer); n.textContent = sp.name; n.classList.add('win'); $('spotk').textContent = '★';
        spotShown = true; placeCrowd(); confetti(140); sfx('fanfare');
      }
      k++;
    }, 90);
  }

  // ---------- render ----------
  function setTheme(t) {
    theme = t; document.documentElement.setAttribute('data-theme', t); MeydanSfx.style(t);
    mates.forEach(function (m) { m.theme = null; });
    cur.si = -1; // rebuild slide in the new style
  }
  function render(st) {
    S = st; clockOff = st.now - Date.now();
    if (st.theme !== theme) setTheme(st.theme);
    $('black').hidden = !st.black;
    var s = talk.slides[st.slide], ph = st.step.phase;
    if (st.slide !== cur.si) {
      slideBox.innerHTML = ''; slideBox.className = ''; document.body.classList.remove('hide-hud');
      mod = Object.create(TYPES[s.type] || TYPES.text); mod.build(s, slideBox);
      slideBox.firstChild && slideBox.firstChild.classList.add('sl-in');
      if (cur.step >= 0) sfx(ph === 'open' ? 'open' : 'slide');
      cur = { si: st.slide, phase: '', frag: -1, step: st.cur };
    }
    if (ph !== cur.phase) {
      if (mod.phase) mod.phase(ph, s);
      if (cur.phase === 'open' && ph === 'reveal') sfx('reveal');
      if (cur.phase && ph === 'open') sfx('open');
      cur.phase = ph;
    }
    if (st.step.frag !== cur.frag) { if (mod.frag) mod.frag(st.step.frag); if (cur.frag >= 0 && st.step.frag > cur.frag) sfx('frag'); cur.frag = st.step.frag; }
    cur.step = st.cur;
    if (mod.live) mod.live(st, s);
    // who just tapped: let them jump
    var t = Date.now();
    (st.people || []).forEach(function (p) { if (p.taps > (lastTaps[p.id] || 0)) cheerUntil[p.id] = t + 700; lastTaps[p.id] = p.taps; });
    if (ph !== 'go') lastTaps = {};
    // Waves and jumps sent from the phones
    (st.emotes || []).forEach(function (e) { var k = e.id + e.t; if (seenEmote[k]) return; seenEmote[k] = 1; if (e.k === 'cheer') cheerUntil[e.id] = t + 1800; else waveUntil[e.id] = t + 2200; });
    document.body.classList.toggle('nofx', st.fx === false);
    $('count').textContent = st.count + ' ' + T('people');
    $('barfill').style.width = ((st.cur + 1) / st.n * 100) + '%';
    // Level badge while inside a chapter
    var C = st.chapter, lv = $('lvl');
    if (C && C.k >= 0 && s.type !== 'chapter' && s.type !== 'title') { lv.hidden = false; lv.innerHTML = ''; el('b', null, T('level') + ' ' + (C.k + 1) + '/' + C.n, lv); el('span', null, C.list[C.k] || '', lv);
      var dots = el('i', null, null, lv); for (var k = 0; k < C.n; k++) el('u', k < C.k ? 'd' : k === C.k ? 'n' : '', null, dots); }
    else lv.hidden = true;
    spotlight();
    placeCrowd();
  }
  setInterval(function () { if (S && mod && mod.tick) mod.tick(); if (S && mod && mod.live && S.live && S.live.endsAt) mod.live(S, talk.slides[S.slide]); }, 250);

  // ---------- controls ----------
  function cmd(c, arg) { if (control) link.post('cmd', { cmd: c, arg: arg }); }
  addEventListener('keydown', function (e) {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    var k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { e.preventDefault(); cmd('next'); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); cmd('prev'); }
    else if (k === 'b' || k === 'B' || k === '.') cmd('black');
    else if (k === 'd' || k === 'D') cmd('draw');
    else if (k === 't' || k === 'T') { var L = ['pixel', 'meydan', 'gameboy', 'classic', 'business']; cmd('theme', L[(L.indexOf(theme) + 1) % L.length]); }
    else if (k === 's' || k === 'S') sound(!MeydanSfx.on);
    else if (k === 'f' || k === 'F') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () { }); }
  });
  function sound(on) {
    MeydanSfx.enable(on); var b = $('snd'); b.textContent = 'Sound: ' + (on ? 'on' : 'off'); b.classList.toggle('on', on);
    if (on) MeydanSfx.play('open');
    report();
  }
  // Tell the remote whether this screen can actually make sound (browsers block audio until someone clicks the page)
  var lastRep = '';
  function report() {
    if (!control || link.demo) return;
    var st = !MeydanSfx.on ? 'off' : MeydanSfx.state() === 'running' ? 'ok' : 'blocked';
    if (st === lastRep && report.t && Date.now() - report.t < 25000) return; lastRep = st; report.t = Date.now();
    link.post('cmd', { cmd: 'sndstat', arg: st });
  }
  setInterval(report, 5000);
  addEventListener('pointerdown', function () { if (MeydanSfx.on) { MeydanSfx.enable(true); setTimeout(report, 300); } });
  $('snd').addEventListener('click', function () { sound(!MeydanSfx.on); });
  if (link.demo && /sound=1/.test(location.search)) sound(true);
  addEventListener('message', function (e) { if (e.origin === location.origin && e.data && e.data.meydan === 'sound') sound(!!e.data.on); });

  // ---------- start ----------
  document.body.insertAdjacentHTML('afterbegin', Avatar.defs());
  function start(t) {
    talk = t; T = MeydanText(t.lang); document.documentElement.lang = t.lang || 'en';
    if (link.demo) { $('qr').remove(); $('joinurl').textContent = T('demoJoin'); }
    else { $('qr').innerHTML = qrSvg(joinUrl()); $('joinurl').textContent = bare(joinUrl()); }
    if (LIVE) { var b = el('div', 'livebadge', '● ' + T('liveBadge'), cv); b.id = 'livebadge'; }
    link.control = control;
    link.watch('stage', render, function (ok) { document.body.classList.toggle('offline', !ok); });
    if (control && !link.demo) setTimeout(report, 1500);
  }
  // Steering needs the key in the address (#k=...) or an admin login. The live view and the preview never steer.
  link.whoami().then(function (w) {
    control = !LIVE && !PREVIEW && !!(w && w.admin);
    document.body.classList.toggle('control', control);
    return link.talk();
  }).then(start);
})();
