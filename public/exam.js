/* Online exam on the phone: multiple choice with a clock and a progress bar, points right after handing in,
   solutions with explanations once the speaker closes the exam. Uses the name from the room if there is one. */
(function () {
  'use strict';
  var TX = {
    en: { title: 'Exam', closed: 'The exam is not open right now.', wait: 'Wait until the speaker opens it, then reload this page.', name: 'Your first name', start: 'Start',
      q: 'Question', of: 'of', send: 'Hand in', sure: 'Hand in now? You cannot change your answers afterwards.', open: 'unanswered', left: 'left', over: 'Time is up. Hand in now.',
      done: 'Handed in', points: 'points', review: 'Your answers with the solutions', reviewLater: 'The solutions appear here as soon as the speaker closes the exam. Just reload.',
      changed: 'The exam was changed. Please reload the page.', nameBad: 'Please enter your first name.', reload: 'Reload', right: 'right' },
    de: { title: 'Klausur', closed: 'Die Klausur ist gerade nicht offen.', wait: 'Warte, bis der Speaker sie öffnet, und lade die Seite dann neu.', name: 'Dein Vorname', start: 'Los geht’s',
      q: 'Frage', of: 'von', send: 'Abgeben', sure: 'Jetzt abgeben? Danach kannst du nichts mehr ändern.', open: 'offen', left: 'übrig', over: 'Die Zeit ist um. Gib jetzt ab.',
      done: 'Abgegeben', points: 'Punkte', review: 'Deine Antworten mit Lösungen', reviewLater: 'Die Lösungen erscheinen hier, sobald der Speaker die Klausur schließt. Einfach neu laden.',
      changed: 'Die Klausur wurde geändert. Bitte lade die Seite neu.', nameBad: 'Bitte gib deinen Vornamen ein.', reload: 'Neu laden', right: 'richtig' },
    tr: { title: 'Sınav', closed: 'Sınav şu anda açık değil.', wait: 'Konuşmacı açana kadar bekle, sonra sayfayı yenile.', name: 'Adın', start: 'Başla',
      q: 'Soru', of: '/', send: 'Teslim et', sure: 'Şimdi teslim edilsin mi? Sonra cevaplarını değiştiremezsin.', open: 'boş', left: 'kaldı', over: 'Süre doldu. Şimdi teslim et.',
      done: 'Teslim edildi', points: 'puan', review: 'Cevapların ve doğru cevaplar', reviewLater: 'Konuşmacı sınavı kapatınca doğru cevaplar burada görünür. Sayfayı yenile yeter.',
      changed: 'Sınav değişti. Lütfen sayfayı yenile.', nameBad: 'Lütfen adını yaz.', reload: 'Yenile', right: 'doğru' }
  };
  function el(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem('meydan.' + k)); localStorage.setItem('meydan.' + k, JSON.stringify(v)); } catch (e) { return null; } }
  function rid() { var a = 'abcdefghijkmnpqrstuvwxyz23456789', s = '', r = new Uint8Array(16); crypto.getRandomValues(r); for (var i = 0; i < 16; i++) s += a[r[i] % a.length]; return s; }
  var me = store('me') || { id: rid(), name: '' }; if (!store('me')) store('me', me);
  var V = document.getElementById('view'), T = TX.en, X = null, ans = [], startedAt = 0, timer = null;
  function load() {
    Promise.all([fetch('/api/talk').then(function (r) { return r.json(); }), fetch('/api/exam?id=' + me.id, { cache: 'no-store' }).then(function (r) { return r.json(); })]).then(function (r) {
      var talk = r[0]; X = r[1]; T = TX[talk.lang] || TX.en; document.documentElement.lang = talk.lang || 'en';
      if (talk.theme) document.documentElement.setAttribute('data-theme', talk.theme);
      document.title = (X.title || T.title) + ' · ' + (talk.title || '');
      var saved = store('exam.' + (X.v || '')) || {}; ans = saved.a || []; startedAt = saved.t || 0;
      render();
    });
  }
  function save() { store('exam.' + X.v, { a: ans, t: startedAt }); }
  function head(t) { V.innerHTML = ''; el('p', 'eye', X.title || T.title, V); if (t) el('h1', null, t, V); }
  function render() {
    clearInterval(timer);
    if (!X.enabled) { head(T.closed); return; }
    if (X.me) return result();
    if (!X.open) { head(T.closed); el('p', 'muted', T.wait, V); reloadBtn(); return; }
    if (!startedAt) return intro();
    sheet();
  }
  function reloadBtn() { var b = el('button', 'main', T.reload, V); b.type = 'button'; b.onclick = load; }
  function intro() {
    head(X.title || T.title); if (X.intro) el('p', 'muted', X.intro, V);
    var info = []; info.push(X.questions.length + ' ' + T.q + (X.questions.length > 1 && T.q === 'Question' ? 's' : '')); if (X.minutes) info.push(X.minutes + ' min');
    el('p', 'note', info.join(' · '), V);
    var lab = el('label', 'field', null, V); el('span', null, T.name, lab); var ni = el('input', null, null, lab); ni.value = me.name || ''; ni.maxLength = 24;
    var err = el('p', 'err', '', V); err.hidden = true;
    var b = el('button', 'main', T.start, V); b.type = 'button';
    b.onclick = function () { var n = ni.value.trim(); if (n.length < 2) { err.hidden = false; err.textContent = T.nameBad; return; } me.name = n; store('me', Object.assign(store('me') || {}, { id: me.id, name: n })); startedAt = Date.now(); save(); sheet(); };
  }
  function sheet() {
    V.innerHTML = ''; var qs = X.questions;
    var pr = el('div', 'prog', null, V), t = el('div', 't', null, pr), cnt = el('span', null, '', t), clk = el('span', null, '', t), bar = el('i', null, null, el('div', 'b', null, pr));
    function upd() {
      var n = ans.filter(function (x) { return x != null; }).length; cnt.textContent = n + ' / ' + qs.length; bar.style.width = (n / qs.length * 100) + '%';
      if (X.minutes) { var left = Math.max(0, startedAt + X.minutes * 60000 - Date.now()), s = Math.ceil(left / 1000); clk.textContent = left ? Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2) + ' ' + T.left : T.over; clk.className = s < 60 ? 'low' : ''; }
    }
    qs.forEach(function (q, i) {
      var d = el('div', 'qq', null, V); el('span', 'n', T.q + ' ' + (i + 1) + ' ' + T.of + ' ' + qs.length, d); el('h2', null, q.q, d);
      var box = el('div', 'choices', null, d);
      q.options.forEach(function (o, k) {
        var b = el('button', 'choice' + (ans[i] === k ? ' sel' : ''), null, box); b.type = 'button'; b.style.setProperty('--oc', 'var(--c' + (k % 6) + ')');
        el('div', 'k', String.fromCharCode(65 + k), b); el('span', null, o, b);
        b.onclick = function () { ans[i] = k; save(); box.querySelectorAll('.choice').forEach(function (x, j) { x.classList.toggle('sel', j === k); }); upd(); };
      });
    });
    var err = el('p', 'err', '', V); err.hidden = true;
    var send = el('button', 'main', T.send, V); send.type = 'button';
    send.onclick = function () {
      var open = qs.length - ans.filter(function (x) { return x != null; }).length;
      if (!confirm(T.sure + (open ? '\n(' + open + ' ' + T.open + ')' : ''))) return;
      send.disabled = true;
      fetch('/api/exam', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: me.id, name: me.name, v: X.v, a: qs.map(function (q, i) { return ans[i] == null ? null : ans[i]; }) }) })
        .then(function (r) { return r.json(); }).then(function (r) {
          send.disabled = false;
          if (r.ok || r.error === 'done') return load();
          err.hidden = false; err.textContent = r.error === 'changed' ? T.changed : r.error === 'name' ? T.nameBad : r.error === 'closed' ? T.closed : 'Error';
        });
    };
    upd(); timer = setInterval(upd, 1000);
  }
  function result() {
    head(T.done); var sc = el('div', 'score', null, V); el('b', null, X.me.score + ' / ' + X.me.of, sc); el('p', 'muted', T.points, sc);
    if (!X.me.review) { el('p', 'note', T.reviewLater, V); reloadBtn(); return; }
    el('h2', null, T.review, V);
    X.me.review.forEach(function (q, i) {
      var d = el('div', 'qq', null, V); el('span', 'n', T.q + ' ' + (i + 1), d); el('h2', null, q.q, d); var box = el('div', 'choices', null, d), mine = X.me.a[i];
      q.options.forEach(function (o, k) {
        var b = el('div', 'choice' + (k === q.correct ? ' ok' : k === mine ? ' no' : ''), null, box); b.style.setProperty('--oc', 'var(--c' + (k % 6) + ')');
        el('div', 'k', String.fromCharCode(65 + k), b); el('span', null, o + (k === mine ? '  ←' : ''), b);
      });
      if (q.explain) el('p', 'ex', q.explain, d);
    });
  }
  load();
})();
