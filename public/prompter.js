/* Open Meydan prompter: a tab for the presenter's laptop. Big notes, extra questions, what comes next,
   a small live copy of the stage, clocks and results. Steers with the keyboard or a presenter clicker. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, el = MeydanPresenter.el;
  var KEY = decodeURIComponent((location.hash.match(/k=([^&]+)/) || [])[1] || '');
  var link = new MeydanLink({ key: KEY, full: true }), talk, P, steps, S, recv = Date.now(), slideSince = Date.now(), lastSi = -1, showExtra = false;
  var size = 30; try { size = Number(localStorage.getItem('meydan.prompter.size')) || 30; } catch (e) { }
  function cmd(c, arg) { return link.post('cmd', { cmd: c, arg: arg }); }
  function btn(parent, label, fn, cls) { var b = el('button', cls || '', label, parent); b.type = 'button'; b.onclick = fn; return b; }
  link.whoami().then(function (w) {
    if (!w.admin) { $('lock').hidden = false; $('lockT').textContent = MeydanPresenter.text((navigator.language || 'en').slice(0, 2)).lock; return; }
    return link.talk().then(function (t) {
      talk = t; P = MeydanPresenter.text(t.lang); steps = MeydanPresenter.labels(t, P); document.documentElement.lang = t.lang || 'en';
      $('pm').hidden = false; $('tElapsed').textContent = P.elapsed; $('tSlide').textContent = P.slideTime; $('tClock').textContent = P.clock; $('nxT').textContent = P.nextUp;
      $('xT').textContent = P.extra; $('keys').textContent = P.keys; $('next').textContent = P.next + ' ›';
      $('pv').src = '/stage?preview'; fontSize(0);
      link.watch('remote', render, function (ok) { warn(ok ? '' : P.offline); });
    });
  });
  var warnMsg = '';
  function warn(m) { warnMsg = m; $('warn').hidden = !m; $('warn').textContent = m; }
  function fontSize(d) { size = Math.max(16, Math.min(64, size + d)); $('notes').style.fontSize = size + 'px'; $('xtra').style.fontSize = Math.round(size * 0.8) + 'px'; try { localStorage.setItem('meydan.prompter.size', size); } catch (e) { } }
  var toolSig = '';
  function render(st) {
    S = st; recv = Date.now();
    var s = talk.slides[st.slide], ph = st.step.phase, sv = st.server || {};
    if (st.slide !== lastSi) { lastSi = st.slide; slideSince = Date.now(); }
    $('pos').textContent = (st.cur + 1) + ' / ' + st.n;
    $('kind').textContent = P.kind[s.type] + (ph && ph !== 'show' ? ' · ' + (P.phase[ph] || ph) : '') + (st.chapter && st.chapter.k >= 0 ? ' · Level ' + (st.chapter.k + 1) + ': ' + st.chapter.list[st.chapter.k] : '');
    $('people').textContent = (st.online || 0) + ' / ' + st.count;
    $('dot').className = 'dot ' + (sv.controlling ? 'ok' : sv.stages ? 'half' : 'bad');
    if (!warnMsg || warnMsg === P.noStage || warnMsg === P.sndBlocked) warn(!sv.stages ? P.noStage : st.snd === 'blocked' ? P.sndBlocked : '');
    $('title').textContent = s.question || s.title || '';
    var notes = s.notes || '';
    if (s.type === 'text' && s.points) notes = (notes ? notes + '\n\n' : '') + s.points.map(function (p, i) { return (i < st.step.frag ? '✓ ' : '○ ') + p; }).join('\n');
    $('notes').textContent = notes || P.noNotes; $('notes').classList.toggle('empty', !notes);
    var xs = Array.isArray(s.extra) ? s.extra : s.extra ? [s.extra] : [];
    $('extra').hidden = !xs.length || !showExtra; var xt = $('xtra'); xt.innerHTML = ''; xs.forEach(function (q) { el('p', null, q, xt); });
    var nx = steps[st.cur + 1]; $('nx').textContent = nx ? (nx.kind + ': ' + nx.label) : P.end;
    MeydanPresenter.results($('live'), st, s, P, talk.lang);
    var L = st.live || {}, sig = st.cur + '|' + L.closed + '|' + !!L.endsAt + '|' + !!st.spotlight + '|' + xs.length + showExtra;
    if (sig !== toolSig) {
      toolSig = sig; var tb = $('tools'); tb.innerHTML = '';
      if (MeydanCore.VOTE[s.type] && ph === 'open') { [30, 60].forEach(function (n) { btn(tb, '⏱ ' + n + ' s', function () { cmd('timer', n); }); }); btn(tb, L.closed ? P.reopen : P.close, function () { cmd(L.closed ? 'timerstop' : 'close'); }, 'warn'); }
      if (MeydanCore.VOTE[s.type] || s.type === 'applause' || s.type === 'reflect' || ph === 'spotlight') btn(tb, '★ ' + (st.spotlight ? P.again : P.draw), function () { cmd('draw'); }, 'gold');
      if (xs.length) btn(tb, (showExtra ? '− ' : '+ ') + P.extra + ' (' + xs.length + ')', function () { showExtra = !showExtra; render(S); }, showExtra ? 'on' : '');
      btn(tb, P.black, function () { cmd('black'); }, st.black ? 'on' : '');
    }
  }
  setInterval(function () {
    var d = new Date(); $('clock').textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    if (!S) return;
    $('elapsed').textContent = S.startedAt ? MeydanPresenter.clock(S.now - S.startedAt + (Date.now() - recv)) : '0:00';
    $('slidetime').textContent = MeydanPresenter.clock(Date.now() - slideSince);
  }, 500);
  $('next').onclick = function () { cmd('next'); };
  $('prev').onclick = function () { cmd('prev'); };
  $('fplus').onclick = function () { fontSize(2); };
  $('fminus').onclick = function () { fontSize(-2); };
  addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { e.preventDefault(); cmd('next'); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); cmd('prev'); }
    else if (k === 'b' || k === 'B' || k === '.') cmd('black');
    else if (k === 'd' || k === 'D') cmd('draw');
    else if (k === 'c' || k === 'C') cmd('close');
    else if (k === 'e' || k === 'E') { showExtra = !showExtra; if (S) render(S); }
    else if (k === '+' || k === '=') fontSize(2);
    else if (k === '-') fontSize(-2);
  });
})();
