/* Small word filter for names, words and questions (English, German, Turkish). Extend HARD and SOFT for your audience.
   Also merges words that mean the same in a word cloud: spelling, endings and small typos. */
(function (g) {
  'use strict';
  function norm(w) {
    return String(w || '').toLowerCase()
      .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
      .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ç/g, 'c').replace(/[âà]/g, 'a').replace(/[éè]/g, 'e')
      .replace(/[0@]/g, 'o').replace(/[1!]/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's')
      .replace(/[^a-z]+/g, '');
  }
  // Blocked anywhere inside a word
  var HARD = ['fick', 'fuck', 'fotze', 'hurensohn', 'schwuchtel', 'nigg', 'neger', 'kanake', 'kanacke', 'wichs', 'porn', 'missgeburt',
    'hitler', 'nazi', 'siegheil', 'schlampe', 'nutte', 'bitch', 'cunt', 'spast', 'vergewalt', 'pedo', 'paedo', 'judensau', 'zigeuner',
    'killyourself', 'selbstmord', 'suizid', 'terror', 'isis', 'nsdap', 'whore', 'faggot', 'retard', 'rapist', 'hurenso', 'heilhitler', 'kinderf',
    'orospu', 'siktir', 'sikik', 'sikim', 'aminakoy', 'yarrak', 'pezevenk', 'yavsak', 'kahpe', 'gavat'];
  // Blocked only as a whole word
  var SOFT = ['arsch', 'arschloch', 'scheisse', 'scheiss', 'kacke', 'shit', 'dick', 'penis', 'schwanz', 'titten', 'sex', 'hure', 'idiot',
    'opfer', 'behindert', 'hass', 'kill', 'heil', 'asshole', 'bastard', 'slut', 'cock', 'pussy', 'loser', 'penner', 'mongo',
    'amk', 'aq', 'oc', 'pic', 'ibne', 'salak', 'gerizekali'];
  function ok(text, sentence) {
    var s = String(text || '').trim();
    if (s.length < 2 || s.length > (sentence ? 160 : 24)) return false;
    if (!sentence && !/^[\p{L}][\p{L} .'\-&+]*$/u.test(s)) return false;
    var whole = norm(s), parts = String(s).toLowerCase().split(/[^\p{L}0-9@!]+/u).map(norm);
    // Names: check the whole thing (catches tricks like "F u c k"). Sentences: word by word, so "analysis is" stays fine.
    var chunks = sentence ? parts : [whole];
    for (var i = 0; i < HARD.length; i++) for (var c = 0; c < chunks.length; c++) if (chunks[c].indexOf(HARD[i]) >= 0) return false;
    for (var j = 0; j < parts.length; j++) if (SOFT.indexOf(parts[j]) >= 0) return false;
    if (/(.)\1\1\1/.test(whole)) return false;
    return true;
  }
  // Same word? "Idee", "Ideen" and "idea" stay apart, but "Geschichte", "Geschichten" and "Gesichte" merge.
  function stem(w) { var n = norm(w); if (n.length > 6) n = n.replace(/(ungen|ung|lar|ler|en|er|e|n|s)$/, ''); return n; }
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 9;
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) d[i] = [i];
    for (j = 1; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function same(a, b) { var x = stem(a), y = stem(b); return x === y || (x.length >= 5 && y.length >= 5 && lev(x, y) <= 1); }
  var api = { ok: ok, norm: norm, stem: stem, same: same };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else g.MeydanFilter = api;
})(typeof window !== 'undefined' ? window : globalThis);
