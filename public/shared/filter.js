/* Small word filter for names, words and questions (German + English). Extend BLOCK for your audience. */
(function (g) {
  'use strict';
  function norm(w) {
    return String(w || '').toLowerCase()
      .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
      .replace(/[0@]/g, 'o').replace(/[1!]/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's')
      .replace(/[^a-z]+/g, '');
  }
  // Blocked anywhere inside a word
  var HARD = ['fick', 'fuck', 'fotze', 'hurensohn', 'schwuchtel', 'nigg', 'neger', 'kanake', 'kanacke', 'wichs', 'porn', 'missgeburt',
    'hitler', 'nazi', 'siegheil', 'schlampe', 'nutte', 'bitch', 'cunt', 'spast', 'vergewalt', 'pedo', 'paedo', 'judensau', 'zigeuner',
    'killyourself', 'selbstmord', 'suizid', 'terror', 'isis', 'nsdap', 'whore', 'faggot', 'retard', 'rapist'];
  // Blocked only as a whole word
  var SOFT = ['arsch', 'arschloch', 'scheisse', 'scheiss', 'kacke', 'shit', 'dick', 'penis', 'schwanz', 'titten', 'sex', 'hure', 'idiot',
    'opfer', 'behindert', 'hass', 'kill', 'heil', 'asshole', 'bastard', 'slut', 'cock', 'pussy', 'loser', 'penner'];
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
  var api = { ok: ok, norm: norm };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else g.MeydanFilter = api;
})(typeof window !== 'undefined' ? window : globalThis);
