/* Open Meydan remote: the presenter's phone. Next/back, notes, spotlight, pinning questions, style switch. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  var KEY = decodeURIComponent((location.hash.match(/k=([^&]+)/) || [])[1] || '');
  try { if (!KEY) KEY = sessionStorage.getItem('meydan.key') || ''; } catch (e) { }
  var link, talk, steps, S, started = null;
  var KIND = { title: 'Title', text: 'Text', image: 'Image', end: 'End', poll: 'Poll', quiz: 'Quiz', scale: 'Scale', applause: 'Applause meter', tug: 'Tug of war', qa: 'Questions', words: 'Word cloud', timer: 'Timer', leaderboard: 'Leaderboard' };

  function start() {
    link = new MeydanLink({ key: KEY });
    if (!link.demo && !KEY) { $('lock').hidden = false; return; }
    link.talk().then(function (t) {
      talk = t; steps = MeydanCore_build(t);
      try { sessionStorage.setItem('meydan.key', KEY); } catch (e) { }
      $('lock').hidden = true; $('rc').hidden = false;
      link.watch('remote', render, function (ok) { if (!ok && !link.demo) $('pos').textContent = 'Offline'; });
      buildStatic();
    });
  }
  // Same expansion as core.js, kept tiny so the remote needs no extra file
  function MeydanCore_build(t) {
    var P = { title: 1, image: 1, end: 1, poll: 2, quiz: 2, scale: 2, applause: 3, tug: 3, qa: 1, words: 1, timer: 2, leaderboard: 1 }, out = [];
    var NAMES = { poll: ['open', 'reveal'], quiz: ['open', 'reveal'], scale: ['open', 'reveal'], applause: ['ready', 'go', 'result'], tug: ['teams', 'go', 'result'], timer: ['ready', 'run'] };
    t.slides.forEach(function (s, si) {
      if (s.type === 'text') { for (var f = 0; f <= (s.points || []).length; f++) out.push({ si: si, label: (s.title || 'Text') + (f ? ' +' + f : '') }); return; }
      var n = P[s.type] || 0, nm = NAMES[s.type];
      for (var k = 0; k < n; k++) out.push({ si: si, label: (s.question || s.title || KIND[s.type]) + (nm ? ' (' + nm[k] + ')' : '') });
      if ((s.type === 'poll' || s.type === 'quiz' || s.type === 'scale') && s.spotlight) out.push({ si: si, label: 'Spotlight' });
    });
    return out;
  }
  function cmd(c, arg) { return link.post('cmd', { cmd: c, arg: arg }).then(function (r) { if (!r.ok && r.error === 'key') { $('rc').hidden = true; $('lock').hidden = false; } return r; }); }
  function buildStatic() {
    var ol = $('steps'); ol.innerHTML = '';
    steps.forEach(function (s, i) { var li = el('li', null, s.label, ol); li.onclick = function () { cmd('goto', i); }; });
    var th = $('themes'); th.innerHTML = '';
    [['pixel', 'Night'], ['meydan', 'Meydan'], ['gameboy', 'Game Boy'], ['classic', 'Classic'], ['reddot', 'Red Dot'], ['business', 'Business']].forEach(function (x) {
      var b = el('button', null, x[1], th); b.type = 'button'; b.dataset.t = x[0]; b.onclick = function () { cmd('theme', x[0]); };
    });
  }
  function render(st) {
    S = st; if (!steps) return;
    if (st.cur > 0 && !started) started = Date.now();
    var s = talk.slides[st.slide], L = st.live || {};
    $('pos').textContent = (st.cur + 1) + ' / ' + st.n; $('people').textContent = st.count + ' people';
    $('kind').textContent = KIND[s.type] + (st.step.phase && st.step.phase !== 'show' ? ' | ' + st.step.phase : '');
    $('title').textContent = s.question || s.title || '';
    $('notes').textContent = s.notes || '';
    var lv = $('live'); lv.innerHTML = '';
    if (L.tally) {
      var tot = L.tally.reduce(function (a, b) { return a + b; }, 0);
      s.options.forEach(function (o, k) {
        var d = el('div', null, (s.type === 'quiz' && k === s.correct ? '✓ ' : '') + o + ': ' + L.tally[k], lv), b = el('div', 'bar', null, lv);
        el('i', null, null, b).style.width = (tot ? L.tally[k] / tot * 100 : 0) + '%';
      });
    }
    if (L.stats) el('div', null, L.stats.n + ' answers, average ' + (L.stats.avg == null ? '-' : L.stats.avg), lv);
    if (s.type === 'applause') el('div', null, (L.total || 0) + ' claps from ' + (L.n || 0) + ' people', lv);
    if (s.type === 'tug') el('div', null, (s.teams || ['A', 'B'])[0] + ' ' + (L.size || [0])[0] + ' people, ' + (L.pull || [0])[0] + ' taps | ' + (s.teams || ['A', 'B'])[1] + ' ' + (L.size || [0, 0])[1] + ' people, ' + (L.pull || [0, 0])[1] + ' taps', lv);
    if (L.words) el('div', null, L.words.slice(0, 12).map(function (w) { return w.w + ' ' + w.n; }).join(', ') || 'No words yet', lv);
    if (st.spotlight) el('div', null, '★ ' + (st.spotlight.none ? 'nobody in the draw' : st.spotlight.name), lv);

    var ex = $('extra'); ex.innerHTML = '';
    if (s.type === 'qa') {
      (L.items || []).forEach(function (q) {
        var d = el('div', 'q', null, ex), p = el('p', null, q.text + ' ', d); el('small', null, q.name + ' | ' + q.votes + ' votes', p);
        var b = el('button', L.pinned === q.id ? 'on' : '', L.pinned === q.id ? 'Pinned' : 'Pin', d); b.type = 'button'; b.onclick = function () { cmd('pin', q.id); };
      });
      if (!(L.items || []).length) el('p', null, 'No questions yet.', ex);
    }
    if (st.step.phase === 'spotlight' || s.type === 'poll' || s.type === 'quiz' || s.type === 'scale' || s.type === 'applause') {
      var db = el('button', null, st.spotlight ? '★ Draw again' : '★ Draw someone', ex); db.type = 'button'; db.onclick = function () { cmd('draw'); };
    }
    document.querySelectorAll('#steps li').forEach(function (li, i) { li.classList.toggle('cur', i === st.cur); if (i === st.cur && document.querySelector('details[open] #steps')) li.scrollIntoView({ block: 'nearest' }); });
    document.querySelectorAll('#themes button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === st.theme); });
    $('sound').textContent = 'Sound: ' + (st.sound ? 'on' : 'off'); $('sound').classList.toggle('on', st.sound);
    $('black').classList.toggle('on', st.black);
    var pl = $('plist'), key = (st.people || []).map(function (p) { return p.id + p.name; }).join();
    if (pl.dataset.k !== key) {
      pl.dataset.k = key; pl.innerHTML = '';
      (st.people || []).forEach(function (p) {
        var d = el('div', null, null, pl); el('span', null, p.name, d);
        var b = el('button', null, 'Remove', d); b.type = 'button'; b.onclick = function () { if (confirm('Remove ' + p.name + '?')) cmd('kick', p.id); };
      });
    }
  }
  setInterval(function () {
    if (!started) return; var s = Math.floor((Date.now() - started) / 1000);
    $('clock').textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }, 1000);
  $('next').onclick = function () { cmd('next'); if (navigator.vibrate) navigator.vibrate(15); };
  $('prev').onclick = function () { cmd('prev'); };
  $('sound').onclick = function () { cmd('sound', S && S.sound ? 0 : 1); };
  $('black').onclick = function () { cmd('black'); };
  $('reset').onclick = function () { if (confirm('Reset the room? Everyone has to join again.')) cmd('reset'); };
  $('unlock').onclick = function () { KEY = $('key').value.trim(); start(); };
  addEventListener('keydown', function (e) {
    if (/INPUT/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); cmd('next'); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); cmd('prev'); }
  });
  start();
})();
