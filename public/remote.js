/* Open Meydan remote: the presenter's phone. Next and back, notes and extra questions, answer clocks, spotlight,
   people (hide names, line someone up for the draw, remove), test audience, worlds, sound and the exam. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, el = MeydanPresenter.el;
  var KEY = decodeURIComponent((location.hash.match(/k=([^&]+)/) || [])[1] || '');
  try { if (!KEY) KEY = sessionStorage.getItem('meydan.key') || ''; } catch (e) { }
  var link, talk, P, steps, S, tab = 'now', exam = false, filter = '';

  function start() {
    link = new MeydanLink({ key: KEY, full: true });
    link.whoami().then(function (w) {
      if (!w.admin) { lock(); return; }
      exam = !!w.exam;
      return link.talk().then(function (t) {
        talk = t; P = MeydanPresenter.text(t.lang); steps = MeydanPresenter.labels(t, P); document.documentElement.lang = t.lang || 'en';
        try { if (KEY) sessionStorage.setItem('meydan.key', KEY); } catch (e) { }
        $('lock').hidden = true; $('rc').hidden = false;
        build();
        link.watch('remote', render, function (ok) { warn(ok ? '' : P.offline); });
      });
    });
  }
  function lock() {
    var Q = MeydanPresenter.text((navigator.language || 'en').slice(0, 2));
    $('lock').hidden = false; $('rc').hidden = true; $('lockT').textContent = Q.lock; $('key').placeholder = Q.key; $('unlock').textContent = Q.open; $('loginA').textContent = Q.login;
  }
  function cmd(c, arg) { return link.post('cmd', { cmd: c, arg: arg }).then(function (r) { if (!r.ok && r.error === 'key') lock(); return r; }); }
  function btn(parent, label, fn, cls) { var b = el('button', cls || '', label, parent); b.type = 'button'; b.onclick = fn; return b; }
  var warnMsg = '';
  function warn(m) { warnMsg = m; var w = $('warn'); w.hidden = !m; w.textContent = m; }

  function build() {
    var tb = $('tabs'); tb.innerHTML = '';
    [['now', P.now], ['steps', P.steps], ['people', P.people], ['room', P.room]].forEach(function (x) {
      btn(tb, x[1], function () { tab = x[0]; showTab(); }, '').dataset.t = x[0];
    });
    $('next').textContent = P.next + ' ›'; $('prev').setAttribute('aria-label', P.back);
    $('find').placeholder = P.search; $('find').oninput = function () { filter = this.value.trim().toLowerCase(); peopleList(true); };
    $('xsum').textContent = P.extra;
    var ol = $('steps'); ol.innerHTML = '';
    steps.forEach(function (s, i) {
      var li = el('li', (s.chapter ? 'chap ' : '') + (s.first ? 'first' : 'sub'), null, ol); el('small', null, s.kind, li); el('span', null, s.label, li);
      li.onclick = function () { cmd('goto', i); tab = 'now'; showTab(); };
    });
    showTab();
  }
  function showTab() {
    document.querySelectorAll('[data-tab]').forEach(function (s) { s.hidden = s.dataset.tab !== tab; });
    document.querySelectorAll('#tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === tab); });
    if (tab === 'steps') { var c = document.querySelector('#steps li.cur'); if (c) c.scrollIntoView({ block: 'center' }); }
    if (S) render(S, true);
  }

  var lastSig = '';
  function render(st, force) {
    S = st; if (!steps) return;
    var s = talk.slides[st.slide], ph = st.step.phase, sv = st.server || {};
    $('pos').textContent = (st.cur + 1) + ' / ' + st.n;
    $('people').textContent = (st.online != null ? st.online + ' ' + P.online + ' · ' : '') + st.count + ' ' + P.inRoom;
    var dot = $('dot'); dot.className = 'dot ' + (sv.controlling ? 'ok' : sv.stages ? 'half' : 'bad'); dot.title = (sv.stages || 0) + ' ' + P.status;
    if (!warnMsg || warnMsg === P.noStage || warnMsg === P.sndBlocked) warn(!sv.stages && !link.demo ? P.noStage : st.snd === 'blocked' ? P.sndBlocked : '');
    $('kind').textContent = P.kind[s.type] + (ph && ph !== 'show' ? ' · ' + (P.phase[ph] || ph) : '') + (st.chapter && st.chapter.k >= 0 ? ' · Level ' + (st.chapter.k + 1) : '');
    $('title').textContent = s.question || s.title || '';
    MeydanPresenter.results($('live'), st, s, P, talk.lang);
    var sig = st.cur + '|' + JSON.stringify(st.live && { c: st.live.closed, e: st.live.endsAt, i: st.live.items, p: st.live.pinned }) + '|' + JSON.stringify(st.spotlight) + tab;
    if (force || sig !== lastSig) { lastSig = sig; tools(st, s, ph); }
    $('notes').textContent = s.notes || ''; $('notes').hidden = !s.notes;
    var xs = Array.isArray(s.extra) ? s.extra : s.extra ? [s.extra] : [];
    $('xbox').hidden = !xs.length; var xt = $('xtra'); xt.innerHTML = ''; xs.forEach(function (q) { el('p', null, q, xt); });
    document.querySelectorAll('#steps li').forEach(function (li, i) { li.classList.toggle('cur', i === st.cur); li.classList.toggle('past', i < st.cur); });
    $('next').disabled = st.cur >= st.n - 1; $('prev').disabled = st.cur === 0;
    if (tab === 'people') peopleList(force);
    if (tab === 'room') roomTab(st, force);
  }
  // Buttons that belong to the current slide
  function tools(st, s, ph) {
    var box = $('tools'); box.innerHTML = ''; var L = st.live || {}, row;
    if (MeydanCore.VOTE[s.type] && ph === 'open') {
      row = el('div', 'row', null, box); el('span', 'lab', P.timer, row);
      [15, 30, 60, 90].forEach(function (n) { btn(row, n + ' s', function () { cmd('timer', n); }, L.endsAt && !L.closed ? '' : 'soft'); });
      row = el('div', 'row', null, box);
      if (L.endsAt && !L.closed) btn(row, P.stop, function () { cmd('timerstop'); });
      btn(row, L.closed ? P.reopen : P.close, function () { cmd(L.closed ? 'timerstop' : 'close'); }, L.closed ? 'on' : 'warn');
    }
    if (MeydanCore.VOTE[s.type] || s.type === 'applause' || s.type === 'tug' || s.type === 'reflect' || ph === 'spotlight') {
      row = el('div', 'row', null, box);
      btn(row, '★ ' + (st.spotlight ? P.again : P.draw), function () { cmd('draw'); }, 'gold');
      if (st.spotlight) btn(row, P.undraw, function () { cmd('undraw'); });
      var f = (st.people || []).find(function (p) { return p.forced; }); if (f) el('span', 'lab', '★ ' + f.name, row);
    }
    if (ph !== 'show' || s.type === 'text') { row = el('div', 'row', null, box); btn(row, P.skip + ' »', function () { cmd('skip'); }, 'soft'); }
    var ex = $('extra'); ex.innerHTML = '';
    if (s.type === 'qa') {
      (L.items || []).forEach(function (q) {
        var d = el('div', 'q', null, ex), p = el('p', null, q.text + ' ', d); el('small', null, (q.name || '–') + ' · ▲ ' + q.votes, p);
        btn(d, L.pinned === q.id ? P.pinned : P.pin, function () { cmd('pin', q.id); }, L.pinned === q.id ? 'on' : '');
        btn(d, P.hide, function () { cmd('hideq', q.id); }, 'soft');
      });
      if (!(L.items || []).length) el('p', 'muted', P.noQ, ex);
    }
  }

  // ---------- people ----------
  var pKey = '';
  function peopleList(force) {
    var list = (S.people || []).slice(), key = JSON.stringify(list.map(function (p) { return [p.id, p.name, p.on, p.hidden, p.noDraw, p.forced, p.score, p.opt]; })) + filter + JSON.stringify(S.banned);
    if (!force && key === pKey) return; pKey = key;
    var bb = $('botbox'); bb.innerHTML = ''; var bots = list.filter(function (p) { return p.bot; }).length;
    var r = el('div', 'row', null, bb); el('b', 'lab', P.bots + (bots ? ' (' + bots + ')' : ''), r);
    [10, 30, 100].forEach(function (n) { btn(r, '+' + n, function () { cmd('bots', n); }); });
    if (bots) btn(r, P.removeBots, function () { cmd('bots', 0); }, 'warn');
    list.sort(function (a, b) { return (b.on - a.on) || (b.score - a.score) || String(a.real || a.name).localeCompare(String(b.real || b.name)); });
    var shown = list.filter(function (p) { return !filter || String(p.real || p.name || '').toLowerCase().indexOf(filter) >= 0; });
    $('pcount').textContent = shown.length + ' / ' + list.length;
    var pl = $('plist'); pl.innerHTML = '';
    shown.slice(0, 300).forEach(function (p) {
      var d = el('div', 'person' + (p.on ? '' : ' off') + (p.forced ? ' forced' : ''), null, pl);
      var f = el('div', 'pf', null, d); f.innerHTML = '<div class="fg" data-state="idle">' + Figur.svg(p.look) + '</div>';
      var info = el('div', 'pi', null, d), n = el('b', null, (p.hidden ? '(' + (p.real || '?') + ')' : p.name || '?'), info);
      var tags = [];
      if (p.score) tags.push('★' + p.score); if (p.bot) tags.push(P.bot); if (!p.opt) tags.push(P.optOut); if (p.noDraw) tags.push(P.noDraw); if (p.forced) tags.push(P.forced);
      el('small', null, tags.join(' · '), info);
      var acts = el('div', 'acts', null, d);
      btn(acts, '★', function () { cmd('force', p.id); }, p.forced ? 'gold' : 'soft').title = P.force;
      btn(acts, p.hidden ? '👁' : '🙈', function () { cmd('hide', p.id); }, 'soft').title = p.hidden ? P.showName : P.hideName;
      btn(acts, p.noDraw ? '🎲̸' : '🎲', function () { cmd('nodraw', p.id); }, p.noDraw ? 'on' : 'soft').title = p.noDraw ? P.canDraw : P.noDraw;
      btn(acts, '✕', function () { if (confirm(P.confirmRemove.replace('{n}', p.real || p.name))) cmd('kick', p.id); }, 'warn').title = P.remove;
    });
    var bl = $('blist'); bl.innerHTML = ''; $('banT').hidden = !(S.banned || []).length; $('banT').textContent = P.removed;
    (S.banned || []).forEach(function (b) { var d = el('div', 'person off', null, bl); el('b', null, b.name || '?', el('div', 'pi', null, d)); btn(el('div', 'acts', null, d), P.restore, function () { cmd('unban', b.id); }); });
  }

  // ---------- room settings ----------
  var rKey = '';
  function roomTab(st, force) {
    var key = JSON.stringify([st.theme, st.names, st.fx, st.size, st.sound, st.sounds, st.black, st.server && st.server.exam]);
    if (!force && key === rKey) return; rKey = key;
    var box = $('roomset'); box.innerHTML = '';
    function group(title) { var c = el('div', 'card', null, box); el('h3', null, title, c); return el('div', 'row', null, c); }
    var r = group(P.world);
    [['pixel', 'Night'], ['meydan', 'Meydan'], ['gameboy', 'Game Boy'], ['classic', 'Classic'], ['business', 'Business']].forEach(function (x) { btn(r, x[1], function () { cmd('theme', x[0]); }, st.theme === x[0] ? 'on' : ''); });
    r = group(P.names); ['off', 'some', 'all'].forEach(function (m) { btn(r, P[m], function () { cmd('names', m); }, st.names === m ? 'on' : ''); });
    r = group(P.size); btn(r, '−', function () { cmd('size', -1); }); el('b', 'lab', (st.size > 0 ? '+' : '') + st.size, r); btn(r, '+', function () { cmd('size', 1); }); btn(r, '0', function () { cmd('size', 0); }, 'soft');
    r = group(P.fx); btn(r, P.fx + ': ' + (st.fx ? P.on : P.off), function () { cmd('fx', st.fx ? 0 : 1); }, st.fx ? 'on' : '');
    r = group(P.sound); btn(r, P.sound + ': ' + (st.sound ? P.on : P.off), function () { cmd('sound', st.sound ? 0 : 1); }, st.sound ? 'on' : '');
    if (st.snd) el('span', 'lab', st.snd === 'ok' ? '✓ ' + P.sndOk : st.snd === 'blocked' ? '⚠ ' + P.sndBlocked : P.sndOff, r);
    r = group(P.sounds); MeydanCore.SOUNDS.forEach(function (c) { btn(r, P.cat[c], function () { cmd('sndcat', c); }, (st.sounds || {})[c] === false ? 'soft strike' : 'on'); });
    r = group(P.black); btn(r, P.black, function () { cmd('black'); }, st.black ? 'on' : '');
    var ex = st.server && st.server.exam;
    if (exam && ex) { r = group(P.exam + ' · ' + ex.n + ' / ' + (ex.open ? '●' : '○')); btn(r, ex.open ? P.examClose : P.examOpen, function () { cmd('exam', ex.open ? 'close' : 'open'); }, ex.open ? 'warn' : 'on'); if (!link.demo) { var a = el('a', 'lab', P.admin + ' ›', r); a.href = '/admin/exam'; } }
    r = group('');
    btn(r, P.restart, function () { if (confirm(P.confirmRestart)) cmd('restart'); });
    btn(r, P.reset, function () { if (confirm(P.confirmReset)) cmd('reset'); }, 'danger');
    if (!link.demo) { var ad = el('a', 'lab', P.admin + ' ›', r); ad.href = '/admin'; }
  }

  setInterval(function () {
    if (!S) return;
    $('clock').textContent = S.startedAt ? MeydanPresenter.clock(S.now - S.startedAt + (Date.now() - recv)) : '0:00';
    if (S.live && S.live.endsAt && tab === 'now') { var b = document.querySelector('#tools .row'); if (b) { var left = Math.max(0, Math.ceil((S.live.endsAt - S.now - (Date.now() - recv)) / 1000)); b.firstChild.textContent = P.timer + (S.live.closed ? '' : ' · ' + left + ' s'); } }
  }, 500);
  var recv = Date.now(), r0 = render; render = function (st, f) { recv = Date.now(); r0(st, f); };
  $('next').onclick = function () { cmd('next'); if (navigator.vibrate) navigator.vibrate(15); };
  $('prev').onclick = function () { cmd('prev'); };
  $('unlock').onclick = function () { KEY = $('key').value.trim(); start(); };
  $('key').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('unlock').click(); });
  addEventListener('keydown', function (e) {
    if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); cmd('next'); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); cmd('prev'); }
  });
  start();
})();
