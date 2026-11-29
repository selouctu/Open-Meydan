/* 8-bit character renderer for stage and phone.
   A look is a handful of small numbers, never free text. Sprite 16 x 26 pixels.
   Palette keys keep their original German names: haut = skin, frisur = hairstyle, haar = hair colour,
   hoodie = top, extra = accessory, schuhe = shoes, bart = beard, extrafarbe = accessory colour. */
(function (g) {
  'use strict';
  var O = {
    haut: ['#f7d7bd', '#eebb93', '#d9a066', '#b9794a', '#8d5631', '#5f3a22'],
    frisur: ['kurz', 'locken', 'lang', 'zopf', 'dutt', 'kopftuch', 'iro', 'glatze'],
    haar: ['#1b1035', '#3b2417', '#6d4428', '#b5651d', '#e3c27a', '#c2185b', '#00a693', '#7e57c2', '#ff8a00', '#eceff1'],
    hoodie: ['#00796b', '#c2185b', '#1b1035', '#5e35b1', '#f9a825', '#1e88e5', '#e53935', '#eceff1', '#2e7d32', '#ff7043'],
    extra: ['ohne', 'brille', 'sonnenbrille', 'kopfhoerer', 'cap', 'muetze', 'krone'],
    schuhe: ['#ffffff', '#1b1035', '#f9a825', '#c2185b', '#00e5d1', '#e53935'],
    bart: ['ohne', 'bart'],
    extrafarbe: ['auto', '#1b1035', '#eceff1', '#e53935', '#ff7043', '#f9a825', '#2e7d32', '#00a693', '#1e88e5', '#5e35b1', '#c2185b']
  };
  var KEYS = { h: 'haut', f: 'frisur', c: 'haar', k: 'hoodie', x: 'extra', s: 'schuhe', b: 'bart', e: 'extrafarbe' };
  var INK = '#1b1035';

  function norm(l) {
    var o = {};
    for (var k in KEYS) {
      var n = O[KEYS[k]].length, v = l && Number.isInteger(l[k]) ? l[k] : 0;
      o[k] = v >= 0 && v < n ? v : 0;
    }
    return o;
  }
  function random() {
    var o = {};
    for (var k in KEYS) o[k] = Math.floor(Math.random() * O[KEYS[k]].length);
    if (Math.random() < 0.55) o.x = 0;
    if (Math.random() < 0.6) o.b = 0;
    if (Math.random() < 0.6) o.c = Math.floor(Math.random() * 5);
    return o;
  }
  function shade(hex, p) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
    function f(x) { return Math.max(0, Math.min(255, Math.round(p < 0 ? x * (1 + p) : x + (255 - x) * p))); }
    return '#' + ((1 << 24) | (f(r) << 16) | (f(gg) << 8) | f(b)).toString(16).slice(1);
  }

  // Pixel helpers
  function r(x, y, w, h, c, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"' + (extra || '') + '/>'; }
  function pts(list, c) { return list.map(function (q) { return r(q[0], q[1], q[2] || 1, q[3] || 1, c); }).join(''); }

  function svg(look, badges, size) {
    var L = norm(look);
    badges = badges || '';
    var skin = O.haut[L.h], fr = O.frisur[L.f], hc = O.haar[L.c], hood = O.hoodie[L.k],
        ex = O.extra[L.x], shoe = O.schuhe[L.s], bart = L.b === 1;
    var hoodD = shade(hood, -0.22), pack = L.k === 1 ? '#00796b' : '#c2185b';
    var ef = O.extrafarbe[L.e], acc = ef && ef !== 'auto' ? ef : (shoe === '#ffffff' ? INK : shoe), pants = '#2b2350', sole = shade(shoe, -0.35);
    var p = [];
    p.push('<svg viewBox="0 -1 16 27" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"' +
      (size ? ' width="' + size[0] + '" height="' + size[1] + '"' : '') + ' aria-hidden="true">');
    p.push(r(3, 25, 10, 1, INK, ' opacity=".14"'));
    p.push('<g class="all">');

    function legs(lUp, rUp) {
      return r(5, 20, 6, 1, pants) +
        r(5, 21, 2, lUp ? 2 : 3, pants) + r(4, lUp ? 23 : 24, 3, 1, shoe) + r(4, lUp ? 24 : 25, 3, 1, sole) +
        r(9, 21, 2, rUp ? 2 : 3, pants) + r(9, rUp ? 23 : 24, 3, 1, shoe) + r(9, rUp ? 24 : 25, 3, 1, sole);
    }
    p.push('<g class="lg-s">' + legs(0, 0) + '</g><g class="lg-a">' + legs(1, 0) + '</g><g class="lg-b">' + legs(0, 1) + '</g>');

    p.push(r(4, 12, 8, 8, hood) + r(5, 12, 6, 1, hoodD) + r(6, 17, 4, 2, hoodD));
    p.push(pts([[6, 13, 1, 2], [9, 13, 1, 2]], shade(hood, 0.55)));
    p.push(pts([[4, 13, 1, 3], [11, 13, 1, 3]], pack));
    [['P', 5, '#80cbc4'], ['N', 7, '#f48fb1'], ['M', 10, '#b39ddb']].forEach(function (b, i) {
      var on = badges.indexOf(b[0]) >= 0;
      p.push(r(b[1], 15, 1, 1, on ? b[2] : '#ffffff', ' class="badge b' + (i + 1) + '" opacity="' + (on ? 1 : 0.35) + '"'));
    });

    p.push('<g class="al-d">' + r(3, 13, 1, 5, hoodD) + r(3, 18, 1, 1, skin) + '</g>');
    p.push('<g class="al-u">' + pts([[3, 12], [2, 11], [2, 10]], hoodD) + r(2, 9, 1, 1, skin) + '</g>');
    p.push('<g class="ar-d">' + r(12, 13, 1, 5, hoodD) + r(12, 18, 1, 1, skin) + '</g>');
    p.push('<g class="ar-u">' + pts([[12, 12], [13, 11], [13, 10]], hoodD) + r(13, 9, 1, 1, skin) + '</g>');
    p.push('<g class="ar-w">' + pts([[12, 12], [13, 11], [14, 10]], hoodD) + r(14, 9, 1, 1, skin) + '</g>');
    p.push('<g class="ar-h">' + r(12, 9, 1, 4, hoodD) + r(12, 8, 1, 1, skin) + '</g>');

    if (fr === 'lang') p.push(r(3, 6, 1, 7, hc) + r(12, 6, 1, 7, hc));
    if (fr === 'zopf') p.push(r(13, 5, 1, 5, hc) + r(14, 6, 1, 3, hc) + r(13, 5, 1, 1, acc));
    if (fr === 'dutt') p.push(r(6, 1, 4, 2, hc) + r(7, 0, 2, 1, hc));
    if (fr === 'kopftuch') {
      p.push(r(5, 2, 6, 1, hc) + r(4, 3, 8, 1, hc) + r(3, 4, 10, 9, hc) + r(4, 13, 8, 1, hc) + r(3, 12, 1, 1, shade(hc, -0.2)) + r(12, 12, 1, 1, shade(hc, -0.2)));
      p.push(r(5, 5, 6, 7, skin));
    } else {
      p.push(r(3, 7, 1, 2, skin) + r(12, 7, 1, 2, skin) + r(4, 4, 8, 8, skin));
    }
    if (fr === 'kurz') p.push(r(5, 3, 6, 1, hc) + r(4, 4, 8, 1, hc) + r(4, 5, 1, 2, hc) + r(11, 5, 1, 2, hc) + r(5, 5, 2, 1, hc));
    if (fr === 'locken') p.push(pts([[5, 2], [7, 2], [9, 2], [4, 3, 8, 1], [3, 4, 10, 1], [3, 5, 2, 1], [11, 5, 2, 1], [3, 6, 1, 2], [12, 6, 1, 2], [6, 5], [9, 5]], hc));
    if (fr === 'lang' || fr === 'zopf') p.push(r(5, 3, 6, 1, hc) + r(4, 4, 8, 1, hc) + r(3, 5, 3, 1, hc) + r(10, 5, 3, 1, hc) + r(4, 6, 1, 1, hc) + r(11, 6, 1, 1, hc));
    if (fr === 'dutt') p.push(r(5, 3, 6, 1, hc) + r(4, 4, 8, 1, hc) + r(4, 5, 1, 1, hc) + r(11, 5, 1, 1, hc));
    if (fr === 'iro') p.push(r(7, 0, 2, 4, hc) + r(6, 3, 4, 1, hc) + r(6, 4, 4, 1, hc));
    if (fr === 'glatze') p.push(r(5, 4, 2, 1, shade(skin, 0.35)));
    if (bart) p.push(r(4, 9, 2, 1, hc) + r(10, 9, 2, 1, hc) + r(4, 10, 8, 1, hc) + r(5, 11, 6, 1, hc));
    p.push('<g class="eyes">' + r(6, 7, 1, 1, INK) + r(9, 7, 1, 1, INK) + '</g>');
    p.push(r(5, 8, 1, 1, '#e57373', ' opacity=".55"') + r(10, 8, 1, 1, '#e57373', ' opacity=".55"'));
    p.push('<g class="m-smile">' + r(6, 9, 1, 1, INK) + r(7, 10, 2, 1, INK) + r(9, 9, 1, 1, INK) + '</g>');
    p.push('<g class="m-o" opacity="0">' + r(7, 9, 2, 2, INK) + '</g>');
    if (ex === 'brille') p.push(pts([[5, 6, 6, 1], [5, 7], [7, 7, 2, 1], [10, 7], [5, 8], [7, 8], [8, 8], [10, 8]], ef && ef !== 'auto' ? ef : INK));
    if (ex === 'sonnenbrille') { var sg = ef && ef !== 'auto' ? ef : INK; p.push(r(4, 7, 8, 1, sg) + r(5, 8, 2, 1, sg) + r(9, 8, 2, 1, sg) + r(5, 7, 1, 1, '#9fa8da')); }
    if (ex === 'kopfhoerer') p.push(r(5, 2, 6, 1, INK) + r(4, 3, 1, 1, INK) + r(11, 3, 1, 1, INK) + r(3, 4, 1, 2, INK) + r(12, 4, 1, 2, INK) + r(2, 6, 2, 3, acc) + r(12, 6, 2, 3, acc));
    if (ex === 'cap') p.push(r(5, 2, 6, 1, acc) + r(4, 3, 8, 2, acc) + r(12, 4, 3, 1, shade(acc, -0.3)) + r(7, 1, 2, 1, shade(acc, -0.3)));
    if (ex === 'muetze') p.push(r(7, 0, 2, 1, shade(acc, 0.5)) + r(5, 1, 6, 1, acc) + r(4, 2, 8, 2, acc) + r(4, 4, 8, 1, shade(acc, -0.25)));
    if (ex === 'krone') p.push(pts([[4, 1], [7, 0, 2, 1], [11, 1], [4, 2, 8, 2]], '#f9c623') + r(7, 2, 2, 1, '#c2185b') + r(5, 3, 1, 1, '#00a693') + r(10, 3, 1, 1, '#00a693'));
    p.push('<g class="dots3" opacity="0">' + r(13, 2, 1, 1, '#00796b') + r(14, 0, 1, 1, '#00796b') + r(15, -1, 1, 1, '#00796b') + '</g>');
    p.push('</g></svg>');
    return p.join('');
  }

  // Reward for correct answers: stars, a golden glow from 3, a crown from 4, a pulsing glow from 5
  function mini(rows, col) {
    var o = '';
    rows.forEach(function (row, y) { for (var x = 0; x < row.length; x++) if (row[x] !== '.') o += r(x, y, 1, 1, row[x] === 'y' ? '#fff3b0' : row[x] === 'p' ? '#c2185b' : col); });
    return '<svg viewBox="0 0 ' + rows[0].length + ' ' + rows.length + '" shape-rendering="crispEdges">' + o + '</svg>';
  }
  var STAR = ['..Y..', '.YyY.', 'YYYYY', '.YYY.', 'Y...Y'], CROWN = ['Y.Y.Y', 'YYYYY', 'YpYpY', 'YYYYY'];
  function reward(n) {
    n = Math.max(0, Math.min(6, n | 0)); if (!n) return '';
    var st = ''; for (var i = 0; i < n; i++) st += '<i>' + mini(STAR, '#f9c623') + '</i>';
    return '<div class="rw">' + (n >= 4 ? '<b>' + mini(CROWN, '#f9c623') + '</b>' : '') + '<span>' + st + '</span></div>';
  }
  g.Figur = { O: O, KEYS: KEYS, norm: norm, random: random, svg: svg, shade: shade, reward: reward };
})(typeof window !== 'undefined' ? window : globalThis);
