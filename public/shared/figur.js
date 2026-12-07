/* 8-bit character renderer for stage and phone.
   A look is a handful of small numbers, never free text. Sprite 16 x 26 pixels.
   Palette keys keep their original German names: haut = skin, frisur = hairstyle, haar = hair colour,
   hoodie = colour of the clothes, extra = headwear and glasses, schuhe = shoes, bart = beard, extrafarbe = accessory colour,
   gewand = kind of clothes, zubehoer = something to hold. */
(function (g) {
  'use strict';
  var O = {
    haut: ['#f7d7bd', '#eebb93', '#d9a066', '#b9794a', '#8d5631', '#5f3a22'],
    frisur: ['kurz', 'locken', 'lang', 'zopf', 'dutt', 'kopftuch', 'iro', 'glatze'],
    haar: ['#1b1035', '#3b2417', '#6d4428', '#b5651d', '#e3c27a', '#c2185b', '#00a693', '#7e57c2', '#ff8a00', '#eceff1', '#8e8e93'],
    hoodie: ['#00796b', '#c2185b', '#1b1035', '#5e35b1', '#f9a825', '#1e88e5', '#e53935', '#eceff1', '#2e7d32', '#ff7043'],
    extra: ['ohne', 'brille', 'sonnenbrille', 'kopfhoerer', 'cap', 'muetze', 'krone', 'fes', 'takke', 'kavuk', 'sarik', 'boerk'],
    schuhe: ['#ffffff', '#1b1035', '#f9a825', '#c2185b', '#00e5d1', '#e53935'],
    bart: ['ohne', 'bart', 'schnurrbart'],
    extrafarbe: ['auto', '#1b1035', '#eceff1', '#e53935', '#ff7043', '#f9a825', '#2e7d32', '#00a693', '#1e88e5', '#5e35b1', '#c2185b'],
    gewand: ['hoodie', 'kaftan', 'cuebbe', 'yelek', 'anzug'],
    zubehoer: ['ohne', 'tesbih', 'buch', 'teppich']
  };
  var KEYS = { h: 'haut', f: 'frisur', c: 'haar', k: 'hoodie', x: 'extra', s: 'schuhe', b: 'bart', e: 'extrafarbe', g: 'gewand', a: 'zubehoer' };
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
    if (Math.random() < 0.5) o.g = 0;
    if (Math.random() < 0.6) o.a = 0;
    if (o.f === 5) o.b = 0;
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
        ex = O.extra[L.x], shoe = O.schuhe[L.s], bart = L.b === 1, schn = L.b === 2, gw = O.gewand[L.g], zb = O.zubehoer[L.a];
    var hoodD = shade(hood, -0.22), pack = L.k === 1 ? '#00796b' : '#c2185b';
    var ef = O.extrafarbe[L.e], acc = ef && ef !== 'auto' ? ef : shoe, pants = gw === 'anzug' ? shade(hood, -0.4) : '#2b2350', sole = shade(shoe, -0.35);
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

    var GOLD = '#e0b23c', LIN = '#f4f1ea';
    if (gw === 'kaftan') {
      // long Ottoman kaftan: overlapping front, toggle fastenings (ilik), wide sash (kuşak)
      var ksk = acc;
      p.push(r(4, 12, 8, 8, hood) + r(3, 20, 10, 2, hood) + r(3, 21, 10, 1, hoodD) + r(6, 12, 4, 1, LIN) + r(7, 13, 2, 1, LIN));
      p.push(r(9, 14, 1, 3, hoodD) + r(9, 19, 1, 2, hoodD) + r(10, 20, 1, 1, hoodD));
      p.push(pts([[8, 14, 3, 1], [8, 16, 3, 1]], shade(GOLD, 0.15)));
      p.push(r(4, 17, 8, 2, ksk) + r(4, 18, 8, 1, shade(ksk, -0.22)) + r(6, 19, 1, 2, ksk) + r(6, 20, 1, 1, shade(ksk, -0.22)));
      p.push(pts([[5, 14], [11, 21]], shade(hood, 0.3)));
    } else if (gw === 'cuebbe') {
      // open robe (cübbe) over a light garment
      p.push(r(5, 12, 6, 10, LIN) + r(4, 12, 2, 8, hood) + r(10, 12, 2, 8, hood) + r(3, 20, 3, 2, hood) + r(10, 20, 3, 2, hood));
      p.push(r(6, 12, 1, 9, shade(hood, 0.25)) + r(9, 12, 1, 9, shade(hood, 0.25)) + r(5, 21, 6, 1, shade(LIN, -0.12)));
    } else if (gw === 'yelek') {
      // embroidered vest (yelek) over a white shirt
      p.push(r(4, 12, 8, 8, LIN) + r(4, 12, 2, 8, hood) + r(10, 12, 2, 8, hood) + r(6, 12, 4, 1, shade(LIN, -0.1)));
      p.push(pts([[6, 13, 1, 6], [9, 13, 1, 6]], GOLD) + pts([[4, 14], [11, 14], [4, 16], [11, 16], [4, 18], [11, 18]], shade(GOLD, 0.25)) + r(4, 19, 8, 1, acc));
    } else if (gw === 'anzug') {
      // suit with white shirt and tie
      var tie = acc;
      p.push(r(4, 12, 8, 8, hood) + r(6, 12, 4, 4, LIN) + r(7, 13, 2, 5, tie) + r(7, 12, 2, 1, shade(tie, -0.25)));
      p.push(pts([[5, 12, 1, 4], [10, 12, 1, 4]], hoodD) + pts([[5, 17], [10, 17]], shade(hood, 0.35)));
    } else {
      p.push(r(4, 12, 8, 8, hood) + r(5, 12, 6, 1, hoodD) + r(6, 17, 4, 2, hoodD));
      p.push(pts([[6, 13, 1, 2], [9, 13, 1, 2]], shade(hood, 0.55)));
      p.push(pts([[4, 13, 1, 3], [11, 13, 1, 3]], pack));
    }
    [['P', 5, '#80cbc4'], ['N', 7, '#f48fb1'], ['M', 10, '#b39ddb']].forEach(function (b, i) {
      var on = badges.indexOf(b[0]) >= 0;
      p.push(r(b[1], 15, 1, 1, on ? b[2] : '#ffffff', ' class="badge b' + (i + 1) + '" opacity="' + (on ? 1 : 0.35) + '"'));
    });

    var arm = gw === 'yelek' ? '#e6e1d6' : gw === 'anzug' ? hood : hoodD;
    p.push('<g class="al-d">' + r(3, 13, 1, 5, arm) + r(3, 18, 1, 1, skin) + '</g>');
    p.push('<g class="al-u">' + pts([[3, 12], [2, 11], [2, 10]], arm) + r(2, 9, 1, 1, skin) + '</g>');
    p.push('<g class="ar-d">' + r(12, 13, 1, 5, arm) + r(12, 18, 1, 1, skin) + '</g>');
    p.push('<g class="ar-u">' + pts([[12, 12], [13, 11], [13, 10]], arm) + r(13, 9, 1, 1, skin) + '</g>');
    p.push('<g class="ar-w">' + pts([[12, 12], [13, 11], [14, 10]], arm) + r(14, 9, 1, 1, skin) + '</g>');
    p.push('<g class="ar-h">' + r(12, 9, 1, 4, arm) + r(12, 8, 1, 1, skin) + '</g>');
    // Things to hold: prayer beads in the right hand, a book in the left, a rug over the left arm
    // Prayer beads (tesbih): loop of beads with a tassel
    if (zb === 'tesbih') p.push('<g class="ar-d">' + pts([[11, 19], [13, 19], [11, 20], [13, 20], [12, 21]], '#6d3b17') + r(12, 22, 1, 1, '#2e7d32') + r(12, 23, 1, 1, '#e0b23c') + '</g>');
    // Book: green cover with a gold frame, pages showing
    if (zb === 'buch') p.push('<g class="al-d">' + r(1, 15, 4, 4, '#1b5e20') + pts([[1, 15, 4, 1], [1, 18, 4, 1]], '#e0b23c') + r(2, 16, 2, 2, '#2e7d32') + r(2, 16, 1, 1, '#e0b23c') + r(4, 16, 1, 2, '#f4f1ea') + '</g>');
    // Rug: folded over the forearm, with an arch pattern and fringe
    if (zb === 'teppich') p.push('<g class="al-d">' + r(0, 14, 3, 6, '#9b1c1c') + r(0, 14, 3, 1, '#6d1414') + pts([[1, 16], [0, 17], [2, 17]], '#e0b23c') + r(0, 20, 3, 1, '#f2c94c') + pts([[0, 15, 1, 5]], '#86181a') + '</g>');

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
    if (schn) p.push(r(5, 9, 6, 1, hc) + r(5, 10, 1, 1, hc) + r(10, 10, 1, 1, hc));
    // Glasses: browline frame and light lenses, the eyes stay visible
    if (ex === 'brille') { var fr2 = acc === '#ffffff' ? INK : acc; p.push(r(5, 6, 6, 1, fr2) + r(4, 7, 1, 1, fr2) + r(11, 7, 1, 1, fr2) + r(5, 7, 3, 2, '#d6ecf5', ' opacity=".3"') + r(8, 7, 3, 2, '#d6ecf5', ' opacity=".3"') + '<g class="eyes">' + r(6, 7, 1, 1, INK) + r(9, 7, 1, 1, INK) + '</g>'); }
    if (ex === 'sonnenbrille') { var sg = acc; p.push(r(4, 7, 8, 1, sg) + r(5, 8, 2, 1, sg) + r(9, 8, 2, 1, sg) + r(5, 7, 1, 1, '#9fa8da')); }
    if (ex === 'kopfhoerer') p.push(r(5, 2, 6, 1, INK) + r(4, 3, 1, 1, INK) + r(11, 3, 1, 1, INK) + r(3, 4, 1, 2, INK) + r(12, 4, 1, 2, INK) + r(2, 6, 2, 3, acc) + r(12, 6, 2, 3, acc));
    if (ex === 'cap') p.push(r(5, 2, 6, 1, acc) + r(4, 3, 8, 2, acc) + r(12, 4, 3, 1, shade(acc, -0.3)) + r(7, 1, 2, 1, shade(acc, -0.3)));
    if (ex === 'muetze') p.push(r(7, 0, 2, 1, shade(acc, 0.5)) + r(5, 1, 6, 1, acc) + r(4, 2, 8, 2, acc) + r(4, 4, 8, 1, shade(acc, -0.25)));
    // Börk of the Janissaries: tall white felt hat falling down the back, golden spoon holder in front
    if (ex === 'boerk') { var bk = '#f3eee4', bkD = '#d8cfbd'; p.push(r(5, -1, 5, 4, bk) + r(9, -1, 3, 1, bk) + r(11, 0, 2, 4, bkD) + r(12, 4, 1, 3, bkD) + r(4, 3, 8, 2, bk) + r(4, 4, 8, 1, bkD) + r(7, 0, 2, 3, GOLD) + r(7, 0, 2, 1, shade(GOLD, 0.3))); }
    if (ex === 'krone') p.push(pts([[4, 1], [7, 0, 2, 1], [11, 1], [4, 2, 8, 2]], '#f9c623') + r(7, 2, 2, 1, '#c2185b') + r(5, 3, 1, 1, '#00a693') + r(10, 3, 1, 1, '#00a693'));
    var own = acc; // "like the shoes" applies to headwear too
    if (ex === 'fes') { var fz = own || '#b3261e'; p.push(r(5, 0, 6, 1, shade(fz, -0.18)) + r(5, 1, 6, 3, fz) + r(6, 1, 1, 3, shade(fz, 0.2)) + r(4, 4, 8, 1, shade(fz, -0.35)) + r(10, 0, 1, 1, INK) + r(11, 1, 1, 3, INK)); }
    if (ex === 'takke') { var tk = own || '#f3eee4'; p.push(r(5, 2, 6, 1, tk) + r(4, 3, 8, 2, tk) + pts([[5, 3], [7, 3], [9, 3], [6, 4], [8, 4], [10, 4]], shade(tk, -0.22)) + r(4, 5, 8, 1, shade(tk, -0.3))); }
    if (ex === 'kavuk') { var kv = own || '#1b5e20'; p.push(r(6, -1, 4, 1, shade(kv, 0.15)) + r(5, 0, 6, 2, kv) + r(3, 2, 10, 3, '#efe5cf') + r(3, 3, 10, 1, '#cdbd98') + pts([[4, 2], [7, 2], [10, 2], [5, 4], [8, 4], [11, 4]], '#ddd0b2') + r(3, 5, 10, 1, '#b9a67c')); }
    if (ex === 'sarik') { var sk = own || '#00796b'; p.push(r(7, 0, 2, 1, sk) + r(5, 1, 6, 1, '#efe5cf') + r(4, 2, 8, 1, '#efe5cf') + r(3, 3, 10, 2, '#efe5cf') + pts([[4, 2, 2, 1], [8, 3, 3, 1], [5, 4, 2, 1], [10, 2, 1, 1]], '#cdbd98') + r(3, 5, 10, 1, '#b9a67c') + r(7, 1, 2, 1, sk)); }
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
