/* Shared parts of the presenter tools (remote and prompter): texts, step labels, live results. */
(function (g) {
  'use strict';
  var TX = {
    en: { kind: { title: 'Title', text: 'Text', image: 'Image', end: 'End', chapter: 'Chapter', poll: 'Poll', quiz: 'Quiz', scale: 'Scale', estimate: 'Estimate', applause: 'Applause meter', tug: 'Tug of war', qa: 'Questions', words: 'Word cloud', reflect: 'Reflection', timer: 'Timer', leaderboard: 'Leaderboard' },
      phase: { open: 'open', reveal: 'result', spotlight: 'spotlight', ready: 'ready', go: 'running', result: 'result', teams: 'teams', run: 'running' },
      now: 'Now', steps: 'Steps', people: 'People', room: 'Room', next: 'Next', back: 'Back', skip: 'Skip slide', notes: 'Notes', extra: 'Extra questions', noNotes: 'No notes for this slide.',
      timer: 'Answer time', stop: 'Stop clock', close: 'Close voting', reopen: 'Reopen', draw: 'Draw someone', again: 'Draw again', undraw: 'Hide spotlight', nobody: 'Nobody in the draw',
      online: 'online', inRoom: 'in the room', answers: 'answers', avg: 'average', median: 'middle', truth: 'answer', closest: 'Closest', claps: 'claps from', ppl: 'people',
      noQ: 'No questions yet.', pin: 'Pin', pinned: 'Pinned', hide: 'Hide', done: 'done', noWords: 'No words yet.',
      search: 'Search name', bots: 'Test audience', add: 'Add', removeBots: 'Remove all', force: 'Next draw', forced: 'Next draw ★', hideName: 'Hide name', showName: 'Show name',
      noDraw: 'Never draw', canDraw: 'May be drawn', remove: 'Remove', restore: 'Let back in', removed: 'Removed', confirmRemove: 'Remove {n} from the room?', bot: 'test', optOut: 'opted out',
      world: 'World', names: 'Names on stage', off: 'off', some: 'some', all: 'all', fx: 'Animations', size: 'Crowd size', sound: 'Sound', sounds: 'Sounds',
      cat: { slide: 'Slides', vote: 'Votes', crowd: 'Crowd', timer: 'Clock', spotlight: 'Spotlight', celebrate: 'Celebrations' }, on: 'on',
      black: 'Black screen', exam: 'Online exam', examOpen: 'Open exam', examClose: 'Close exam', restart: 'Back to the start (people stay)', reset: 'Reset room (everyone and all answers)',
      confirmReset: 'Reset the room? Everyone has to join again.', confirmRestart: 'Go back to the first slide? People and answers stay.',
      noStage: 'No stage is connected. Open the stage on the projector.', sndBlocked: 'The stage cannot play sound yet. Click once on the stage window.', offline: 'Offline. Reconnecting…',
      key: 'Presenter key', open: 'Open', login: 'Or log in', lock: 'Enter the presenter key from the server log, or log in as admin.',
      elapsed: 'Talk', slideTime: 'Slide', clock: 'Time', nextUp: 'Next', end: 'End of the talk', font: 'Text size', keys: '→ next · ← back · B black · D draw · E extra questions · C close voting · + − text size',
      admin: 'Admin', status: 'screens', stage: 'stage', sndOk: 'sound ok', sndOff: 'sound off' },
    de: { kind: { title: 'Titel', text: 'Text', image: 'Bild', end: 'Ende', chapter: 'Kapitel', poll: 'Umfrage', quiz: 'Quiz', scale: 'Skala', estimate: 'Schätzfrage', applause: 'Applaus-Meter', tug: 'Tauziehen', qa: 'Fragen', words: 'Wortwolke', reflect: 'Reflexion', timer: 'Timer', leaderboard: 'Bestenliste' },
      phase: { open: 'offen', reveal: 'Ergebnis', spotlight: 'Spotlight', ready: 'bereit', go: 'läuft', result: 'Ergebnis', teams: 'Teams', run: 'läuft' },
      now: 'Jetzt', steps: 'Ablauf', people: 'Leute', room: 'Saal', next: 'Weiter', back: 'Zurück', skip: 'Folie überspringen', notes: 'Notizen', extra: 'Zusatzfragen', noNotes: 'Keine Notizen zu dieser Folie.',
      timer: 'Antwortzeit', stop: 'Uhr stoppen', close: 'Abstimmung schließen', reopen: 'Wieder öffnen', draw: 'Jemanden auslosen', again: 'Neu auslosen', undraw: 'Spotlight ausblenden', nobody: 'Niemand im Topf',
      online: 'online', inRoom: 'im Saal', answers: 'Antworten', avg: 'Schnitt', median: 'Mitte', truth: 'Antwort', closest: 'Am nächsten', claps: 'Klatscher von', ppl: 'Leuten',
      noQ: 'Noch keine Fragen.', pin: 'Anheften', pinned: 'Angeheftet', hide: 'Ausblenden', done: 'fertig', noWords: 'Noch keine Wörter.',
      search: 'Name suchen', bots: 'Test-Publikum', add: 'Dazu', removeBots: 'Alle weg', force: 'Nächste Auslosung', forced: 'Ist als Nächstes dran ★', hideName: 'Name ausblenden', showName: 'Name zeigen',
      noDraw: 'Nie auslosen', canDraw: 'Darf ausgelost werden', remove: 'Entfernen', restore: 'Wieder reinlassen', removed: 'Entfernt', confirmRemove: '{n} aus dem Saal entfernen?', bot: 'Test', optOut: 'will nicht ausgelost werden',
      world: 'Welt', names: 'Namen auf der Bühne', off: 'aus', some: 'manche', all: 'alle', fx: 'Animationen', size: 'Figurengröße', sound: 'Ton', sounds: 'Töne',
      cat: { slide: 'Folien', vote: 'Abstimmungen', crowd: 'Publikum', timer: 'Uhr', spotlight: 'Spotlight', celebrate: 'Jubel' }, on: 'an',
      black: 'Schwarzbild', exam: 'Online-Klausur', examOpen: 'Klausur öffnen', examClose: 'Klausur schließen', restart: 'Zurück zum Anfang (Leute bleiben)', reset: 'Saal zurücksetzen (alle Leute und Antworten)',
      confirmReset: 'Saal zurücksetzen? Alle müssen neu beitreten.', confirmRestart: 'Zur ersten Folie? Leute und Antworten bleiben.',
      noStage: 'Keine Bühne verbunden. Öffne die Bühne am Beamer.', sndBlocked: 'Die Bühne darf noch keinen Ton spielen. Einmal ins Bühnenfenster klicken.', offline: 'Offline. Verbinde neu…',
      key: 'Präsentationsschlüssel', open: 'Öffnen', login: 'Oder einloggen', lock: 'Gib den Präsentationsschlüssel aus dem Server-Log ein oder logg dich als Admin ein.',
      elapsed: 'Vortrag', slideTime: 'Folie', clock: 'Uhrzeit', nextUp: 'Als Nächstes', end: 'Ende des Vortrags', font: 'Schriftgröße', keys: '→ weiter · ← zurück · B schwarz · D auslosen · E Zusatzfragen · C Abstimmung schließen · + − Schrift',
      admin: 'Admin', status: 'Bildschirme', stage: 'Bühne', sndOk: 'Ton ok', sndOff: 'Ton aus' },
    tr: { kind: { title: 'Başlık', text: 'Metin', image: 'Görsel', end: 'Son', chapter: 'Bölüm', poll: 'Anket', quiz: 'Bilgi yarışması', scale: 'Ölçek', estimate: 'Tahmin', applause: 'Alkışmetre', tug: 'Halat çekme', qa: 'Sorular', words: 'Kelime bulutu', reflect: 'Tefekkür', timer: 'Zamanlayıcı', leaderboard: 'Liderlik tablosu' },
      phase: { open: 'açık', reveal: 'sonuç', spotlight: 'spot ışığı', ready: 'hazır', go: 'sürüyor', result: 'sonuç', teams: 'takımlar', run: 'sürüyor' },
      now: 'Şimdi', steps: 'Akış', people: 'Kişiler', room: 'Salon', next: 'İleri', back: 'Geri', skip: 'Slaytı atla', notes: 'Notlar', extra: 'Ek sorular', noNotes: 'Bu slayt için not yok.',
      timer: 'Cevap süresi', stop: 'Saati durdur', close: 'Oylamayı kapat', reopen: 'Yeniden aç', draw: 'Kura çek', again: 'Yeniden çek', undraw: 'Spot ışığını gizle', nobody: 'Kurada kimse yok',
      online: 'çevrimiçi', inRoom: 'salonda', answers: 'cevap', avg: 'ortalama', median: 'orta', truth: 'cevap', closest: 'En yakın', claps: 'alkış,', ppl: 'kişiden',
      noQ: 'Henüz soru yok.', pin: 'Sabitle', pinned: 'Sabitlendi', hide: 'Gizle', done: 'bitirdi', noWords: 'Henüz kelime yok.',
      search: 'İsim ara', bots: 'Test katılımcıları', add: 'Ekle', removeBots: 'Hepsini çıkar', force: 'Sıradaki kura', forced: 'Sıradaki kura ★', hideName: 'İsmi gizle', showName: 'İsmi göster',
      noDraw: 'Asla çekme', canDraw: 'Kurada çıkabilir', remove: 'Çıkar', restore: 'Geri al', removed: 'Çıkarılanlar', confirmRemove: '{n} salondan çıkarılsın mı?', bot: 'test', optOut: 'kuraya katılmak istemiyor',
      world: 'Dünya', names: 'Sahnede isimler', off: 'kapalı', some: 'bazıları', all: 'hepsi', fx: 'Animasyonlar', size: 'Karakter boyu', sound: 'Ses', sounds: 'Sesler',
      cat: { slide: 'Slaytlar', vote: 'Oylamalar', crowd: 'Katılımcılar', timer: 'Saat', spotlight: 'Spot ışığı', celebrate: 'Kutlama' }, on: 'açık',
      black: 'Siyah ekran', exam: 'Çevrimiçi sınav', examOpen: 'Sınavı aç', examClose: 'Sınavı kapat', restart: 'Başa dön (kişiler kalır)', reset: 'Salonu sıfırla (herkes ve tüm cevaplar)',
      confirmReset: 'Salon sıfırlansın mı? Herkes yeniden katılmalı.', confirmRestart: 'İlk slayta dönülsün mü? Kişiler ve cevaplar kalır.',
      noStage: 'Bağlı sahne yok. Sahneyi projektörde aç.', sndBlocked: 'Sahne henüz ses çalamıyor. Sahne penceresine bir kez tıkla.', offline: 'Çevrimdışı. Yeniden bağlanıyor…',
      key: 'Sunum anahtarı', open: 'Aç', login: 'Ya da giriş yap', lock: 'Sunucu kaydındaki sunum anahtarını gir ya da yönetici olarak giriş yap.',
      elapsed: 'Sunum', slideTime: 'Slayt', clock: 'Saat', nextUp: 'Sıradaki', end: 'Sunumun sonu', font: 'Yazı boyu', keys: '→ ileri · ← geri · B siyah · D kura · E ek sorular · C oylamayı kapat · + − yazı',
      admin: 'Yönetim', status: 'ekran', stage: 'sahne', sndOk: 'ses tamam', sndOff: 'ses kapalı' }
  };
  function el(tag, cls, text, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  // Readable label per step, built with the same expansion as the room
  function labels(talk, P) {
    return g.MeydanCore.buildSteps(talk).map(function (st) {
      var s = talk.slides[st.si], base = s.question || s.title || P.kind[s.type] || s.type;
      var ph = s.type === 'text' ? (st.frag ? ' +' + st.frag : '') : (st.phase && st.phase !== 'show' ? ' · ' + (P.phase[st.phase] || st.phase) : '');
      return { si: st.si, type: s.type, chapter: s.type === 'chapter', first: false, label: base + ph, kind: P.kind[s.type] || s.type };
    }).map(function (x, i, a) { x.first = i === 0 || a[i - 1].si !== x.si; return x; });
  }
  function fmt(lang, v, d) { return v == null ? '–' : Number(v).toLocaleString(lang === 'tr' ? 'tr-TR' : lang === 'de' ? 'de-DE' : 'en-GB', { maximumFractionDigits: d == null ? 2 : d }); }
  // Live results of the current slide, as bars and numbers
  function results(box, st, s, P, lang) {
    var L = st.live || {}; box.innerHTML = '';
    if (L.tally) {
      var tot = L.tally.reduce(function (a, b) { return a + b; }, 0), K = st.key || {};
      el('div', 'rs', tot + ' / ' + st.count + ' ' + P.answers, box);
      (s.options || []).forEach(function (o, k) {
        var r = el('div', 'rrow' + (s.type === 'quiz' && k === K.correct ? ' ok' : ''), null, box);
        el('span', null, String.fromCharCode(65 + k) + '  ' + o, r); el('b', null, L.tally[k] + (tot ? ' · ' + Math.round(L.tally[k] / tot * 100) + '%' : ''), r);
        el('i', null, null, el('div', 'bar', null, box)).style.width = (tot ? L.tally[k] / tot * 100 : 0) + '%';
      });
    }
    if (s.type === 'scale' && L.stats) el('div', 'rs', L.stats.n + ' ' + P.answers + ' · ' + P.avg + ' ' + fmt(lang, L.stats.avg, 1), box);
    if (s.type === 'estimate' && L.stats) {
      var k2 = st.key || {};
      el('div', 'rs', L.stats.n + ' ' + P.answers + ' · ' + P.median + ' ' + fmt(lang, L.stats.median) + ' · ' + P.avg + ' ' + fmt(lang, L.stats.avg) + (k2.answer != null ? ' · ' + P.truth + ' ' + fmt(lang, k2.answer) : ''), box);
      if ((L.closest || []).length) el('div', 'rs', '★ ' + P.closest + ': ' + L.closest.map(function (x) { return x.name + ' (' + fmt(lang, x.v) + ')'; }).join(', '), box);
    }
    if (s.type === 'applause') el('div', 'rs', (L.total || 0) + ' ' + P.claps + ' ' + (L.n || 0) + ' ' + P.ppl, box);
    if (s.type === 'tug') { var tm = s.teams || ['A', 'B']; el('div', 'rs', tm[0] + ': ' + (L.size || [0])[0] + ' · ' + (L.pull || [0])[0] + '   |   ' + tm[1] + ': ' + (L.size || [0, 0])[1] + ' · ' + (L.pull || [0, 0])[1], box); }
    if (s.type === 'words') el('div', 'rs', (L.words || []).slice(0, 14).map(function (w) { return w.w + ' ' + w.n; }).join(' · ') || P.noWords, box);
    if (s.type === 'reflect') el('div', 'rs', (L.done || 0) + ' / ' + st.count + ' ' + P.done, box);
    if (st.spotlight) el('div', 'rs star', '★ ' + (st.spotlight.none ? P.nobody : st.spotlight.name), box);
  }
  function clock(ms) { var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + ('0' + m).slice(-2) : m) + ':' + ('0' + s % 60).slice(-2); }
  g.MeydanPresenter = { text: function (lang) { return TX[lang] || TX.en; }, labels: labels, results: results, el: el, fmt: fmt, clock: clock };
})(window);
