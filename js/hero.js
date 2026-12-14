/* Z2 Auto — hero canvas: a wet street at night.
   Procedural (no images): city bokeh, light trails coming and going, reflections, rain.
   Pauses when off screen or in a background tab; draws a single still frame
   when the visitor prefers reduced motion. */
(function () {
  "use strict";
  var canvas = document.getElementById("hero-canvas");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d", { alpha: false });
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var W = 0, H = 0, DPR = 1, bg = null, running = false, visible = true, last = 0, raf = 0;
  var hy = 0, vx = 0;               // horizon line and vanishing point
  var cars = [], drops = [], scrollShift = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function makeBackground() {
    bg = document.createElement("canvas");
    bg.width = W; bg.height = H;
    var b = bg.getContext("2d");
    var sky = b.createLinearGradient(0, 0, 0, hy);
    sky.addColorStop(0, "#06080b"); sky.addColorStop(1, "#141c26");
    b.fillStyle = sky; b.fillRect(0, 0, W, hy);
    // road: dark, slightly blue, with a wet sheen near the horizon
    var road = b.createLinearGradient(0, hy, 0, H);
    road.addColorStop(0, "#1a2430"); road.addColorStop(.25, "#0e1319"); road.addColorStop(1, "#07090c");
    b.fillStyle = road; b.fillRect(0, hy, W, H - hy);

    // city bokeh above the horizon, mirrored as long smears on the wet road
    var palette = ["255,190,120", "238,243,247", "79,209,232", "255,70,81", "255,160,80"];
    for (var i = 0; i < 70; i++) {
      var x = rand(0, W), y = hy - rand(4, H * .28) * Math.pow(Math.random(), 1.6);
      var r = rand(2, 9) * DPR * (y > hy - 40 * DPR ? .6 : 1);
      var col = palette[(Math.random() * palette.length) | 0];
      var a = rand(.12, .45);
      var g = b.createRadialGradient(x, y, 0, x, y, r * 2.4);
      g.addColorStop(0, "rgba(" + col + "," + a + ")"); g.addColorStop(1, "rgba(" + col + ",0)");
      b.fillStyle = g; b.beginPath(); b.arc(x, y, r * 2.4, 0, Math.PI * 2); b.fill();
      // reflection smear
      var len = rand(.15, .55) * (H - hy);
      var rg = b.createLinearGradient(0, hy, 0, hy + len);
      rg.addColorStop(0, "rgba(" + col + "," + (a * .45) + ")"); rg.addColorStop(1, "rgba(" + col + ",0)");
      b.fillStyle = rg; b.fillRect(x - r * .5, hy + (hy - y) * .3, r, len);
    }
    // lane markings converging to the vanishing point
    b.strokeStyle = "rgba(238,243,247,.07)"; b.lineWidth = 2 * DPR;
    [-1.4, -.45, .45, 1.4].forEach(function (k) {
      b.beginPath(); b.moveTo(vx, hy); b.lineTo(vx + k * W * .7, H); b.stroke();
    });
    // puddle highlights
    for (var p = 0; p < 9; p++) {
      var px = rand(0, W), py = rand(hy + (H - hy) * .2, H), pw = rand(60, 220) * DPR, ph = pw * rand(.05, .12);
      var pg = b.createRadialGradient(px, py, 0, px, py, pw);
      pg.addColorStop(0, "rgba(140,170,200,.07)"); pg.addColorStop(1, "rgba(140,170,200,0)");
      b.fillStyle = pg; b.save(); b.translate(px, py); b.scale(1, ph / pw); b.beginPath(); b.arc(0, 0, pw, 0, Math.PI * 2); b.fill(); b.restore();
    }
  }

  function spawnCar(initial) {
    var coming = Math.random() < .5;
    return {
      lane: coming ? rand(.35, 1.3) : rand(-1.3, -.35),
      t: initial ? Math.random() : (coming ? 0 : 1),
      speed: rand(.10, .22),
      coming: coming,
      trail: []
    };
  }

  function resize() {
    var rect = canvas.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = Math.max(1, Math.round(rect.width * DPR));
    H = Math.max(1, Math.round(rect.height * DPR));
    canvas.width = W; canvas.height = H;
    hy = H * .52; vx = W * .64;
    makeBackground();
    var n = Math.round(Math.min(22, Math.max(10, W / (90 * DPR))));
    cars = []; for (var i = 0; i < n; i++) cars.push(spawnCar(true));
    drops = []; for (var j = 0; j < Math.min(160, W / (8 * DPR)); j++) drops.push({ x: rand(0, W), y: rand(0, H), l: rand(10, 26) * DPR, v: rand(.9, 1.5) });
  }

  function project(lane, t) {
    var e = t * t;            // perspective easing: slow far away, fast close up
    return { x: vx + scrollShift + lane * e * W * .55, y: hy + (H - hy) * e, s: .15 + e * 1.6 };
  }

  function drawCar(c) {
    var p = project(c.lane, c.t);
    c.trail.push(p); if (c.trail.length > 16) c.trail.shift();
    var col = c.coming ? "238,246,255" : "255,58,70";
    // light trail
    ctx.lineCap = "round";
    for (var i = 1; i < c.trail.length; i++) {
      var a = c.trail[i - 1], b = c.trail[i], k = i / c.trail.length;
      ctx.strokeStyle = "rgba(" + col + "," + (k * .55) + ")";
      ctx.lineWidth = Math.max(1, b.s * 4.2 * DPR * k);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    // lamp pair + glow
    var r = Math.max(1.2, p.s * 3.2 * DPR), gap = p.s * 14 * DPR;
    [-1, 1].forEach(function (sd) {
      var x = p.x + sd * gap * .5;
      var g = ctx.createRadialGradient(x, p.y, 0, x, p.y, r * 6);
      g.addColorStop(0, "rgba(" + col + ",.9)"); g.addColorStop(.25, "rgba(" + col + ",.25)"); g.addColorStop(1, "rgba(" + col + ",0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, p.y, r * 6, 0, Math.PI * 2); ctx.fill();
      // reflection on the wet road
      var rl = r * 26;
      var rg = ctx.createLinearGradient(0, p.y, 0, p.y + rl);
      rg.addColorStop(0, "rgba(" + col + ",.28)"); rg.addColorStop(1, "rgba(" + col + ",0)");
      ctx.fillStyle = rg; ctx.fillRect(x - r * .7, p.y + r, r * 1.4, rl);
    });
  }

  function frame(now) {
    var dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    ctx.drawImage(bg, 0, 0);
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i];
      c.t += (c.coming ? 1 : -1) * c.speed * dt * (c.coming ? 1 : .6);
      if (c.t > 1.08 || c.t < 0) { cars[i] = spawnCar(false); continue; }
      drawCar(c);
    }
    // rain
    ctx.strokeStyle = "rgba(200,220,240,.16)"; ctx.lineWidth = 1 * DPR;
    ctx.beginPath();
    for (var j = 0; j < drops.length; j++) {
      var d = drops[j];
      d.y += d.l * d.v * dt * 38; d.x -= d.l * .18 * dt * 38;
      if (d.y > H) { d.y = -d.l; d.x = rand(0, W * 1.1); }
      ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + d.l * .18, d.y - d.l);
    }
    ctx.stroke();
    if (running) raf = requestAnimationFrame(frame);
  }

  function still() {
    // one representative frame for reduced motion
    ctx.drawImage(bg, 0, 0);
    cars.forEach(function (c) { c.trail = []; for (var s = 0; s < 8; s++) { c.trail.push(project(c.lane, Math.max(0, c.t - (c.coming ? 1 : -1) * .012 * (8 - s)))); } drawCar(c); });
  }

  function start() {
    if (reduce.matches) { running = false; cancelAnimationFrame(raf); resize(); still(); return; }
    if (running || !visible || document.hidden) return;
    running = true; last = performance.now(); raf = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  resize();
  start();
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { resize(); if (reduce.matches) still(); }, 150); });
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible ? start() : stop(); }).observe(canvas);
  }
  if (reduce.addEventListener) reduce.addEventListener("change", function () { stop(); start(); });
  window.addEventListener("scroll", function () { scrollShift = -Math.min(window.scrollY, H / DPR) * .35 * DPR; }, { passive: true });

  // test hook: render a deterministic number of frames with the loop stopped
  window.__z2HeroStep = function (n) { stop(); for (var i = 0; i < n; i++) frame(last + 16.7); };
})();
