/* Open Meydan demo: the whole room runs in this page, with a simulated audience. No server needed. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var NAMES = ['Ayşe', 'Jonas', 'Lina', 'Mateo', 'Priya', 'Kenji', 'Amara', 'Yusuf', 'Sofia', 'Noah', 'Fatima', 'Lukas', 'Mei', 'Omar', 'Elif',
    'Leon', 'Zara', 'Emre', 'Hana', 'David', 'Nia', 'Can', 'Inès', 'Malik', 'Sara', 'Theo', 'Aylin', 'Ravi', 'Maya', 'Jamal', 'Clara', 'Tariq',
    'Yara', 'Felix', 'Leyla', 'Arjun', 'Emma', 'Bilal', 'Chloé', 'Kofi', 'Ida', 'Selin', 'Marco', 'Rania', 'Oskar', 'Asha', 'Deniz', 'Paul',
    'Nour', 'Hugo', 'Esra', 'Kai', 'Lea', 'Samir', 'Mia', 'Tomás', 'Zeynep', 'Ben', 'Amina', 'Erik'];
  var WORDS = ['inspiring', 'short', 'funny', 'honest', 'clear', 'personal', 'bold', 'interactive', 'stories', 'surprising', 'warm', 'useful', 'energy', 'short', 'stories', 'honest', 'funny'];
  var QUESTIONS = ['Can I use this for a school class?', 'How do I put my own slides in?', 'Does it work without internet in the room?', 'Can I change the colours to match our brand?', 'What happens if 1,000 people join?'];
  var room, talk, pending = [], bots = [], target = 28, sizes = [28, 80, 8], auto = null;

  function rnd(n) { return Math.floor(Math.random() * n); }
  function addBot(i) {
    var id = 'bot' + String(i).padStart(3, '0') + Math.random().toString(36).slice(2, 8);
    var b = { id: id, name: NAMES[i % NAMES.length] + (i >= NAMES.length ? ' ' + String.fromCharCode(65 + Math.floor(i / NAMES.length) - 1) + '.' : ''), look: Figur.random(), zeal: 0.4 + Math.random() * 0.6, bias: Math.random() };
    if (room.join(b.id, b.name, b.look).ok) { room.setOnline(b.id, true); bots.push(b); }
  }
  function resize() {
    while (bots.length > target) { var b = bots.pop(); room.cmd('kick', b.id); }
    var need = target - bots.length, k = 0, start = bots.length;
    (function step() { if (k >= need || bots.length >= target) return; addBot(start + k); k++; setTimeout(step, 120 + rnd(260)); })();
    $('crowdb').textContent = target + ' people';
  }

  // Each bot takes part at its own pace
  var asked = {};
  function tick() {
    var st = room.steps[room.R.cur], s = talk.slides[st.si], si = st.si, ph = st.phase, d = room.R.data[si] || {};
    bots.forEach(function (b) {
      var p = room.person(b.id); if (!p) return;
      var go = Math.random() < 0.12 * b.zeal;
      if (ph === 'open' && p.answers[si] == null && go) {
        if (s.type === 'poll') {
          var w = s.options.map(function (o, k) { return 1 + ((si * 7 + k * 13) % 5); }), tot = w.reduce(function (a, c) { return a + c; }, 0), r = Math.random() * tot, k = 0;
          while (r > w[k]) { r -= w[k]; k++; } room.answer(b.id, si, k);
        } else if (s.type === 'quiz') room.answer(b.id, si, Math.random() < 0.62 ? s.correct : rnd(s.options.length));
        else if (s.type === 'scale') {
          var min = s.min == null ? 0 : s.min, max = s.max == null ? 10 : s.max, g = (Math.random() + Math.random() + Math.random()) / 3;
          room.answer(b.id, si, Math.max(min, Math.min(max, Math.round(min + (max - min) * (0.25 + g * 0.65)))));
        }
      }
      if (s.type === 'tug' && ph === 'teams' && (d.team || {})[b.id] == null && go) room.pickTeam(b.id, si, b.bias < 0.46 ? 0 : 1);
      if (ph === 'go' && (s.type === 'applause' || s.type === 'tug')) {
        // a crescendo: slow start, loud middle, tired end
        var left = ((d.endsAt || 0) - Date.now()) / ((s.seconds || 10) * 1000), wave = Math.max(0.15, Math.sin(Math.PI * Math.min(1, Math.max(0, 1 - left))));
        if (Math.random() < 0.55 * b.zeal * wave) room.tap(b.id, si, 1 + rnd(2));
      }
      if (s.type === 'words' && !(d.by || {})[b.id] && Math.random() < 0.05 * b.zeal) {
        var n = 1 + rnd(3), list = []; for (var i = 0; i < n; i++) list.push(WORDS[rnd(WORDS.length)]); room.words(b.id, si, list);
      }
      if (s.type === 'qa') {
        var items = d.items || [];
        if (Math.random() < 0.006 && Object.keys(asked).length < QUESTIONS.length) {
          var q = QUESTIONS.filter(function (x) { return !asked[x]; })[0]; if (q) { asked[q] = 1; room.ask(b.id, si, q); }
        } else if (items.length && Math.random() < 0.025) {
          var it = items[Math.min(items.length - 1, Math.floor(Math.pow(Math.random(), 1.6) * items.length))];
          if (!it.votes[b.id]) room.upvote(b.id, si, it.id);
        }
      }
    });
  }

  // Autoplay: how long each step stays on screen
  function dwell() {
    var st = room.steps[room.R.cur], s = talk.slides[st.si], ph = st.phase;
    if (s.type === 'text') return st.frag === 0 ? 3500 : 2600;
    if (ph === 'open') return s.type === 'qa' ? 14000 : s.type === 'words' ? 11000 : 7500;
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
    if (talk.slides[si].type === 'qa') asked = {};
  }
  function quickAnswers(si) {
    var s = talk.slides[si];
    bots.forEach(function (b, i) {
      var v = s.type === 'quiz' ? (Math.random() < 0.62 ? s.correct : rnd(s.options.length)) : s.type === 'scale' ? 3 + rnd(6) : rnd(s.options.length);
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
    clearTimeout(auto); auto = null; $('auto').classList.toggle('on', on); $('auto').textContent = on ? '❚❚ Pause' : '▶ Autoplay';
    if (!on) return;
    (function next() {
      auto = setTimeout(function () {
        if (room.R.cur >= room.steps.length - 1) {
          if (!document.body.classList.contains('embed')) { autoplay(false); return; }
          room.cmd('reset'); bots = []; resize(); asked = {};
        }
        if (!paused) room.cmd('next'); next();
      }, dwell());
    })();
  }

  // A short line under the stage that says what to do right now
  var KIND = { title: 'Start', text: 'Slides', poll: 'Poll', quiz: 'Quiz', scale: 'Scale', applause: 'Applause meter', tug: 'Tug of war',
    words: 'Word cloud', qa: 'Questions', timer: 'Timer', leaderboard: 'Leaderboard', end: 'Done', image: 'Image' };
  function coachText(s, ph) {
    var me = window.MeydanLocal && MeydanLocal.me;
    if (!me && s.type !== 'end') return 'First pick a name and build your character on the phone. It walks onto the stage.';
    if (ph === 'spotlight') return 'The spotlight draws one person from the room. Maybe you.';
    if (ph === 'reveal') return s.type === 'quiz' ? 'Right answers cheer. Press Next.' : 'The results are in. Press Next.';
    if (ph === 'result') return 'That was the room. Press Next.';
    switch (s.type) {
      case 'title': return 'There you are, with a "You" above your head. Press Next to start the tour.';
      case 'text': return 'A normal slide. Each Next reveals one point.';
      case 'poll': return 'Tap an answer on the phone and watch your character walk over to it.';
      case 'quiz': return 'Pick the right answer. Fast correct answers win the leaderboard.';
      case 'scale': return 'Slide to your number and press Send. You will stand above it.';
      case 'applause': return ph === 'go' ? 'Tap the big button as fast as you can!' : 'Get ready to clap. Next starts the meter.';
      case 'tug': return ph === 'go' ? 'Pull! Tap as fast as you can.' : 'Pick a side on the phone. Next starts the game.';
      case 'words': return 'Type up to three words. The common ones grow.';
      case 'qa': return 'Ask the speaker something or vote a question up.';
      case 'timer': return ph === 'run' ? 'The clock runs on the big screen. Press Next when you are done.' : 'A countdown for group work. Next starts it.';
      case 'leaderboard': return 'The quiz winners. Your place is on the phone.';
      case 'end': return 'That was the tour. Like it? It is free and open source.';
    }
    return 'Press Next.';
  }
  var lastCoach = '';
  function ui() {
    var st = room.steps[room.R.cur], s = talk.slides[st.si];
    $('pos').textContent = (room.R.cur + 1) + ' / ' + room.steps.length;
    document.querySelectorAll('#themes button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === room.R.theme); });
    $('themeSel').value = room.R.theme;
    var txt = coachText(s, st.phase);
    if (txt !== lastCoach) {
      lastCoach = txt; $('coach').textContent = txt; $('kind').textContent = KIND[s.type] || s.type;
      var c = document.querySelector('.coach'); c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash');
    }
    $('cta').hidden = s.type !== 'end';
    $('next').disabled = room.R.cur >= room.steps.length - 1; $('prev').disabled = room.R.cur === 0;
  }
  fetch('demo/talk.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (t) {
    talk = t;
    var q = new URLSearchParams(location.search);
    if (q.get('embed') === '1') {
      document.body.classList.add('embed');
      var sf = document.getElementById('stage'); sf.setAttribute('data-src', sf.getAttribute('data-src') + '&embed');
      document.getElementById('phone').removeAttribute('data-src');
    }
    if (q.get('theme')) t.theme = q.get('theme');
    room = MeydanCore.createRoom(t, { filter: MeydanFilter });
    window.MeydanLocal = { room: room, assets: 'demo/assets/', onMe: function () { ui(); } };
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
    sndOn = !sndOn; $('snd').textContent = sndOn ? '♪ On' : '♪ Off'; $('snd').classList.toggle('on', sndOn);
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
