/* Open Meydan phone: join with a first name and a character, then take part in whatever is on stage. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem('meydan.' + k)); localStorage.setItem('meydan.' + k, JSON.stringify(v)); } catch (e) { return null; } }
  function rid() { var a = 'abcdefghijkmnpqrstuvwxyz23456789', s = ''; var r = new Uint8Array(16); crypto.getRandomValues(r); for (var i = 0; i < 16; i++) s += a[r[i] % a.length]; return s; }

  var demo = !!new MeydanLink().demo;
  var me = (demo ? null : store('me')) || { id: rid(), name: '', look: Figur.random() };
  var link = new MeydanLink({ id: me.id });
  var talk, T, S = null, theme = 'pixel', joined = false, mine = { ans: {}, team: {}, words: {}, votes: {}, asked: {} }, key = '';
  var LABEL = {
    en: { h: 'Skin', f: 'Hair', c: 'Hair colour', k: 'Top', x: 'Extra', s: 'Shoes', b: 'Beard', e: 'Extra colour', colour: 'Colour' },
    de: { h: 'Haut', f: 'Frisur', c: 'Haarfarbe', k: 'Oberteil', x: 'Extra', s: 'Schuhe', b: 'Bart', e: 'Extrafarbe', colour: 'Farbe' }
  };
  function avatar(box, look, name) {
    box.innerHTML = theme === 'pixel' ? '<div class="fg" data-state="idle">' + Figur.svg(look) + '</div>' : '<div class="avw">' + Avatar.render(look, theme, name) + '</div>';
  }
  function save() { if (!demo) store('me', me); store('mine.' + key, mine); }

  // ---------- builder ----------
  function builder() {
    $('room').hidden = true; $('build').hidden = false;
    $('b-t').textContent = T('build'); $('b-s').textContent = T('buildSub'); $('rnd').textContent = '🎲 ' + T('random');
    $('n-l').textContent = T('name'); $('name').placeholder = T('nameHint'); $('go').textContent = T('enter'); $('priv').textContent = T('privacy');
    $('name').value = me.name || '';
    var L = LABEL[talk.lang] || LABEL.en, box = $('opts'); box.innerHTML = '';
    var keys = theme === 'clear' ? ['k'] : ['f', 'c', 'h', 'k', 'x', 's', 'b', 'e'];
    keys.forEach(function (k) {
      var n = Figur.O[Figur.KEYS[k]].length, row = el('div', 'opt', null, box), prev = el('button', null, '‹', row);
      var lab = el('span', null, '', row), next = el('button', null, '›', row);
      function show() { lab.textContent = (theme === 'clear' ? L.colour : L[k]) + ' ' + ((me.look[k] || 0) + 1) + '/' + n; avatar($('pv'), me.look, $('name').value || '?'); }
      prev.type = next.type = 'button'; prev.setAttribute('aria-label', L[k] + ' -'); next.setAttribute('aria-label', L[k] + ' +');
      prev.onclick = function () { me.look[k] = ((me.look[k] || 0) - 1 + n) % n; show(); };
      next.onclick = function () { me.look[k] = ((me.look[k] || 0) + 1) % n; show(); };
      show();
    });
    avatar($('pv'), me.look, me.name || '?');
  }
  $('rnd').onclick = function () { me.look = Figur.random(); builder(); };
  $('name').addEventListener('input', function () { if (theme === 'clear') avatar($('pv'), me.look, $('name').value || '?'); });
  $('name').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('go').click(); });
  $('go').onclick = function () {
    var n = $('name').value.trim(), err = $('err');
    if (n.length < 2) { err.hidden = false; err.textContent = T('nameNeeded'); return; }
    $('go').disabled = true;
    link.post('join', { id: me.id, name: n, look: me.look }).then(function (r) {
      $('go').disabled = false;
      if (!r.ok) { err.hidden = false; err.textContent = r.error === 'name' ? T('nameBad') : (r.error || 'Error'); return; }
      err.hidden = true; me.name = n; joined = true; save(); room();
    });
  };
  $('edit').onclick = builder;

  // ---------- room ----------
  function room() {
    $('build').hidden = true; $('room').hidden = false;
    avatar($('mini'), me.look, me.name); $('myname').textContent = me.name; $('edit').textContent = T('change');
    draw(true);
  }
  function wait(big, small) { var p = $('panel'); p.innerHTML = ''; var w = el('div', 'wait', null, p); el('div', 'big', big, w); if (small) el('p', 'muted', small, w); return w; }
  var drawn = '';
  function draw(force) {
    if (!S || !joined || $('room').hidden) return;
    var s = talk.slides[S.slide], ph = S.step.phase, si = S.slide, L = S.live || {};
    // Rebuild only when the slide or phase changes; live numbers update in place
    var sig = si + ':' + ph + ':' + (S.spotlight ? JSON.stringify(S.spotlight) : '');
    var fresh = force || sig !== drawn; drawn = sig;
    var P = $('panel');
    if (ph === 'spotlight' && S.spotlight) {
      if (!fresh) return;
      if (S.spotlight.id === me.id) { var w = wait('★ ' + T('spotYou'), ''); w.classList.add('you'); if (navigator.vibrate) navigator.vibrate([80, 60, 160]); }
      else wait(T('drawing'), T('look'));
      return;
    }
    var fn = UI[s.type]; if (!fn) { if (fresh) wait(T('inRoom'), T('look')); return; }
    fn(s, si, ph, L, fresh, P);
  }
  function head(P, s) { el('h2', null, s.question || s.title || '', P); }
  function color(k) { return 'var(--c' + (k % 6) + ')'; }

  var tapN = 0, tapTimer = null, tapSlide = -1;
  function flushTaps() { if (!tapN) return; var n = Math.min(25, tapN); tapN -= n; link.post('tap', { id: me.id, slide: tapSlide, n: n }); }
  function tapButton(P, si, label, col) {
    var b = el('button', 'tap', label, P), cnt = el('div', 'tapn', '', P), mineN = 0; b.type = 'button';
    if (col) b.style.setProperty('--tc', col);
    var hit = function (e) { e.preventDefault(); tapN++; mineN++; tapSlide = si; cnt.textContent = mineN; b.classList.add('hit'); setTimeout(function () { b.classList.remove('hit'); }, 70); if (navigator.vibrate) navigator.vibrate(8); };
    b.addEventListener('pointerdown', hit);
    if (!tapTimer) tapTimer = setInterval(flushTaps, 250);
  }

  var UI = {
    poll: function (s, si, ph, L, fresh, P) {
      var t = L.tally || [], tot = t.reduce(function (a, b) { return a + b; }, 0), my = mine.ans[si];
      if (fresh) {
        P.innerHTML = ''; head(P, s); var box = el('div', 'choices', null, P);
        (s.options || []).forEach(function (o, k) {
          var b = el('button', 'choice', null, box); b.type = 'button'; b.style.setProperty('--oc', color(k));
          el('i', 'fill', null, b); el('div', 'k', String.fromCharCode(65 + k), b); el('span', null, o, b); el('b', 'pc', '', b);
          b.onclick = function () {
            if (ph !== 'open') return;
            mine.ans[si] = k; save(); draw(true);
            link.post('answer', { id: me.id, slide: si, value: k }).then(function (r) { if (!r.ok) rejoin(); });
          };
        });
        el('p', 'note', '', P);
      }
      var bs = P.querySelectorAll('.choice'), note = P.querySelector('.note'), rev = ph !== 'open';
      bs.forEach(function (b, k) {
        b.classList.toggle('sel', my === k);
        if (rev) { var pc = tot ? Math.round(t[k] / tot * 100) : 0; b.querySelector('.fill').style.width = pc + '%'; b.querySelector('.pc').textContent = pc + '%'; }
        if (rev && s.type === 'quiz') { b.classList.toggle('right', k === s.correct); b.classList.toggle('wrong', k !== s.correct); }
        b.disabled = rev;
      });
      if (!rev) note.textContent = my != null ? T('voted') : T('vote');
      else if (s.type === 'quiz') { note.className = 'note' + (my === s.correct ? ' good' : ''); note.textContent = my == null ? T('noAns') : (my === s.correct ? T('rightAns') : T('wrongAns')) + (s.explain ? ' ' + s.explain : ''); }
      else note.textContent = T('closed');
    },
    scale: function (s, si, ph, L, fresh, P) {
      var min = s.min == null ? 0 : s.min, max = s.max == null ? 10 : s.max, my = mine.ans[si], rev = ph !== 'open';
      if (fresh) {
        P.innerHTML = ''; head(P, s);
        var v = el('div', 'scale-v', my != null ? String(my) : '?', P), r = el('input', null, null, P);
        r.type = 'range'; r.min = min; r.max = max; r.step = 1; r.value = my != null ? my : Math.round((min + max) / 2); r.disabled = rev;
        var lb = el('div', 'scale-l', null, P); el('span', null, (s.labels || [])[0] || String(min), lb); el('span', null, (s.labels || [])[1] || String(max), lb);
        var send = function () {
          var x = Number(r.value); mine.ans[si] = x; save(); v.textContent = x; note.textContent = T('voted');
          link.post('answer', { id: me.id, slide: si, value: x }).then(function (q) { if (!q.ok) rejoin(); });
        };
        r.addEventListener('input', function () { v.textContent = r.value; });
        r.addEventListener('change', send);
        var note = el('p', 'note', my != null ? T('voted') : T('vote'), P);
        if (!rev) { var b = el('button', 'main', T('scaleSend'), P); b.type = 'button'; b.onclick = send; }
      }
      if (rev) { var st = L.stats || {}; P.querySelector('.note').textContent = T('avg') + ': ' + (st.avg == null ? '-' : st.avg) + (my != null ? '  |  ' + me.name + ': ' + my : ''); }
    },
    applause: function (s, si, ph, L, fresh, P) {
      if (!fresh) { var tn = P.querySelector('.note'); if (tn) tn.textContent = T('total') + ': ' + (L.total || 0); return; }
      P.innerHTML = ''; head(P, s);
      if (ph === 'ready') { wait(T('ready'), T('tapHint')); return; }
      if (ph === 'go') { tapButton(P, si, '👏', null); el('p', 'note', T('tapHint'), P); return; }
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
        var d = el('div', 'q', null, list), p = el('p', null, q.text, d); el('small', null, q.name + (L.pinned === q.id ? '  ★' : ''), p);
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
      if (!fresh) return;
      var r = S.rank || { list: [], of: 0 }, x = r.list.find(function (p) { return p.id === me.id; });
      P.innerHTML = ''; var d = el('div', 'wait rank', null, P);
      if (!x) { el('div', 'big', T('thanks'), d); return; }
      el('p', 'muted', T('place'), d); el('b', null, String(x.place), d); el('p', 'muted', T('of') + ' ' + r.list.length + '  |  ' + x.score + '/' + r.of + ' ' + T('points'), d);
    },
    end: function (s, si, ph, L, fresh) { if (fresh) { var w = wait(T('thanks'), s.subtitle || ''); if (s.link) { var a = el('a', 'main', s.link.replace(/^https?:\/\//, ''), w); a.href = s.link; a.target = '_blank'; a.rel = 'noopener'; } } }
  };
  UI.quiz = UI.poll;

  var rejoining = false;
  function rejoin() {
    if (rejoining || !me.name) return; rejoining = true;
    link.post('join', { id: me.id, name: me.name, look: me.look }).then(function () { rejoining = false; });
  }
  function onState(st) {
    S = st;
    if (st.theme !== theme) {
      theme = st.theme; document.documentElement.setAttribute('data-theme', theme);
      var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
      if (!$('build').hidden) builder(); else if (joined) { avatar($('mini'), me.look, me.name); draw(true); }
    }
    draw(false);
  }

  document.body.insertAdjacentHTML('afterbegin', Avatar.defs());
  link.talk().then(function (t) {
    talk = t; T = MeydanText(t.lang); document.documentElement.lang = t.lang || 'en';
    key = (t.title || 'talk').slice(0, 40); mine = store('mine.' + key) || mine;
    theme = t.theme || 'pixel'; document.documentElement.setAttribute('data-theme', theme);
    var firstStatus = true;
    link.watch('phone', onState, function (ok) {
      $('off').hidden = ok; $('off').textContent = 'Offline…';
      if (ok && me.name && !firstStatus) rejoin(); firstStatus = false;
    });
    if (me.name && !demo) { joined = true; rejoin(); room(); } else builder();
  });
})();
