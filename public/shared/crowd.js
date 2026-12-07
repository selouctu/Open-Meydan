/* Simulated audience. The browser demo uses it, and the server uses it for rehearsals ("add 30 test people").
   Every bot takes part at its own pace: votes, claps, pulls, writes words, asks and upvotes questions. */
(function (g) {
  'use strict';
  var NAMES = ['Ayşe', 'Jonas', 'Lina', 'Mateo', 'Priya', 'Kenji', 'Amara', 'Yusuf', 'Sofia', 'Noah', 'Fatima', 'Lukas', 'Mei', 'Omar', 'Elif',
    'Leon', 'Zara', 'Emre', 'Hana', 'David', 'Nia', 'Can', 'Inès', 'Malik', 'Sara', 'Theo', 'Aylin', 'Ravi', 'Maya', 'Jamal', 'Clara', 'Tariq',
    'Yara', 'Felix', 'Leyla', 'Arjun', 'Emma', 'Bilal', 'Chloé', 'Kofi', 'Ida', 'Selin', 'Marco', 'Rania', 'Oskar', 'Asha', 'Deniz', 'Paul',
    'Nour', 'Hugo', 'Esra', 'Kai', 'Lea', 'Samir', 'Mia', 'Tomás', 'Zeynep', 'Ben', 'Amina', 'Erik'];
  var POOL = {
    en: { words: ['inspiring', 'short', 'funny', 'honest', 'clear', 'personal', 'bold', 'interactive', 'stories', 'surprising', 'warm', 'useful', 'energy', 'short', 'stories', 'honest', 'funny'],
      questions: ['Can I use this for a school class?', 'How do I put my own slides in?', 'Does it work without internet in the room?', 'Can I change the colours to match our brand?', 'What happens if 1,000 people join?'] },
    de: { words: ['inspirierend', 'kurz', 'lustig', 'ehrlich', 'klar', 'persönlich', 'mutig', 'interaktiv', 'Geschichten', 'überraschend', 'herzlich', 'nützlich', 'Energie', 'kurz', 'Geschichten', 'ehrlich', 'lustig'],
      questions: ['Kann ich das in der Schule nutzen?', 'Wie bekomme ich meine eigenen Folien rein?', 'Funktioniert das ohne Internet im Saal?', 'Kann ich die Farben an unsere Marke anpassen?', 'Was passiert, wenn 1.000 Leute mitmachen?'] },
    tr: { words: ['ilham verici', 'kısa', 'eğlenceli', 'samimi', 'net', 'kişisel', 'cesur', 'etkileşimli', 'hikâyeler', 'şaşırtıcı', 'sıcak', 'faydalı', 'enerji', 'kısa', 'hikâyeler', 'samimi', 'eğlenceli'],
      questions: ['Bunu okulda kullanabilir miyim?', 'Kendi slaytlarımı nasıl eklerim?', 'Salonda internet yoksa da çalışır mı?', 'Renkleri markamıza göre değiştirebilir miyim?', '1.000 kişi katılırsa ne olur?'] }
  };

  // room: a MeydanCore room. look(): a random look. o.lang picks the words and questions.
  function Crowd(room, look, o) {
    o = o || {};
    var talk = room.R.talk, pool = POOL[o.lang || talk.lang] || POOL.en, bots = [], asked = {}, serial = 0;
    function rnd(n) { return Math.floor(Math.random() * n); }
    function rid() { var a = 'abcdefghijkmnpqrstuvwxyz23456789', s = 'bot'; for (var i = 0; i < 13; i++) s += a[rnd(a.length)]; return s; }
    function add() {
      var i = serial++, name = NAMES[i % NAMES.length] + (i >= NAMES.length ? ' ' + String.fromCharCode(65 + (Math.floor(i / NAMES.length) - 1) % 26) + '.' : '');
      var b = { id: rid(), name: name, zeal: 0.4 + Math.random() * 0.6, bias: Math.random() };
      if (room.join(b.id, b.name, look(), { bot: true }).ok) { room.setOnline(b.id, true); bots.push(b); return b; }
      return null;
    }
    function remove(n) {
      n = n == null ? bots.length : n;
      while (n-- > 0 && bots.length) { var b = bots.pop(); if (room.person(b.id)) room.cmd('kick', b.id), room.cmd('unban', b.id); }
    }
    function sync() { bots = bots.filter(function (b) { return !!room.person(b.id); }); return bots.length; }
    function tick() {
      sync();
      var st = room.steps[room.R.cur], s = talk.slides[st.si], si = st.si, ph = st.phase, d = room.R.data[si] || {};
      bots.forEach(function (b) {
        var p = room.person(b.id); if (!p) return;
        var go = Math.random() < 0.12 * b.zeal;
        if (ph === 'open' && p.answers[si] == null && go) {
          if (s.type === 'poll') {
            var w = s.options.map(function (x, k) { return 1 + ((si * 7 + k * 13) % 5); }), tot = w.reduce(function (a, c) { return a + c; }, 0), r = Math.random() * tot, k = 0;
            while (r > w[k]) { r -= w[k]; k++; } room.answer(b.id, si, k);
          } else if (s.type === 'quiz') room.answer(b.id, si, Math.random() < 0.62 ? s.correct : rnd(s.options.length));
          else if (s.type === 'scale') {
            var min = s.min == null ? 0 : s.min, max = s.max == null ? 10 : s.max, gg = (Math.random() + Math.random() + Math.random()) / 3;
            room.answer(b.id, si, Math.max(min, Math.min(max, Math.round(min + (max - min) * (0.25 + gg * 0.65)))));
          } else if (s.type === 'estimate') {
            // People guess around the truth, a few wildly off
            var tr = Number(s.answer) || 100, spread = (Math.random() + Math.random() + Math.random() - 1.5) * 0.9 + (Math.random() < 0.12 ? (Math.random() - 0.3) * 3 : 0);
            var v = tr * (1 + spread); if (s.min != null) v = Math.max(s.min, v); if (s.max != null) v = Math.min(s.max, v);
            room.answer(b.id, si, Math.abs(tr) >= 20 ? Math.round(v) : Math.round(v * 10) / 10);
          }
        }
        if (s.type === 'tug' && ph === 'teams' && (d.team || {})[b.id] == null && go) room.pickTeam(b.id, si, b.bias < 0.46 ? 0 : 1);
        if (ph === 'go' && (s.type === 'applause' || s.type === 'tug')) {
          // a crescendo: slow start, loud middle, tired end
          var left = ((d.endsAt || 0) - Date.now()) / ((s.seconds || 10) * 1000), wave = Math.max(0.15, Math.sin(Math.PI * Math.min(1, Math.max(0, 1 - left))));
          if (Math.random() < 0.55 * b.zeal * wave) room.tap(b.id, si, 1 + rnd(2));
        }
        if (s.type === 'words' && !(d.by || {})[b.id] && Math.random() < 0.05 * b.zeal) {
          var n = 1 + rnd(3), list = []; for (var i = 0; i < n; i++) list.push(pool.words[rnd(pool.words.length)]); room.words(b.id, si, list);
        }
        if (s.type === 'reflect' && !(d.done || {})[b.id] && Math.random() < 0.04 * b.zeal) room.done(b.id, si);
        if (s.type === 'qa') {
          var items = d.items || [];
          if (Math.random() < 0.006 && Object.keys(asked).length < pool.questions.length) {
            var q = pool.questions.filter(function (x) { return !asked[x]; })[0]; if (q) { asked[q] = 1; room.ask(b.id, si, q); }
          } else if (items.length && Math.random() < 0.025) {
            var it = items[Math.min(items.length - 1, Math.floor(Math.pow(Math.random(), 1.6) * items.length))];
            if (!it.votes[b.id]) room.upvote(b.id, si, it.id);
          }
        }
        if (Core().CALM[s.type] && Math.random() < 0.004 * b.zeal) room.emote(b.id, Math.random() < 0.5 ? 'wave' : 'cheer');
      });
    }
    function Core() { return typeof module !== 'undefined' && module.exports ? require('./core.js') : g.MeydanCore; }
    return { add: add, remove: remove, tick: tick, sync: sync, get size() { return sync(); }, bots: function () { return bots; }, forget: function () { asked = {}; } };
  }
  var api = { Crowd: Crowd, NAMES: NAMES, POOL: POOL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else g.MeydanCrowd = api;
})(typeof window !== 'undefined' ? window : globalThis);
