/* Z2 Auto — optional sound effects.
   Silent by default. No AudioContext exists until the visitor clicks "Sound on".
   All sounds are synthesized (no audio files). The choice is not remembered between visits. */
(function () {
  "use strict";
  var ctx = null, master = null, enabled = false;

  function ensure() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.18;
    master.connect(ctx.destination);
    return ctx;
  }

  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  function noiseBuffer(sec) {
    var len = Math.floor(ctx.sampleRate * sec), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  var sounds = {
    // short engine blip: two detuned saws through a sweeping low-pass
    ignite: function (t) {
      var f = ctx.createBiquadFilter(); f.type = "lowpass"; f.Q.value = 6;
      f.frequency.setValueAtTime(220, t); f.frequency.exponentialRampToValueAtTime(1600, t + 0.35); f.frequency.exponentialRampToValueAtTime(300, t + 0.9);
      var g = ctx.createGain(); env(g, t, 0.04, 0.9, 0.85);
      [0, 7].forEach(function (det) {
        var o = ctx.createOscillator(); o.type = "sawtooth"; o.detune.value = det;
        o.frequency.setValueAtTime(48, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.35); o.frequency.exponentialRampToValueAtTime(60, t + 0.9);
        o.connect(f); o.start(t); o.stop(t + 1);
      });
      f.connect(g); g.connect(master);
    },
    tick: function (t) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "square"; o.frequency.value = 2400; env(g, t, 0.002, 0.25, 0.03);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.05);
    },
    whoosh: function (t) {
      var n = ctx.createBufferSource(); n.buffer = noiseBuffer(0.6);
      var f = ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.2;
      f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.45);
      var g = ctx.createGain(); env(g, t, 0.12, 0.5, 0.4);
      n.connect(f); f.connect(g); g.connect(master); n.start(t); n.stop(t + 0.6);
    },
    confirm: function (t) {
      [880, 1320].forEach(function (fr, i) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "triangle"; o.frequency.value = fr; env(g, t + i * 0.11, 0.005, 0.5, 0.16);
        o.connect(g); g.connect(master); o.start(t + i * 0.11); o.stop(t + i * 0.11 + 0.2);
      });
    }
  };

  window.Z2Sound = {
    isOn: function () { return enabled; },
    setOn: function (on) {
      enabled = !!on;
      if (enabled && ensure() && ctx.state === "suspended") ctx.resume();
      if (!enabled && ctx) ctx.suspend();
      return enabled;
    },
    play: function (name) {
      if (!enabled || !ctx || !sounds[name]) return;
      sounds[name](ctx.currentTime + 0.01);
    }
  };
})();
