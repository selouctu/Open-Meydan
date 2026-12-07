/* Open Meydan demo: the whole room runs in this page, with a simulated audience. No server needed. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  // Language: ?lang=de|tr|en, otherwise the browser language
  var Q = new URLSearchParams(location.search);
  var LANG = (Q.get('lang') || (navigator.language || 'en')).slice(0, 2).toLowerCase();
  if (['en', 'de', 'tr'].indexOf(LANG) < 0) LANG = 'en';
  var UI = {
    en: { tag: 'Live demo', about: 'About', you: 'This is you', next: 'Next', back: 'Back', auto: '▶ Autoplay', pause: '❚❚ Pause', on: '♪ On', off: '♪ Off', people: 'people', code: 'Get the code', world: 'World',
      kind: { title: 'Start', text: 'Slides', chapter: 'Chapter', poll: 'Poll', quiz: 'Quiz', scale: 'Scale', estimate: 'Estimate', reflect: 'Reflection', applause: 'Applause meter', tug: 'Tug of war', words: 'Word cloud', qa: 'Questions', timer: 'Timer', leaderboard: 'Leaderboard', end: 'Done', image: 'Image' },
      chapter: 'A new chapter is a new level on the map. Tap Wave on the phone and your character waves.', estimate: 'Type a number on the phone. The reveal lines everyone up along their guesses.', reflect: 'A private question. What you write stays on your phone, the stage only counts who is done.',
      first: 'First pick a name and build your character on the phone. It walks onto the stage.', spot: 'The spotlight draws one person from the room. Maybe you.',
      revQuiz: 'Right answers cheer. Press Next.', rev: 'The results are in. Press Next.', result: 'That was the room. Press Next.',
      title: 'There you are, with a "You" above your head. Press Next to start the tour.', text: 'A normal slide. Each Next reveals one point.',
      poll: 'Tap an answer on the phone and watch your character walk over to it.', quiz: 'Pick the right answer. Fast correct answers win the leaderboard.',
      scale: 'Slide to your number and press Send. You will stand above it.', appGo: 'Tap the big button as fast as you can!', app: 'Get ready to clap. Next starts the meter.',
      tugGo: 'Pull! Tap as fast as you can.', tug: 'Pick a side on the phone. Next starts the game.', words: 'Type up to three words. The common ones grow.',
      qa: 'Ask the speaker something or vote a question up.', timerRun: 'The clock runs on the big screen. Press Next when you are done.', timer: 'A countdown for group work. Next starts it.',
      leaderboard: 'The quiz winners. Your place is on the phone.', end: 'That was the tour. Like it? It is free and open source.', press: 'Press Next.' },
    de: { tag: 'Live-Demo', about: 'Über das Projekt', you: 'Das bist du', next: 'Weiter', back: 'Zurück', auto: '▶ Automatisch', pause: '❚❚ Pause', on: '♪ An', off: '♪ Aus', people: 'Leute', code: 'Zum Code', world: 'Welt',
      kind: { title: 'Start', text: 'Folie', chapter: 'Kapitel', poll: 'Umfrage', quiz: 'Quiz', scale: 'Skala', estimate: 'Schätzfrage', reflect: 'Reflexion', applause: 'Applaus-Meter', tug: 'Tauziehen', words: 'Wortwolke', qa: 'Fragen', timer: 'Timer', leaderboard: 'Bestenliste', end: 'Fertig', image: 'Bild' },
      chapter: 'Ein neues Kapitel ist ein neues Level auf der Karte. Tippe auf dem Handy auf Winken, dann winkt deine Figur.', estimate: 'Tippe auf dem Handy eine Zahl ein. Die Auflösung stellt alle entlang ihrer Schätzung auf.', reflect: 'Eine private Frage. Was du schreibst, bleibt auf deinem Handy. Die Bühne zählt nur, wer fertig ist.',
      first: 'Gib zuerst auf dem Handy deinen Namen ein und bau deine Figur. Sie läuft dann auf die Bühne.', spot: 'Das Spotlight lost eine Person aus dem Saal aus. Vielleicht dich.',
      revQuiz: 'Wer richtig lag, jubelt. Weiter mit „Weiter“.', rev: 'Das Ergebnis steht. Weiter mit „Weiter“.', result: 'So laut war der Saal. Weiter mit „Weiter“.',
      title: 'Da bist du, mit einem „Du“ über dem Kopf. Mit „Weiter“ startet die Tour.', text: 'Eine normale Folie. Jedes „Weiter“ zeigt einen Punkt mehr.',
      poll: 'Tippe auf dem Handy eine Antwort an und sieh zu, wie deine Figur hinläuft.', quiz: 'Wähle die richtige Antwort. Wer schnell richtig liegt, gewinnt die Bestenliste.',
      scale: 'Schieb auf deine Zahl und tippe auf Senden. Du stellst dich darüber.', appGo: 'Tippe so schnell du kannst auf den großen Knopf!', app: 'Mach dich bereit zum Klatschen. „Weiter“ startet das Meter.',
      tugGo: 'Zieh! Tippe so schnell du kannst.', tug: 'Wähle auf dem Handy eine Seite. „Weiter“ startet das Spiel.', words: 'Schreib bis zu drei Wörter. Häufige Wörter wachsen.',
      qa: 'Stell dem Speaker eine Frage oder stimme eine Frage hoch.', timerRun: 'Die Uhr läuft auf der Leinwand. Wenn ihr fertig seid, „Weiter“.', timer: 'Ein Countdown für Gruppenarbeit. „Weiter“ startet ihn.',
      leaderboard: 'Die Quiz-Sieger. Deinen Platz siehst du auf dem Handy.', end: 'Das war die Tour. Gefällt es dir? Es ist kostenlos und Open Source.', press: 'Weiter mit „Weiter“.' },
    tr: { tag: 'Canlı demo', about: 'Proje hakkında', you: 'Bu sensin', next: 'İleri', back: 'Geri', auto: '▶ Otomatik', pause: '❚❚ Durdur', on: '♪ Açık', off: '♪ Kapalı', people: 'kişi', code: 'Koda git', world: 'Dünya',
      kind: { title: 'Başlangıç', text: 'Slayt', chapter: 'Bölüm', poll: 'Anket', quiz: 'Bilgi yarışması', scale: 'Ölçek', estimate: 'Tahmin', reflect: 'Tefekkür', applause: 'Alkışmetre', tug: 'Halat çekme', words: 'Kelime bulutu', qa: 'Sorular', timer: 'Zamanlayıcı', leaderboard: 'Liderlik tablosu', end: 'Bitti', image: 'Görsel' },
      chapter: 'Yeni bir bölüm haritada yeni bir seviyedir. Telefonda El salla’ya bas, karakterin el sallar.', estimate: 'Telefona bir sayı yaz. Sonuçta herkes tahminine göre sıralanır.', reflect: 'Özel bir soru. Yazdıkların telefonunda kalır, sahne sadece kimin bitirdiğini sayar.',
      first: 'Önce telefonda adını yaz ve karakterini oluştur. Karakterin sahneye yürüyecek.', spot: 'Spot ışığı salondan bir kişiyi seçiyor. Belki de seni.',
      revQuiz: 'Doğru bilenler seviniyor. “İleri”ye bas.', rev: 'Sonuçlar belli oldu. “İleri”ye bas.', result: 'Salon böyleydi. “İleri”ye bas.',
      title: 'İşte buradasın, başının üstünde “Sen” yazıyor. Tura başlamak için “İleri”ye bas.', text: 'Normal bir slayt. Her “İleri” bir maddeyi daha gösterir.',
      poll: 'Telefonda bir cevaba dokun ve karakterinin oraya yürüyüşünü izle.', quiz: 'Doğru cevabı seç. Hızlı ve doğru cevaplayanlar liderlik tablosunu kazanır.',
      scale: 'Sayını seç ve Gönder’e bas. Karakterin o sayının üstünde duracak.', appGo: 'Büyük butona olabildiğince hızlı bas!', app: 'Alkışa hazırlan. “İleri” ölçeri başlatır.',
      tugGo: 'Çek! Olabildiğince hızlı bas.', tug: 'Telefonda bir taraf seç. “İleri” oyunu başlatır.', words: 'En fazla üç kelime yaz. Sık yazılanlar büyür.',
      qa: 'Konuşmacıya bir soru sor ya da bir soruya oy ver.', timerRun: 'Süre büyük ekranda işliyor. Bitince “İleri”ye bas.', timer: 'Grup çalışması için geri sayım. “İleri” başlatır.',
      leaderboard: 'Yarışmanın kazananları. Sıralamanı telefonda görebilirsin.', end: 'Tur bu kadar. Beğendin mi? Ücretsiz ve açık kaynak.', press: '“İleri”ye bas.' }
  }[LANG];
  var room, talk, crowd, pending = [], target = 28, sizes = [28, 80, 8], auto = null;

  function rnd(n) { return Math.floor(Math.random() * n); }
  function resize() {
    if (crowd.size > target) crowd.remove(crowd.size - target);
    (function step() { if (crowd.size >= target) return; crowd.add(); setTimeout(step, 120 + rnd(260)); })();
    $('crowdb').textContent = target + ' ' + UI.people;
  }
  function tick() { crowd.tick(); }
  var bots = { forEach: function (fn) { crowd.bots().forEach(fn); } };

  // Autoplay: how long each step stays on screen
  function dwell() {
    var st = room.steps[room.R.cur], s = talk.slides[st.si], ph = st.phase;
    if (s.type === 'text') return st.frag === 0 ? 3500 : 2600;
    if (ph === 'open') return s.type === 'qa' ? 14000 : s.type === 'words' || s.type === 'reflect' ? 11000 : 7500;
    if (ph === 'reveal') return 4500;
    if (ph === 'spotlight') return 5500;
    if (ph === 'go') return (s.seconds || 10) * 1000 + 1500;
    if (ph === 'run') return 7000;
    if (ph === 'ready' || ph === 'teams') return s.type === 'tug' ? 6000 : 2800;
    if (ph === 'result') return 4500;
    return 5000;
  }
  // Feature player: show one interaction on a loop, e.g. for the cards on a project page
  var featT = null, paused = false;
  function clearSlide(si) {
    room.R.people.forEach(function (p) { delete p.answers[si]; delete p.at[si]; });
    delete room.R.data[si]; delete room.R.openedAt[si];
    if (talk.slides[si].type === 'qa') crowd.forget();
  }
  function quickAnswers(si) {
    var s = talk.slides[si];
    bots.forEach(function (b, i) {
      var v = s.type === 'quiz' ? (Math.random() < 0.62 ? s.correct : rnd(s.options.length)) : s.type === 'scale' ? 3 + rnd(6) : s.type === 'estimate' ? Math.round((Number(s.answer) || 100) * (0.5 + Math.random())) : rnd(s.options.length);
      room.answer(b.id, si, v); var p = room.person(b.id); if (p) p.at[si] = 800 + Math.random() * 9000;
    });
  }
  function stepsOf(si) { return room.steps.filter(function (x) { return x.si === si; }); }
  function feature(type) {
    clearTimeout(featT); autoplay(false);
    var spot = type === 'spotlight', si = -1;
    talk.slides.some(function (s, k) { if (spot ? s.spotlight && s.type === 'poll' : s.type === type) { si = k; return true; } return false; });
    if (si < 0) return;
    if (type === 'leaderboard') {
      talk.slides.forEach(function (s, k) { if (s.type === 'quiz') { clearSlide(k); room.cmd('goto', stepsOf(k)[0].i); quickAnswers(k); } });
      room.cmd('goto', stepsOf(si)[0].i); featT = setTimeout(function () { feature(type); }, 9000); return;
    }
    clearSlide(si);
    var list = stepsOf(si);
    if (spot) { room.cmd('goto', list[0].i); quickAnswers(si); list = list.filter(function (x) { return x.phase !== 'open'; }); }
    var k = 0;
    (function play() {
      if (paused) { featT = setTimeout(play, 500); return; }
      if (k >= list.length) { featT = setTimeout(function () { feature(type); }, 3500); return; }
      room.cmd('goto', list[k].i); k++;
      featT = setTimeout(play, Math.min(dwell(), 9000));
    })();
  }
  function autoplay(on) {
    clearTimeout(auto); auto = null; $('auto').classList.toggle('on', on); $('auto').textContent = on ? UI.pause : UI.auto;
    if (!on) return;
    (function next() {
      auto = setTimeout(function () {
        if (room.R.cur >= room.steps.length - 1) {
          if (!document.body.classList.contains('embed')) { autoplay(false); return; }
          room.cmd('reset'); crowd.sync(); crowd.forget(); resize();
        }
        if (!paused) room.cmd('next'); next();
      }, dwell());
    })();
  }

  // A short line under the stage that says what to do right now
  function coachText(s, ph) {
    var me = window.MeydanLocal && MeydanLocal.me;
    if (!me && s.type !== 'end') return UI.first;
    if (ph === 'spotlight') return UI.spot;
    if (ph === 'reveal') return s.type === 'quiz' ? UI.revQuiz : UI.rev;
    if (ph === 'result') return UI.result;
    switch (s.type) {
      case 'applause': return ph === 'go' ? UI.appGo : UI.app;
      case 'tug': return ph === 'go' ? UI.tugGo : UI.tug;
      case 'timer': return ph === 'run' ? UI.timerRun : UI.timer;
    }
    return UI[s.type] || UI.press;
  }
  var lastCoach = '';
  function ui() {
    var st = room.steps[room.R.cur], s = talk.slides[st.si];
    $('pos').textContent = (room.R.cur + 1) + ' / ' + room.steps.length;
    document.querySelectorAll('#themes button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === room.R.theme); });
    $('themeSel').value = room.R.theme;
    var txt = coachText(s, st.phase);
    if (txt !== lastCoach) {
      lastCoach = txt; $('coach').textContent = txt; $('kind').textContent = UI.kind[s.type] || s.type;
      var c = document.querySelector('.coach'); c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash');
    }
    $('cta').hidden = s.type !== 'end';
    $('next').disabled = room.R.cur >= room.steps.length - 1; $('prev').disabled = room.R.cur === 0;
  }
  // Static labels of the page
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-ui]').forEach(function (e) { var v = UI[e.getAttribute('data-ui')]; if (typeof v === 'string') e.textContent = v; });
  $('prev').setAttribute('aria-label', UI.back);
  document.querySelectorAll('.langs a').forEach(function (a) {
    var u = new URLSearchParams(location.search); u.set('lang', a.dataset.l); a.href = '?' + u.toString(); a.classList.toggle('on', a.dataset.l === LANG);
  });
  fetch('demo/talk' + (LANG === 'en' ? '' : '.' + LANG) + '.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (t) {
    talk = t;
    var q = Q;
    if (q.get('embed') === '1') {
      document.body.classList.add('embed');
      var sf = document.getElementById('stage'); sf.setAttribute('data-src', sf.getAttribute('data-src') + '&embed');
      document.getElementById('phone').removeAttribute('data-src');
    }
    if (q.get('theme')) t.theme = q.get('theme');
    room = MeydanCore.createRoom(t, { filter: MeydanFilter });
    crowd = MeydanCrowd.Crowd(room, Figur.random, { lang: LANG });
    window.MeydanLocal = { room: room, crowd: crowd, Core: MeydanCore, assets: 'demo/assets/', onMe: function () { ui(); } };
    room.onChange(ui); ui();
    setTimeout(function () { pending.forEach(handle); pending = []; }, 1300);
    document.querySelectorAll('iframe[data-src]').forEach(function (f) { f.src = f.getAttribute('data-src'); });
    if (q.get('crowd')) target = Math.max(0, Math.min(300, Number(q.get('crowd')) || 0));
    setTimeout(resize, 900);
    setInterval(function () { if (!paused) tick(); }, 350);
    if (q.get('step')) room.cmd('goto', Number(q.get('step')));
    if (q.get('auto') === '1') autoplay(true);
    if (q.get('feature')) setTimeout(function () { feature(q.get('feature')); }, 1200);
  });

  $('next').onclick = function () { room.cmd('next'); };
  $('prev').onclick = function () { room.cmd('prev'); };
  $('auto').onclick = function () { autoplay(!auto); };
  $('crowdb').onclick = function () { target = sizes[(sizes.indexOf(target) + 1) % sizes.length]; resize(); };
  $('themeSel').onchange = function () { room.cmd('theme', this.value); };
  document.querySelectorAll('#themes button').forEach(function (b) { b.onclick = function () { room.cmd('theme', b.dataset.t); }; });
  var sndOn = false;
  $('snd').onclick = function () {
    sndOn = !sndOn; $('snd').textContent = sndOn ? UI.on : UI.off; $('snd').classList.toggle('on', sndOn);
    $('stage').contentWindow.postMessage({ meydan: 'sound', on: sndOn }, location.origin);
  };
  // A page that embeds the demo can steer it: { meydan: 'theme', t: 'meydan' } or { meydan: 'next' }
  function handle(m) {
    if (m.meydan === 'theme') room.cmd('theme', m.t);
    if (m.meydan === 'next') room.cmd('next');
    if (m.meydan === 'goto') room.cmd('goto', Number(m.n) || 0);
    if (m.meydan === 'feature') feature(String(m.type || ''));
    if (m.meydan === 'pause') paused = !!m.on;
  }
  addEventListener('message', function (e) {
    var m = e.data; if (!m || e.origin !== location.origin) return;
    if (!room) { pending.push(m); return; }
    handle(m);
  });

  addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); room.cmd('next'); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); room.cmd('prev'); }
  });
})();
