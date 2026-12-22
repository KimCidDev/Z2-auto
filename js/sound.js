/* Z2 Auto — optional sound. Off by default; nothing is created until "Sound on" is clicked.
   Short synthesized cues only (key click, dash chime, soft tick). No engine loops, no music. */
(function () {
  'use strict';
  var ctx = null, out = null, on = false;
  function ensure() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC(); out = ctx.createGain(); out.gain.value = .14; out.connect(ctx.destination); return ctx;
  }
  function env(g, t, a, p, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  function noise(sec) { var n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); return b; }
  var cues = {
    key: function (t) { // two mechanical clicks, like a key turning
      [0, .07].forEach(function (o, i) {
        var s = ctx.createBufferSource(); s.buffer = noise(.04);
        var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = i ? 2600 : 1800; f.Q.value = 3;
        var g = ctx.createGain(); env(g, t + o, .002, .9, .05); s.connect(f); f.connect(g); g.connect(out); s.start(t + o);
      });
    },
    chime: function (t) { // dash chime
      [660, 990].forEach(function (fr, i) {
        var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = fr;
        env(g, t + i * .12, .006, .45, .35); o.connect(g); g.connect(out); o.start(t + i * .12); o.stop(t + i * .12 + .45);
      });
    },
    shift: function (t) { // a gear going in: low thunk plus a short metallic click
      var s = ctx.createBufferSource(); s.buffer = noise(.12);
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
      var g = ctx.createGain(); env(g, t, .003, 1.2, .11); s.connect(f); f.connect(g); g.connect(out); s.start(t);
      var o = ctx.createOscillator(), g2 = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(60, t + .12);
      env(g2, t, .002, .7, .12); o.connect(g2); g2.connect(out); o.start(t); o.stop(t + .16);
      var c = ctx.createBufferSource(); c.buffer = noise(.025); var cf = ctx.createBiquadFilter(); cf.type = 'bandpass'; cf.frequency.value = 3200; cf.Q.value = 4;
      var g3 = ctx.createGain(); env(g3, t + .015, .001, .5, .03); c.connect(cf); cf.connect(g3); g3.connect(out); c.start(t + .015);
    },
    tick: function (t) { var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = 1900; env(g, t, .002, .18, .025); o.connect(g); g.connect(out); o.start(t); o.stop(t + .05); }
  };
  window.Z2Sound = {
    isOn: function () { return on; },
    set: function (v) { on = !!v; if (on && ensure() && ctx.state === 'suspended') ctx.resume(); if (!on && ctx) ctx.suspend(); return on; },
    play: function (n) { if (on && ctx && cues[n]) cues[n](ctx.currentTime + .01); }
  };
})();
