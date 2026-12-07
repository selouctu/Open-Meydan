/* Open Meydan phone: join with a first name and a character, then take part in whatever is on stage. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem('meydan.' + k)); localStorage.setItem('meydan.' + k, JSON.stringify(v)); } catch (e) { return null; } }
  function rid() { var a = 'abcdefghijkmnpqrstuvwxyz23456789', s = ''; var r = new Uint8Array(16); crypto.getRandomValues(r); for (var i = 0; i < 16; i++) s += a[r[i] % a.length]; return s; }

  var demo = !!new MeydanLink().demo;
  var me = (demo ? null : store('me')) || { id: rid(), name: '', look: Figur.random(), opt: true };
  if (me.opt == null) me.opt = true;
  var link = new MeydanLink({ id: me.id });
  var talk, T, S = null, theme = 'pixel', joined = false, removed = false, editing = false, draft = null, cat = 'g';
  var mine = { ans: {}, team: {}, words: {}, votes: {}, notes: {}, done: {} }, key = '';
  var myPub = demo ? me.id : (me.pub || '');
  function save() { if (!demo) store('me', me); store('mine.' + key, mine); }
  function avatar(box, look, state, lv) {
    box.innerHTML = '<div class="fg" data-state="' + (state || 'idle') + '"' + (lv ? ' data-lv="' + lv + '"' : '') + '>' + Figur.svg(look) + '</div>';
  }
  function nm(k, i) { var a = T('n_' + k); return Array.isArray(a) ? a[i] || '' : ''; }

  // ---------- builder ----------
  var CATS = [['g', 'catG', 'pic'], ['k', 'catK', 'hoodie'], ['x', 'catX', 'pic'], ['e', 'catE', 'extrafarbe'], ['a', 'catA', 'pic'], ['b', 'catB', 'pic'],
    ['f', 'catF', 'pic'], ['c', 'catC', 'haar'], ['h', 'catH', 'haut'], ['s', 'catS', 'schuhe']];
  function describe(l) {
    l = Figur.norm(l); var t = [nm('g', l.g) + (l.g === 4 ? '' : ' · ' + nm('k', l.k))];
    if (l.f === 5) t.push(nm('f', 5)); if (l.x) t.push(nm('x', l.x)); if (l.b) t.push(nm('b', l.b)); if (l.a) t.push(nm('a', l.a));
    return t.join(' · ').replace(/ \([^)]*\)/g, '');
  }
  function builder() {
    $('room').hidden = true; $('build').hidden = false; $('removed').hidden = true;
    if (!draft) draft = Object.assign({}, Figur.norm(me.look));
    var B = $('build'); B.innerHTML = '';
    el('h1', null, editing ? T('change') : T('build'), B); el('p', 'muted', T('buildSub'), B);
    var stage = el('div', 'stagebox', null, B), pv = el('div', 'pv', null, stage); el('div', 'ground', null, stage);
    var dice = el('button', 'dice', '🎲 ' + T('random'), stage); dice.type = 'button';
    var cap = el('p', 'lookcap', '', B);
    function show() { avatar(pv, draft, 'wave'); cap.textContent = describe(draft); marks(); }
    dice.onclick = function () { draft = Figur.random(); show(); grid(); };
    // Ready-made characters from talk.json
    var presets = (talk.characters || []).filter(function (c) { return c && c.look; });
    if (presets.length) {
      el('p', 'lab', T('presets'), B);
      var pr = el('div', 'presets', null, B);
      presets.forEach(function (c) {
        var b = el('button', 'pre', null, pr); b.type = 'button'; b.dataset.k = JSON.stringify(Figur.norm(c.look));
        b.innerHTML = Figur.svg(c.look).replace('viewBox="0 -1 16 27"', 'viewBox="0 -1 16 22"'); el('b', null, c.name || '', b); el('small', null, describe(c.look), b);
        b.onclick = function () { draft = Figur.norm(c.look); if (c.name && !$('name').value.trim() && c.useName) $('name').value = c.name; show(); grid(); };
      });
      el('p', 'tiny left', T('swipe'), B); el('p', 'lab', T('orBuild'), B);
    }
    function marks() { var cur = JSON.stringify(Figur.norm(draft)); B.querySelectorAll('.pre').forEach(function (b) { b.classList.toggle('on', b.dataset.k === cur); }); }
    var tabs = el('div', 'tabs', null, B); tabs.setAttribute('role', 'tablist');
    CATS.forEach(function (c) {
      var t = el('button', 'chip' + (c[0] === cat ? ' on' : ''), T(c[1]), tabs); t.type = 'button'; t.setAttribute('role', 'tab');
      t.onclick = function () { cat = c[0]; tabs.querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === t); }); grid(); };
    });
    var gh = el('p', 'gridhead', '', B), gd = el('div', 'grid', null, B);
    function grid() {
      var c = CATS.filter(function (x) { return x[0] === cat; })[0], n = Figur.O[Figur.KEYS[cat]].length;
      gd.innerHTML = ''; gh.textContent = T(c[1]) + ': '; el('b', null, nm(cat, draft[cat] || 0), gh);
      for (var i = 0; i < n; i++) (function (i) {
        var cell = el('div', 'cell' + ((draft[cat] || 0) === i ? ' on' : ''), null, gd), b = el('button', 'sw', null, cell); b.type = 'button';
        b.setAttribute('aria-label', nm(cat, i)); b.setAttribute('aria-pressed', (draft[cat] || 0) === i ? 'true' : 'false');
        if (c[2] === 'pic') {
          var l = Object.assign({}, draft); l[cat] = i; b.classList.add('pic');
          b.innerHTML = cat === 'g' || cat === 'a' ? Figur.svg(l).replace('viewBox="0 -1 16 27"', 'viewBox="0 8 16 16"') : Figur.svg(l).replace('viewBox="0 -1 16 27"', 'viewBox="1 -1 14 15"');
        } else {
          var col = Figur.O[c[2]][i];
          b.style.background = col === 'auto' ? 'repeating-linear-gradient(45deg,#fff 0 6px,#d9d2e6 6px 12px)' : col;
        }
        el('span', 'cap', nm(cat, i), cell);
        cell.onclick = function () { draft[cat] = i; show(); grid(); };
      })(i);
    }
    var lab = el('label', 'field', null, B); el('span', null, T('name'), lab);
    var ni = el('input', null, null, lab); ni.id = 'name'; ni.maxLength = 16; ni.autocomplete = 'given-name'; ni.autocapitalize = 'words'; ni.enterKeyHint = 'go'; ni.placeholder = T('nameHint'); ni.value = me.name || '';
    var err = el('p', 'err', '', B); err.hidden = true;
    var chk = el('label', 'check', null, B), cb = el('input', null, null, chk); cb.type = 'checkbox'; cb.checked = me.opt !== false;
    var ct = el('span', null, null, chk); el('b', null, T('optIn'), ct); el('br', null, null, ct); el('small', null, T('optInSub'), ct);
    var go = el('button', 'main', editing ? T('save') : T('enter'), B); go.type = 'button';
    if (editing) { var back = el('button', 'ghost', T('cancel'), B); back.type = 'button'; back.onclick = function () { editing = false; draft = null; room(); }; }
    var foot = el('p', 'tiny', T('privacy') + ' ', B);
    if (!demo) { var a = el('a', null, T('privLink'), foot); a.href = '/privacy'; }
    ni.addEventListener('keydown', function (e) { if (e.key === 'Enter') go.click(); });
    go.onclick = function () {
      var n = ni.value.replace(/\s+/g, ' ').trim();
      if (n.length < 2) { err.hidden = false; err.textContent = T('nameNeeded'); ni.focus(); return; }
      go.disabled = true;
      link.post('join', { id: me.id, name: n, look: draft, opt: cb.checked }).then(function (r) {
        go.disabled = false;
        if (r.error === 'removed') return gone();
        if (!r.ok) { err.hidden = false; err.textContent = r.error === 'name' ? T('nameBad') : r.error === 'full' ? '429' : (r.error || 'Error'); return; }
        err.hidden = true; me.name = n; me.look = draft; me.opt = cb.checked; if (r.pub) me.pub = myPub = r.pub;
        joined = true; editing = false; draft = null; save(); link.setMe(me.id); room(); scrollTo(0, 0);
      });
    };
    show(); grid();
  }

  // ---------- room ----------
  function room() {
    $('build').hidden = true; $('room').hidden = false;
    $('myname').textContent = me.name; $('edit').textContent = T('change');
    header(); draw(true);
  }
  function myScore() { return Object.keys(mine.right || {}).length; }
  var lastScore = -1;
  function header() {
    var sc = Math.max(scoreSeen, myScore());
    avatar($('mini'), me.look, 'idle', sc >= 3 ? sc : 0);
    var st = $('mystars'); if (sc !== lastScore) { lastScore = sc; st.innerHTML = sc ? Figur.reward(sc) : ''; st.title = sc + ' ' + T('stars'); }
  }
  var scoreSeen = 0;
  function wait(big, small) { var p = $('panel'); p.innerHTML = ''; var w = el('div', 'wait', null, p); el('div', 'big', big, w); if (small) el('p', 'muted', small, w); return w; }
  var drawn = '';
  function draw(force) {
    if (!S || !joined || $('room').hidden || removed) return;
    var s = talk.slides[S.slide], ph = S.step.phase, si = S.slide, L = S.live || {};
    // Rebuild only when the slide or phase changes; live numbers update in place
    var sig = si + ':' + ph + ':' + (S.spotlight ? JSON.stringify(S.spotlight) : '') + ':' + (S.key ? 1 : 0) + ':' + (L.closed ? 1 : 0);
    var fresh = force || sig !== drawn; drawn = sig;
    var P = $('panel');
    if (ph === 'spotlight' && S.spotlight) {
      if (!fresh) return;
      if (S.spotlight.id === myPub) { var w = wait('★ ' + T('spotYou'), ''); w.classList.add('you'); if (navigator.vibrate) navigator.vibrate([80, 60, 160]); }
      else wait(T('drawing'), T('look'));
      return;
    }
    var fn = UI[s.type]; if (!fn) { if (fresh) calm(s); return; }
    fn(s, si, ph, L, fresh, P);
  }
  function head(P, s) { if (s.eyebrow) el('p', 'eye', s.eyebrow, P); el('h2', null, s.question || s.title || '', P); }
  function color(k) { return 'var(--c' + (k % 6) + ')'; }
  // Countdown for timed votes
  function clock(P, L) {
    var c = P.querySelector('.clock'); if (!c) { c = el('div', 'clock', '', P); P.insertBefore(c, P.firstChild); }
    if (!L.endsAt || L.closed) { c.hidden = true; return; }
    var left = Math.max(0, Math.ceil((L.endsAt - (S.now + (Date.now() - recvAt))) / 1000));
    c.hidden = false; c.textContent = left > 0 ? '⏱ ' + left + T('secsLeft') : T('timeUp'); c.classList.toggle('low', left <= 5);
  }
  // Slides without interaction: a big character that can wave and jump on the big screen
  function calm(s) {
    var P = $('panel'); P.innerHTML = '';
    var h = el('div', 'hero', null, P), f = el('div', 'heroFig', null, h); avatar(f, me.look, 'wave', Math.max(scoreSeen, myScore()));
    if (s.type === 'chapter' && S.chapter) { el('p', 'eye', T('level') + ' ' + (S.chapter.k + 1) + ' / ' + S.chapter.n, h); el('div', 'big', s.title || '', h); if (s.subtitle) el('p', 'muted', s.subtitle, h); }
    else if (s.type === 'end') { el('div', 'big', T('thanks'), h); if (s.subtitle) el('p', 'muted', s.subtitle, h); if (s.link) { var a = el('a', 'main', s.link.replace(/^https?:\/\//, ''), h); a.href = s.link; a.target = '_blank'; a.rel = 'noopener'; } }
    else { el('div', 'big', T('inRoom'), h); el('p', 'muted', T('look'), h); }
    if (s.type === 'timer') { var tc = el('div', 'tclock', '', h); tick = function () { var L = S.live || {}; if (!L.endsAt) { tc.textContent = ''; return; } var left = Math.max(0, Math.ceil((L.endsAt - S.now - (Date.now() - recvAt)) / 1000)); tc.textContent = Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2); }; }
    var row = el('div', 'emotes', null, h);
    [['wave', '👋'], ['cheer', '🎉']].forEach(function (e) {
      var b = el('button', 'emo', e[1] + ' ' + T(e[0]), row); b.type = 'button';
      b.onclick = function () {
        b.disabled = true; avatar(f, me.look, e[0] === 'wave' ? 'wave' : 'cheer');
        link.post('emote', { id: me.id, k: e[0] }).then(function () { msg.textContent = T('waved'); setTimeout(function () { b.disabled = false; msg.textContent = ''; avatar(f, me.look, 'wave'); }, 2500); });
      };
    });
    var msg = el('p', 'note', '', h);
  }
  var tick = null;

  var tapN = 0, tapTimer = null, tapSlide = -1;
  function flushTaps() { if (!tapN) return; var n = Math.min(25, tapN); tapN -= n; link.post('tap', { id: me.id, slide: tapSlide, n: n }); }
  function tapButton(P, si, label, col) {
    var b = el('button', 'tap', label, P), cnt = el('div', 'tapn', '', P), mineN = 0; b.type = 'button';
    if (col) b.style.setProperty('--tc', col);
    var hit = function (e) { e.preventDefault(); tapN++; mineN++; tapSlide = si; cnt.textContent = mineN; b.classList.add('hit'); setTimeout(function () { b.classList.remove('hit'); }, 70); if (navigator.vibrate) navigator.vibrate(8); };
    b.addEventListener('pointerdown', hit);
    if (!tapTimer) tapTimer = setInterval(flushTaps, 250);
  }
  function fmt(v) { return v == null ? '–' : Number(v).toLocaleString(talk.lang === 'tr' ? 'tr-TR' : talk.lang === 'de' ? 'de-DE' : 'en-GB', { maximumFractionDigits: 2 }); }

  var UI = {
    poll: function (s, si, ph, L, fresh, P) {
      var t = L.tally || [], tot = t.reduce(function (a, b) { return a + b; }, 0), my = mine.ans[si], K = S.key || {};
      if (fresh) {
        P.innerHTML = ''; if (s.type === 'quiz' && s.seconds && !s.eyebrow) el('p', 'eye', T('quick'), P); head(P, s);
        var box = el('div', 'choices', null, P);
        (s.options || []).forEach(function (o, k) {
          var b = el('button', 'choice', null, box); b.type = 'button'; b.style.setProperty('--oc', color(k)); b.setAttribute('data-k', k % 6);
          el('i', 'fill', null, b); el('div', 'k', String.fromCharCode(65 + k), b); el('span', null, o, b); el('b', 'pc', '', b);
          b.onclick = function () {
            if (ph !== 'open' || (S.live && S.live.closed)) return;
            mine.ans[si] = k; save(); draw(true);
            link.post('answer', { id: me.id, slide: si, value: k }).then(function (r) { if (!r.ok && r.error !== 'closed') rejoin(); });
          };
        });
        el('p', 'note', '', P);
      }
      clock(P, L);
      var bs = P.querySelectorAll('.choice'), note = P.querySelector('.note'), rev = ph !== 'open', shut = rev || L.closed;
      bs.forEach(function (b, k) {
        b.classList.toggle('sel', my === k);
        if (rev) { var pc = tot ? Math.round(t[k] / tot * 100) : 0; b.querySelector('.fill').style.width = pc + '%'; b.querySelector('.pc').textContent = pc + '%'; }
        if (rev && s.type === 'quiz' && K.correct != null) { b.classList.toggle('right', k === K.correct); b.classList.toggle('wrong', k !== K.correct); }
        b.disabled = shut;
      });
      if (!rev) note.textContent = L.closed ? T('closed') : my != null ? T('voted') : T('vote');
      else if (s.type === 'quiz' && K.correct != null) {
        mine.right = mine.right || {}; if (my === K.correct) mine.right[si] = 1; else delete mine.right[si];
        if (fresh) { save(); header(); }
        note.className = 'note' + (my === K.correct ? ' good' : ''); note.textContent = my == null ? T('noAns') : (my === K.correct ? T('rightAns') : T('wrongAns')) + (K.explain ? ' ' + K.explain : '');
        if (fresh && my === K.correct && navigator.vibrate) navigator.vibrate([30, 40, 30]);
      } else note.textContent = T('closed');
    },
    scale: function (s, si, ph, L, fresh, P) {
      var min = s.min == null ? 0 : s.min, max = s.max == null ? 10 : s.max, my = mine.ans[si], rev = ph !== 'open';
      if (fresh) {
        P.innerHTML = ''; head(P, s);
        var v = el('div', 'scale-v', my != null ? String(my) : '?', P), r = el('input', null, null, P);
        r.type = 'range'; r.min = min; r.max = max; r.step = 1; r.value = my != null ? my : Math.round((min + max) / 2); r.disabled = rev || L.closed;
        var lb = el('div', 'scale-l', null, P); el('span', null, (s.labels || [])[0] || String(min), lb); el('span', null, (s.labels || [])[1] || String(max), lb);
        var send = function () {
          var x = Number(r.value); mine.ans[si] = x; save(); v.textContent = x; note.textContent = T('voted');
          link.post('answer', { id: me.id, slide: si, value: x }).then(function (q) { if (!q.ok && q.error !== 'closed') rejoin(); });
        };
        r.addEventListener('input', function () { v.textContent = r.value; });
        r.addEventListener('change', send);
        var note = el('p', 'note', my != null ? T('voted') : T('vote'), P);
        if (!rev && !L.closed) { var b = el('button', 'main', T('scaleSend'), P); b.type = 'button'; b.onclick = send; }
      }
      clock(P, L);
      if (rev) { var st = L.stats || {}; P.querySelector('.note').textContent = T('avg') + ': ' + (st.avg == null ? '-' : fmt(st.avg)) + (my != null ? '  |  ' + me.name + ': ' + my : ''); }
      else if (L.closed) P.querySelector('.note').textContent = T('closed');
    },
    // Estimate: type a number. The reveal shows the truth and who came closest.
    estimate: function (s, si, ph, L, fresh, P) {
      var my = mine.ans[si], rev = ph !== 'open', K = S.key || {};
      if (fresh) {
        P.innerHTML = ''; head(P, s);
        if (!rev) {
          var row = el('div', 'estin', null, P), inp = el('input', null, null, row); inp.type = 'number'; inp.inputMode = 'decimal'; inp.placeholder = T('estPh');
          if (s.min != null) inp.min = s.min; if (s.max != null) inp.max = s.max; if (my != null) inp.value = my;
          if (s.unit) el('span', 'unit', s.unit, row);
          var b = el('button', 'main', T('send'), P); b.type = 'button';
          var note = el('p', 'note', my != null ? T('voted') : T('vote'), P);
          b.onclick = function () {
            var x = Number(String(inp.value).replace(',', '.')); if (inp.value === '' || !isFinite(x)) { inp.focus(); return; }
            link.post('answer', { id: me.id, slide: si, value: x }).then(function (r) { if (r.ok) { mine.ans[si] = x; save(); note.textContent = T('voted'); } else if (r.error !== 'closed') rejoin(); });
          };
          inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') b.click(); });
        } else {
          var w = el('div', 'wait est', null, P); el('p', 'muted', T('estTruth'), w); el('b', 'truth', fmt(K.answer) + (s.unit ? ' ' + s.unit : ''), w);
          if (my != null) el('p', 'note', T('yourGuess') + ': ' + fmt(my) + (K.answer != null ? '  |  ' + T('offBy') + ' ' + fmt(Math.abs(my - K.answer)) : ''), w);
          else el('p', 'note', T('noAns'), w);
          var cl = L.closest || [], k = cl.findIndex(function (x) { return x.id === myPub; });
          if (k >= 0) { var g = el('p', 'note good', '★ ' + T('closest') + ' #' + (k + 1), w); g.className = 'note good'; if (navigator.vibrate) navigator.vibrate([60, 40, 60]); }
          if (K.explain) el('p', 'muted', K.explain, w);
        }
      }
      clock(P, L);
      if (!rev && L.closed) { var n = P.querySelector('.note'); if (n) n.textContent = T('closed'); P.querySelectorAll('input,button').forEach(function (x) { x.disabled = true; }); }
    },
    // Private reflection: nothing typed here leaves the phone
    reflect: function (s, si, ph, L, fresh, P) {
      if (!fresh) return;
      P.innerHTML = ''; head(P, s); el('p', 'hint', '🔒 ' + T('reflectHint'), P);
      if (s.options && s.options.length) {
        var box = el('div', 'choices', null, P);
        s.options.forEach(function (o, k) {
          var b = el('button', 'choice' + (mine.notes[si] && mine.notes[si].k === k ? ' sel' : ''), null, box); b.type = 'button'; b.style.setProperty('--oc', color(k));
          el('div', 'k', String.fromCharCode(65 + k), b); el('span', null, o, b);
          b.onclick = function () { mine.notes[si] = Object.assign(mine.notes[si] || {}, { k: k }); save(); box.querySelectorAll('.choice').forEach(function (x, j) { x.classList.toggle('sel', j === k); }); };
        });
      }
      if (s.write !== false) {
        var ta = el('textarea', null, null, P); ta.placeholder = s.placeholder || T('reflectNote'); ta.value = (mine.notes[si] || {}).t || '';
        ta.addEventListener('input', function () { mine.notes[si] = Object.assign(mine.notes[si] || {}, { t: ta.value.slice(0, 2000) }); save(); });
      }
      var b = el('button', 'main', T('reflectDone'), P), msg = el('p', 'note', mine.done[si] ? T('reflectThanks') : '', P); b.type = 'button';
      b.onclick = function () { link.post('done', { id: me.id, slide: si }).then(function (r) { if (r.ok) { mine.done[si] = 1; save(); msg.textContent = T('reflectThanks'); } else rejoin(); }); };
    },
    applause: function (s, si, ph, L, fresh, P) {
      if (!fresh) { var tn = P.querySelector('.note'); if (tn) tn.textContent = T('total') + ': ' + (L.total || 0); return; }
      P.innerHTML = ''; head(P, s);
      if (ph === 'ready') { wait(T('ready'), T('tapHint')); return; }
      if (ph === 'go') { tapButton(P, si, T('clap'), null); el('p', 'note', T('tapHint'), P); return; }
      el('p', 'note', T('total') + ': ' + (L.total || 0), P);
    },
    tug: function (s, si, ph, L, fresh, P) {
      var names = s.teams || ['A', 'B'], my = mine.team[si];
      if (ph === 'teams') {
        if (!fresh) return;
        P.innerHTML = ''; head(P, s); el('p', 'muted', T('chooseTeam'), P);
        var tb = el('div', 'teams', null, P);
        [0, 1].forEach(function (k) {
          var b = el('button', my === k ? 'sel' : '', names[k], tb); b.type = 'button'; b.style.setProperty('--tc', color(k));
          b.onclick = function () { mine.team[si] = k; save(); draw(true); link.post('team', { id: me.id, slide: si, team: k }).then(function (r) { if (!r.ok) rejoin(); }); };
        });
        if (my != null) el('p', 'note', T('teamPicked') + ' ' + names[my] + '. ' + T('waitGo'), P);
        return;
      }
      if (!fresh) return;
      P.innerHTML = ''; head(P, s);
      if (ph === 'go') { tapButton(P, si, T('pull'), my != null ? color(my) : null); if (my != null) el('p', 'note', T('team') + ' ' + names[my], P); return; }
      var p = L.pull || [0, 0], w = p[0] === p[1] ? -1 : p[0] > p[1] ? 0 : 1;
      wait(w < 0 ? '=' : names[w] + ' ' + T('wins'), p[0] + ' : ' + p[1]);
    },
    qa: function (s, si, ph, L, fresh, P) {
      if (fresh) {
        P.innerHTML = ''; head(P, s);
        if (s.anonymous) el('p', 'hint', '🔒 ' + T('anon'), P);
        var ta = el('textarea', null, null, P); ta.maxLength = 140; ta.placeholder = T('askPh');
        var b = el('button', 'main', T('send'), P); b.type = 'button';
        var msg = el('p', 'note', '', P);
        b.onclick = function () {
          var txt = ta.value.trim(); if (txt.length < 4) return; b.disabled = true;
          link.post('ask', { id: me.id, slide: si, text: txt }).then(function (r) {
            b.disabled = false;
            if (r.ok) { ta.value = ''; msg.textContent = T('sent'); mine.votes[r.qid] = 1; save(); }
            else msg.textContent = r.error === 'limit' ? '3 / 3' : T('qBad');
          });
        };
        el('div', 'qlist', null, P);
      }
      var list = P.querySelector('.qlist'), items = L.items || [], k = JSON.stringify(items) + JSON.stringify(mine.votes);
      if (list.dataset.k === k) return; list.dataset.k = k; list.innerHTML = '';
      items.forEach(function (q) {
        var d = el('div', 'q', null, list), p = el('p', null, q.text, d); el('small', null, (q.name || T('anon')) + (L.pinned === q.id ? '  ★' : ''), p);
        var b = el('button', mine.votes[q.id] ? 'on' : '', '▲ ' + q.votes, d); b.type = 'button';
        b.onclick = function () { if (mine.votes[q.id]) delete mine.votes[q.id]; else mine.votes[q.id] = 1; save(); link.post('upvote', { id: me.id, slide: si, qid: q.id }); };
      });
    },
    words: function (s, si, ph, L, fresh, P) {
      if (!fresh) return;
      P.innerHTML = ''; head(P, s);
      var n = s.max || 3, box = el('div', 'wordin', null, P), ins = [], had = mine.words[si] || [];
      for (var i = 0; i < n; i++) { var x = el('input', null, null, box); x.maxLength = 22; x.placeholder = T('wordsPh') + ' ' + (i + 1); x.value = had[i] || ''; ins.push(x); }
      var b = el('button', 'main', T('send'), P), chips = el('div', 'chips', null, P); b.type = 'button';
      function showChips(w) { chips.innerHTML = ''; w.forEach(function (x) { el('span', null, x, chips); }); }
      showChips(had);
      b.onclick = function () {
        var w = ins.map(function (x) { return x.value.trim(); }).filter(Boolean);
        link.post('words', { id: me.id, slide: si, words: w }).then(function (r) { if (r.ok) { mine.words[si] = r.words; save(); showChips(r.words); } else rejoin(); });
      };
    },
    leaderboard: function (s, si, ph, L, fresh, P) {
      var r = S.rank || { list: [], of: 0 }, x = r.list.find(function (p) { return p.id === myPub; });
      if (x) { scoreSeen = Math.max(scoreSeen, s.scope === 'chapter' ? 0 : x.score); header(); }
      if (!fresh) return;
      P.innerHTML = ''; var d = el('div', 'wait rank', null, P);
      if (!x) { el('div', 'big', T('thanks'), d); return; }
      var f = el('div', 'heroFig', null, d); avatar(f, me.look, x.place <= 3 ? 'cheer' : 'idle', x.score);
      el('p', 'muted', T('place'), d); el('b', null, String(x.place), d); el('p', 'muted', T('of') + ' ' + r.list.length + '  |  ' + x.score + '/' + r.of + ' ' + T('points'), d);
      if (x.score) el('div', 'stars', null, d).innerHTML = Figur.reward(x.score);
      if (x.place <= 3 && navigator.vibrate) navigator.vibrate([80, 50, 80, 50, 160]);
    }
  };
  UI.quiz = UI.poll;

  var rejoining = false;
  function rejoin() {
    if (rejoining || !me.name || removed) return; rejoining = true;
    link.post('join', { id: me.id, name: me.name, look: me.look, opt: me.opt }).then(function (r) {
      rejoining = false;
      if (r && r.error === 'removed') gone();
      if (r && r.pub) { me.pub = myPub = r.pub; save(); }
    });
  }
  function gone() {
    removed = true; joined = false; $('build').hidden = true; $('room').hidden = true; $('removed').hidden = false;
    $('removed').querySelector('p').textContent = T('removed');
  }
  var recvAt = Date.now();
  function onState(st) {
    S = st; recvAt = Date.now();
    if (st.theme !== theme) {
      theme = st.theme; document.documentElement.setAttribute('data-theme', theme);
      var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
      if (!$('build').hidden) builder(); else if (joined) { header(); draw(true); }
    }
    draw(false);
  }
  setInterval(function () {
    if (!S || !joined) return;
    var L = S.live || {}; if (L.endsAt) { var P = $('panel'); if (P.querySelector('.clock')) clock(P, L); }
    if (tick && talk.slides[S.slide].type === 'timer') tick();
  }, 500);
  $('edit').onclick = function () { editing = true; draft = null; builder(); scrollTo(0, 0); };

  document.body.insertAdjacentHTML('afterbegin', Avatar.defs());
  link.talk().then(function (t) {
    talk = t; T = MeydanText(t.lang); document.documentElement.lang = t.lang || 'en';
    key = (t.title || 'talk').slice(0, 40); mine = Object.assign(mine, store('mine.' + key) || {});
    theme = t.theme || 'pixel'; document.documentElement.setAttribute('data-theme', theme);
    document.title = t.title || 'Open Meydan';
    var firstStatus = true;
    link.watch('phone', onState, function (ok) {
      $('off').hidden = ok; $('off').textContent = 'Offline…';
      if (ok && me.name && !firstStatus) rejoin(); firstStatus = false;
    }, { removed: gone });
    if (me.name && !demo) {
      joined = true; room(); rejoin();
      // Bring back answers the server still knows (after clearing the browser's page data, for example)
      link.me(me.id).then(function (r) { if (r && r.answers) { Object.keys(r.answers).forEach(function (k) { if (mine.ans[k] == null) mine.ans[k] = r.answers[k]; }); if (r.pub) myPub = me.pub = r.pub; save(); draw(true); } });
    } else builder();
  });
})();
