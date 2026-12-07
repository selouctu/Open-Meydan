/* Tiny synth for stage sounds. No audio files: every sound is generated.
   The world changes the timbre: night and Game Boy = 8-bit square, meydan = softer triangle, classic and business = quiet sine. */
(function (g) {
  'use strict';
  var ac = null, out = null, wave = 'square', gain = 1, on = false;
  var WAVE = { pixel: ['square', 1], gameboy: ['square', 1], classic: ['sine', 1.2], meydan: ['triangle', 1.25], business: ['sine', 1.2] };
  function ctx() {
    if (!ac) {
      var A = g.AudioContext || g.webkitAudioContext; if (!A) return null;
      ac = new A(); out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume().catch(function () { });
    return ac;
  }
  function tn(f, t, d, o) {
    o = o || {}; var os = ac.createOscillator(), gg = ac.createGain(), t0 = ac.currentTime + t, v = (o.v || 0.07) * gain;
    os.type = o.w || wave; os.frequency.setValueAtTime(f, t0); if (o.f2) os.frequency.exponentialRampToValueAtTime(o.f2, t0 + d);
    gg.gain.setValueAtTime(0.0001, t0); gg.gain.linearRampToValueAtTime(v, t0 + 0.006); gg.gain.setValueAtTime(v, t0 + d * 0.7);
    gg.gain.exponentialRampToValueAtTime(0.0001, t0 + d); os.connect(gg); gg.connect(out); os.start(t0); os.stop(t0 + d + 0.03);
  }
  function nz(t, d, v) {
    var n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0);
    for (var i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = ac.createBufferSource(), gg = ac.createGain(); s.buffer = b; gg.gain.value = (v || 0.05) * gain; s.connect(gg); gg.connect(out); s.start(ac.currentTime + t);
  }
  function N(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  var S = {
    slide: function () { tn(N(76), 0, 0.05, { v: 0.04 }); tn(N(83), 0.05, 0.07, { v: 0.04 }); },
    frag: function () { tn(N(88), 0, 0.045, { v: 0.03, w: 'triangle' }); },
    open: function () { [72, 76, 79, 84].forEach(function (m, k) { tn(N(m), k * 0.07, 0.09, { v: 0.06 }); }); },
    join: function () { tn(N(79 + Math.floor(Math.random() * 5)), 0, 0.04, { v: 0.03 }); },
    tick: function () { tn(N(84), 0, 0.05, { v: 0.05 }); },
    last: function () { tn(N(91), 0, 0.07, { v: 0.07 }); },
    end: function () { tn(N(67), 0, 0.16, { v: 0.08 }); tn(N(60), 0.17, 0.32, { v: 0.08 }); },
    reveal: function () { [67, 72, 76, 79].forEach(function (m, k) { tn(N(m), k * 0.09, 0.1, { v: 0.06 }); }); tn(N(84), 0.36, 0.4, { v: 0.07 }); },
    clap: function () { nz(0, 0.05, 0.08); },
    go: function () { tn(N(72), 0, 0.12, { v: 0.07 }); tn(N(72), 0.25, 0.12, { v: 0.07 }); tn(N(84), 0.5, 0.35, { v: 0.08 }); },
    win: function () { nz(0, 0.25, 0.05); [72, 76, 79, 84, 88].forEach(function (m, k) { tn(N(m), 0.05 + k * 0.06, 0.08, { v: 0.06 }); }); tn(N(91), 0.36, 0.5, { v: 0.07 }); },
    level: function () { [60, 64, 67, 72, 76, 79, 84].forEach(function (m, k) { tn(N(m), k * 0.06, 0.08, { v: 0.055 }); }); tn(N(88), 0.45, 0.45, { v: 0.06 }); },
    roll: function () { for (var k = 0; k < 14; k++) tn(N(70 + (k % 4) * 3), k * 0.07, 0.05, { v: 0.035 }); },
    fanfare: function () {
      [[72, 0], [72, 0.12], [72, 0.24], [76, 0.36], [79, 0.6], [76, 0.84], [79, 0.96], [84, 1.1]].forEach(function (x) {
        tn(N(x[0]), x[1], x[0] === 84 ? 0.6 : 0.11, { v: 0.06 }); tn(N(x[0] - 24), x[1], 0.11, { v: 0.04, w: 'triangle' });
      });
    }
  };
  g.MeydanSfx = {
    style: function (theme) { var w = WAVE[theme] || WAVE.pixel; wave = w[0]; gain = w[1]; },
    enable: function (v) { on = !!v; if (on) ctx(); return on; },
    get on() { return on; },
    state: function () { return ac ? ac.state : 'none'; },
    play: function (name) { if (!on || !S[name] || document.hidden || !ctx()) return; try { S[name](); } catch (e) { } }
  };
})(window);
