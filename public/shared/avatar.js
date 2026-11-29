/* Avatars in four styles from the same look (see figur.js for the look keys).
   pixel: 8-bit figure, paper: flat and friendly, chalk: drawn on a blackboard, clear: calm initials for serious rooms. */
(function (g) {
  'use strict';
  var F = g.Figur, O = F.O;

  function initials(name) {
    var p = String(name || '?').trim().split(/\s+/);
    return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // Shared shapes for paper and chalk. viewBox 0 0 40 64, feet at y=62.
  function drawn(look, chalk) {
    var L = F.norm(look), skin = O.haut[L.h], hair = O.haar[L.c], top = O.hoodie[L.k], fr = O.frisur[L.f], ex = O.extra[L.x];
    var ef = O.extrafarbe[L.e], acc = ef && ef !== 'auto' ? ef : '#1b1035';
    var line = chalk ? '#f4f1e8' : 'none', sw = chalk ? 1.3 : 0;
    function fill(c) { return chalk ? 'none' : c; }
    function stroke(c) { return chalk ? (c || line) : 'none'; }
    var cs = chalk ? { skin: '#f4f1e8', hair: soft(hair), top: soft(top), acc: soft(acc) } : { skin: skin, hair: hair, top: top, acc: acc };
    var o = '';
    if (!chalk) o += '<ellipse cx="20" cy="62" rx="12" ry="2" fill="rgba(0,0,0,.12)"/>';
    // legs + body
    if (chalk) o += '<path d="M16 50 l-1.5 11 M24 50 l1.5 11" stroke="#f4f1e8" stroke-width="2.2" stroke-linecap="round" fill="none"/>';
    else o += '<rect x="13" y="49" width="5" height="12" rx="2.5" fill="#2b2350"/><rect x="22" y="49" width="5" height="12" rx="2.5" fill="#2b2350"/>';
    o += '<path class="arm l" d="M10 34 q-5 6 -3 13" stroke="' + (chalk ? cs.top : cs.top) + '" stroke-width="5" stroke-linecap="round" fill="none"/>';
    o += '<path class="arm r" d="M30 34 q5 6 3 13" stroke="' + cs.top + '" stroke-width="5" stroke-linecap="round" fill="none"/>';
    o += '<path d="M9 52 V38 q0 -6 7 -7 h8 q7 1 7 7 V52 z" fill="' + fill(cs.top) + '" stroke="' + stroke(cs.top) + '" stroke-width="' + (chalk ? 1.6 : 0) + '"/>';
    // hair behind head
    if (fr === 'lang') o += '<path d="M8 22 q0 -13 12 -13 q12 0 12 13 v12 h-5 v-10 h-14 v10 h-5 z" fill="' + fill(cs.hair) + '" stroke="' + stroke(cs.hair) + '" stroke-width="' + sw + '"/>';
    if (fr === 'kopftuch') o += '<path d="M7 22 q0 -15 13 -15 q13 0 13 15 q0 12 -6 16 h-14 q-6 -4 -6 -16 z" fill="' + fill(cs.hair) + '" stroke="' + stroke(cs.hair) + '" stroke-width="' + sw + '"/>';
    // head
    o += '<circle cx="20" cy="21" r="10" fill="' + fill(cs.skin) + '" stroke="' + stroke(cs.skin) + '" stroke-width="' + sw + '"/>';
    // hair on top
    if (fr === 'kurz') o += '<path d="M10 19 q1 -10 10 -10 q9 0 10 10 q-4 -5 -10 -5 q-6 0 -10 5 z" fill="' + fill(cs.hair) + '" stroke="' + stroke(cs.hair) + '" stroke-width="' + sw + '"/>';
    if (fr === 'locken') o += '<path d="M9 20 q-2 -4 1 -7 q0 -5 5 -5 q2 -3 5 -1 q3 -2 6 1 q4 0 4 5 q3 3 1 7 q-3 -6 -11 -6 q-8 0 -11 6 z" fill="' + fill(cs.hair) + '" stroke="' + stroke(cs.hair) + '" stroke-width="' + sw + '"/>';
    if (fr === 'lang' || fr === 'zopf' || fr === 'dutt') o += '<path d="M10 20 q0 -11 10 -11 q10 0 10 11 q-3 -6 -10 -6 q-7 0 -10 6 z" fill="' + fill(cs.hair) + '" stroke="' + stroke(cs.hair) + '" stroke-width="' + sw + '"/>';
    if (fr === 'zopf') o += '<path d="M29 18 q6 4 4 14" stroke="' + cs.hair + '" stroke-width="4" stroke-linecap="round" fill="none"/>';
    if (fr === 'dutt') o += '<circle cx="20" cy="8" r="4" fill="' + fill(cs.hair) + '" stroke="' + stroke(cs.hair) + '" stroke-width="' + sw + '"/>';
    if (fr === 'iro') o += '<path d="M17 13 l3 -8 l3 8 z" fill="' + fill(cs.hair) + '" stroke="' + stroke(cs.hair) + '" stroke-width="' + sw + '"/>';
    if (fr === 'kopftuch') o += '<path d="M10 20 q0 -10 10 -10 q10 0 10 10 q-3 -4 -10 -4 q-7 0 -10 4 z" fill="' + fill(cs.hair) + '" stroke="' + stroke(cs.hair) + '" stroke-width="' + sw + '"/>';
    if (L.b === 1) o += '<path d="M12 23 q0 9 8 9 q8 0 8 -9 q-3 4 -8 4 q-5 0 -8 -4 z" fill="' + fill(cs.hair) + '" stroke="' + stroke(cs.hair) + '" stroke-width="' + sw + '"/>';
    // face
    var ink = chalk ? '#f4f1e8' : '#1b1035';
    o += '<circle class="eye" cx="16.5" cy="21" r="1.2" fill="' + ink + '"/><circle class="eye" cx="23.5" cy="21" r="1.2" fill="' + ink + '"/>';
    o += '<path class="mouth" d="M17 25.5 q3 2.5 6 0" stroke="' + ink + '" stroke-width="1.2" fill="none" stroke-linecap="round"/>';
    if (!chalk) o += '<circle cx="14" cy="24" r="1.6" fill="#ff8a8a" opacity=".35"/><circle cx="26" cy="24" r="1.6" fill="#ff8a8a" opacity=".35"/>';
    // extras
    if (ex === 'brille') o += '<g fill="none" stroke="' + cs.acc + '" stroke-width="1.2"><circle cx="16.5" cy="21" r="2.6"/><circle cx="23.5" cy="21" r="2.6"/><path d="M19.1 21 h1.8"/></g>';
    if (ex === 'sonnenbrille') o += '<g fill="' + (chalk ? 'none' : '#1b1035') + '" stroke="' + cs.acc + '" stroke-width="1"><rect x="13.5" y="19" width="5.5" height="3.6" rx="1.4"/><rect x="21" y="19" width="5.5" height="3.6" rx="1.4"/></g>';
    if (ex === 'kopfhoerer') o += '<g fill="' + fill(cs.acc) + '" stroke="' + cs.acc + '" stroke-width="1.6"><path d="M9 21 q0 -13 11 -13 q11 0 11 13" fill="none"/><rect x="7" y="19" width="4" height="7" rx="2"/><rect x="29" y="19" width="4" height="7" rx="2"/></g>';
    if (ex === 'cap') o += '<path d="M10 16 q1 -8 10 -8 q9 0 10 8 h5 q0 2 -3 2 h-22 z" fill="' + fill(cs.acc) + '" stroke="' + stroke(cs.acc) + '" stroke-width="' + sw + '"/>';
    if (ex === 'muetze') o += '<path d="M10 17 q0 -10 10 -10 q10 0 10 10 z" fill="' + fill(cs.acc) + '" stroke="' + stroke(cs.acc) + '" stroke-width="' + sw + '"/><circle cx="20" cy="6" r="2.5" fill="' + fill(cs.acc) + '" stroke="' + stroke(cs.acc) + '" stroke-width="' + sw + '"/>';
    if (ex === 'krone') o += '<path d="M13 11 l2 -6 l3 4 l2 -5 l2 5 l3 -4 l2 6 z" fill="' + (chalk ? 'none' : '#f9c623') + '" stroke="' + (chalk ? '#f9e79f' : '#c78a00') + '" stroke-width="1"/>';
    return '<svg viewBox="0 0 40 64" class="av ' + (chalk ? 'av-chalk' : 'av-paper') + '"' + (chalk ? ' filter="url(#chalky)"' : '') + '>' + o + '</svg>';
  }
  function soft(hex) {
    // chalk colours: lighter, dusty versions of the original colour
    var n = parseInt(String(hex).slice(1), 16); if (isNaN(n)) return '#f4f1e8';
    var r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255;
    r = Math.round(r + (255 - r) * 0.45); gg = Math.round(gg + (255 - gg) * 0.45); b = Math.round(b + (255 - b) * 0.45);
    return 'rgb(' + r + ',' + gg + ',' + b + ')';
  }
  function clear(look, name) {
    var L = F.norm(look), c = ['#2f4a6d', '#5b6b7c', '#3e6259', '#6b5b7c', '#7c6a4f', '#40576b', '#6d4b4b', '#4b5d6d', '#3f5f4a', '#6a5a4a'][L.k % 10];
    return '<svg viewBox="0 0 40 64" class="av av-clear"><circle cx="20" cy="40" r="17" fill="' + c + '"/><circle cx="20" cy="40" r="19" fill="none" stroke="' + c + '" stroke-opacity=".25" stroke-width="2"/>' +
      '<text x="20" y="45.5" text-anchor="middle" font-family="Inter, Helvetica, Arial, sans-serif" font-size="14" font-weight="600" fill="#fff">' + esc(initials(name)) + '</text></svg>';
  }
  function render(look, style, name) {
    if (style === 'paper') return drawn(look, false);
    if (style === 'chalk') return drawn(look, true);
    if (style === 'clear') return clear(look, name);
    return F.svg(look);
  }
  // One hidden SVG with the chalk texture filter; call once per page.
  function defs() {
    return '<svg width="0" height="0" class="defs" aria-hidden="true"><filter id="chalky"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="3"/>' +
      '<feDisplacementMap in="SourceGraphic" scale="1.2"/></filter></svg>';
  }
  g.Avatar = { render: render, defs: defs, initials: initials };
})(typeof window !== 'undefined' ? window : globalThis);
