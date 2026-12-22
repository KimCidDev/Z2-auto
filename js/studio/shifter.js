// Z2 Auto — "Shift from damage to done": a studio-lit gear shifter that wipes a repair photo
// from the damaged car to the finished one. The photo logic works without WebGL; the 3D
// shifter is drawn only when the section comes near the screen, and only renders while moving.
import * as THREE from 'three';
import { createStage, COLORS } from './stage.js';

const root = document.querySelector('[data-shift]');
if (root) init(root);

function init(root) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => root.querySelector(s);
  const frameEl = $('.shift__frame'), imgB = $('.shift__img--before'), imgA = $('.shift__img--after');
  const edge = $('.shift__edge'), stB = $('.shift__state-before'), stA = $('.shift__state-after');
  const range = $('.shift__range'), canvas = $('.shift__canvas'), stickBox = $('.shift__stick');
  const posBtns = [...root.querySelectorAll('.shift__pos')];
  const carBtns = [...document.querySelectorAll('.shift__car')];
  const cap = { count: $('.shift__count'), model: $('.shift__model'), what: $('.shift__what') };
  const cars = carBtns.map((b) => ({ key: b.dataset.key, model: b.dataset.model, what: b.dataset.what }));

  // ---------- state ----------
  let p = 0, v = 0, target = 0, dragging = false, tweening = false, used = false, car = 0, wasAtEnd = 0;
  let threeView = null;   // set once the 3D shifter exists
  const SKEW = .14;       // slant of the wipe, as a share of the width
  let fw = 1, fh = 1;

  function measure() { const r = frameEl.getBoundingClientRect(); fw = r.width || 1; fh = r.height || 1; }
  measure(); addEventListener('resize', () => { measure(); paint(); });

  function paint() {
    const xt = p * (1 + SKEW), xb = xt - SKEW;
    imgA.style.clipPath = `polygon(0 0, ${xt * 100}% 0, ${xb * 100}% 100%, 0 100%)`;
    const mid = (xt + xb) / 2;
    const ang = Math.atan2(SKEW * fw, fh);
    edge.style.left = `${mid * 100}%`;
    edge.style.transform = `rotate(${ang}rad)`;
    edge.style.opacity = p > .004 && p < .996 ? Math.min(1, Math.min(p, 1 - p) * 14).toFixed(3) : 0;
    imgA.style.transform = `scale(${(1.035 - .035 * p).toFixed(4)})`;
    stB.style.opacity = (1 - smooth(.35, .55, p)).toFixed(3);
    stA.style.opacity = smooth(.45, .65, p).toFixed(3);
    const val = Math.round(p * 100);
    if (+range.value !== val) range.value = val;
    const after = p > .5;
    range.setAttribute('aria-valuetext', after ? 'After the repair' : 'Before the repair');
    posBtns.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.to === '1') === after)));
    if (threeView) threeView.set(p);
  }
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ---------- motion: spring into the gate, with a clunk at the end ----------
  let last = 0, raf = 0;
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(now) {
    raf = 0;
    const dt = Math.min(.033, (now - last) / 1000); last = now;
    let moving = dragging;
    if (tweening && !dragging) {
      if (reduce) { p = target; v = 0; tweening = false; }
      else {
        v += (target - p) * 260 * dt;          // stiffness
        v *= Math.exp(-17 * dt);               // damping: a small overshoot, like a gate detent
        p += v * dt;
        if (Math.abs(target - p) < .0015 && Math.abs(v) < .02) { p = target; v = 0; tweening = false; }
      }
      moving = true;
    }
    p = Math.min(1.04, Math.max(-.04, p));
    const shown = p; p = Math.min(1, Math.max(0, p)); paint(); p = shown;
    if (threeView) threeView.set(shown);
    detents();
    if (moving || hint.on || (threeView && threeView.busy())) raf = requestAnimationFrame(loop);
  }
  function detents() {
    const end = p >= .985 ? 1 : p <= .015 ? -1 : 0;
    if (end && end !== wasAtEnd) {
      if (end === 1 && used) { clunk(true); }
      else if (end === -1 && used) { clunk(false); }
    }
    if (end) wasAtEnd = end; else if (Math.abs(p - .5) < .3) wasAtEnd = 0;
  }
  function clunk(intoGear) {
    if (window.Z2Sound) window.Z2Sound.play(intoGear ? 'shift' : 'tick');
    if (intoGear) {
      if (navigator.vibrate) try { navigator.vibrate(14); } catch (e) {}
      if (!reduce) { frameEl.classList.remove('is-flash'); void frameEl.offsetWidth; frameEl.classList.add('is-flash'); }
      if (threeView) threeView.pulse();
    }
  }
  function goTo(t) { target = t; tweening = true; kick(); }
  function markUsed() { if (!used) { used = true; root.classList.add('is-used'); hint.stop(); } }

  // ---------- input: drag the stick or the photo; buttons; keyboard (range) ----------
  function dragOn(el, throwOf) {
    let sx = 0, sp = 0, lx = 0, lt = 0, vel = 0, id = null;
    el.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      id = e.pointerId; el.setPointerCapture(id); markUsed();
      dragging = true; tweening = false; sx = lx = e.clientX; lt = performance.now(); sp = Math.min(1, Math.max(0, p)); vel = 0;
      if (el === canvas) range.focus({ preventScroll: true });
      kick();
    });
    el.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== id) return;
      const now = performance.now(), dx = e.clientX - sx;
      let np = sp + dx / throwOf();
      if (np < 0) np = np * .25; if (np > 1) np = 1 + (np - 1) * .25;     // rubber band past the gate
      p = np;
      const ddt = Math.max(1, now - lt); vel = vel * .6 + ((e.clientX - lx) / throwOf()) / ddt * 1000 * .4; lx = e.clientX; lt = now;
      kick();
    });
    const up = (e) => {
      if (!dragging || e.pointerId !== id) return;
      dragging = false; id = null;
      const t = vel > .8 ? 1 : vel < -.8 ? 0 : p > .5 ? 1 : 0;
      v = vel * .3; goTo(t);
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  dragOn(frameEl, () => fw * .9);
  dragOn(canvas, () => Math.max(140, canvas.clientWidth * (canvas.clientWidth > canvas.clientHeight ? .32 : .55)));
  posBtns.forEach((b) => b.addEventListener('click', () => { markUsed(); goTo(+b.dataset.to); }));
  range.addEventListener('input', () => { markUsed(); const t = +range.value / 100; target = t; tweening = true; kick(); });
  range.addEventListener('keydown', (e) => {
    if (['ArrowRight', 'ArrowUp', 'End', 'PageUp'].includes(e.key)) { e.preventDefault(); markUsed(); goTo(1); }
    if (['ArrowLeft', 'ArrowDown', 'Home', 'PageDown'].includes(e.key)) { e.preventDefault(); markUsed(); goTo(0); }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); markUsed(); goTo(p > .5 ? 0 : 1); }
  });

  // ---------- cars ----------
  const srcset = (k, s) => `assets/img/shift/${k}-${s}-800.webp 800w, assets/img/shift/${k}-${s}-1200.webp 1200w`;
  const preload = (k) => ['before', 'after'].forEach((s) => { const i = new Image(); i.sizes = imgB.sizes; i.srcset = srcset(k, s); });
  function load(img, k, s) {
    return new Promise((res) => {
      img.onload = img.onerror = () => res();
      img.srcset = srcset(k, s); img.src = `assets/img/shift/${k}-${s}-1200.webp`;
      if (img.complete) res();
    }).then(() => img.decode ? img.decode().catch(() => {}) : null);
  }
  async function pick(i) {
    if (i === car) return;
    car = (i + cars.length) % cars.length;
    const c = cars[car];
    carBtns.forEach((b, j) => b.setAttribute('aria-pressed', String(j === car)));
    frameEl.classList.add('is-switching');
    goTo(0);
    await new Promise((r) => setTimeout(r, reduce ? 0 : 260));
    await Promise.all([load(imgB, c.key, 'before'), load(imgA, c.key, 'after')]);
    imgB.alt = `${c.model} before the repair`; imgA.alt = `${c.model} after the repair`;
    cap.count.textContent = `${String(car + 1).padStart(2, '0')} / ${String(cars.length).padStart(2, '0')}`;
    cap.model.textContent = c.model; cap.what.textContent = c.what;
    frameEl.classList.remove('is-switching');
    preload(cars[(car + 1) % cars.length].key);
  }
  carBtns.forEach((b, j) => b.addEventListener('click', () => pick(j)));
  $('.shift__next').addEventListener('click', () => pick(car + 1));

  // ---------- first look: lights come up, then the stick nudges once to show it moves ----------
  const hint = {
    on: false, t: 0,
    start() { if (reduce || used) return; this.on = true; this.t = performance.now(); kick(); this.step(); },
    step() {
      if (!this.on) return;
      const k = (performance.now() - this.t) / 1000;
      // two nudges toward "repaired", then rest
      const nudge = (a, b) => { const x = (k - a) / (b - a); return x > 0 && x < 1 ? Math.sin(Math.PI * x) : 0; };
      p = .2 * nudge(.9, 1.7) + .26 * nudge(1.9, 2.8);
      if (k > 2.9) { p = 0; this.on = false; }
      requestAnimationFrame(() => this.step());
    },
    stop() { if (this.on) { this.on = false; p = Math.min(1, Math.max(0, p)); goTo(p > .5 ? 1 : 0); } }
  };

  paint();
  preload(cars[1] && cars[1].key);

  // ---------- 3D: build only when near the screen ----------
  let built = false, seen = false;
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (e.isIntersecting && !built) { built = true; build(); }
      if (e.isIntersecting && e.intersectionRatio > .45 && !seen) { seen = true; setTimeout(() => { if (threeView) threeView.lightsUp(() => hint.start()); else hint.start(); }, 150); }
    });
  }, { rootMargin: '300px 0px', threshold: [0, .45] });
  io.observe(root);

  function build() {
    try { threeView = createShifter(canvas, stickBox, reduce, kick); }
    catch (e) { threeView = null; }
    if (threeView) { root.classList.add('has-3d'); threeView.set(p); }
  }
}

/* ===================================================================================== */
function createShifter(canvas, box, reduce, kick) {
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return null;
  const small = matchMedia('(max-width: 900px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
  const st = createStage(canvas, { quality: small ? 'low' : 'high', env: { green: 1.2, redFloor: 1.3 } });
  const { scene, camera, renderer, composer, lights } = st;
  st.floor.visible = false; st.contact.visible = false;
  scene.fog = null;
  renderer.toneMappingExposure = reduce ? 1 : 0;
  lights.key.intensity = 3.2; lights.key.position.set(.15, 1.2, .7); lights.key.lookAt(0, .05, 0);
  lights.rim.intensity = 7; lights.rim.position.set(-1.2, .5, -.9); lights.rim.lookAt(0, .15, 0);
  lights.kick.intensity = 2.4; lights.kick.position.set(1.2, .3, .6); lights.kick.lookAt(0, .12, 0);
  st.bloom.strength = .7; st.bloom.threshold = .78; st.bloom.radius = .45;

  const M = {
    console: new THREE.MeshPhysicalMaterial({ color: 0x0b0d0e, roughness: .58, metalness: .05, clearcoat: .25, clearcoatRoughness: .5, sheen: .4, sheenColor: new THREE.Color(0x2a2d30) }),
    leather: new THREE.MeshPhysicalMaterial({ color: 0x0e0f11, roughness: .5, metalness: 0, sheen: .8, sheenRoughness: .55, sheenColor: new THREE.Color(0x3a3d42), clearcoat: .2, clearcoatRoughness: .45 }),
    chrome: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: .07 }),
    brushed: new THREE.MeshPhysicalMaterial({ color: 0xb9c0c4, metalness: 1, roughness: .28 }),
    stitch: new THREE.MeshPhysicalMaterial({ color: 0x7a0c14, roughness: .6, emissive: COLORS.red, emissiveIntensity: .06 }),
    redRing: new THREE.MeshPhysicalMaterial({ color: COLORS.red, metalness: .2, roughness: .25, clearcoat: 1, clearcoatRoughness: .05, emissive: COLORS.red, emissiveIntensity: .35 }),
    well: new THREE.MeshBasicMaterial({ color: 0x000000 }),
    ledR: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff2233, emissiveIntensity: 0 }),
    ledG: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x2bdc8a, emissiveIntensity: 0 }),
  };

  // console: a rounded leather slab whose top sits at y = 0
  const W = .40, D = .26, T = .05, R = .045;
  const sh = new THREE.Shape();
  sh.moveTo(-W / 2 + R, -D / 2); sh.lineTo(W / 2 - R, -D / 2); sh.quadraticCurveTo(W / 2, -D / 2, W / 2, -D / 2 + R);
  sh.lineTo(W / 2, D / 2 - R); sh.quadraticCurveTo(W / 2, D / 2, W / 2 - R, D / 2); sh.lineTo(-W / 2 + R, D / 2);
  sh.quadraticCurveTo(-W / 2, D / 2, -W / 2, D / 2 - R); sh.lineTo(-W / 2, -D / 2 + R); sh.quadraticCurveTo(-W / 2, -D / 2, -W / 2 + R, -D / 2);
  const hole = new THREE.Path(); hole.absarc(0, 0, .056, 0, Math.PI * 2, true); sh.holes.push(hole);
  const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 4, curveSegments: 32 }), M.console);
  slab.rotation.x = -Math.PI / 2; slab.position.y = -T - .008; scene.add(slab);
  const well = new THREE.Mesh(new THREE.CircleGeometry(.058, 48), M.well); well.rotation.x = -Math.PI / 2; well.position.y = -.03; scene.add(well);
  // red double stitching around the top
  const inset = .018;
  [[W - inset * 2, .0015, .0015, 0, D / 2 - inset], [W - inset * 2, .0015, .0015, 0, -D / 2 + inset], [.0015, .0015, D - inset * 2, W / 2 - inset, 0], [.0015, .0015, D - inset * 2, -W / 2 + inset, 0]].forEach(([w, h, d, x, z]) => {
    const g = new THREE.BoxGeometry(w, h, d); const m = new THREE.Mesh(g, M.stitch); m.position.set(x, .0008, z); scene.add(m);
  });
  // chrome bezel ring around the boot
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(.060, .0065, 20, 80), M.chrome); bezel.rotation.x = Math.PI / 2; bezel.position.y = .002; scene.add(bezel);

  // engraved labels + the throw groove, as a decal on the console top
  const decal = (() => {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d');
    const draw = () => {
      g.clearRect(0, 0, c.width, c.height);
      g.font = 'italic 800 74px Saira, "Segoe UI", Arial, sans-serif';
      g.textBaseline = 'middle'; g.fillStyle = 'rgba(244,246,245,.62)';
      g.textAlign = 'left'; g.fillText('DAMAGED', 150, 820);
      g.textAlign = 'right'; g.fillText('REPAIRED', 1898, 820);
      // groove: the throw, left to right
      const grd = g.createLinearGradient(420, 0, 1628, 0);
      grd.addColorStop(0, 'rgba(193,18,31,.0)'); grd.addColorStop(.18, 'rgba(193,18,31,.55)'); grd.addColorStop(.5, 'rgba(244,246,245,.18)'); grd.addColorStop(.82, 'rgba(11,122,75,.6)'); grd.addColorStop(1, 'rgba(11,122,75,0)');
      g.fillStyle = grd; g.fillRect(420, 700, 1208, 6);
      g.fillStyle = 'rgba(244,246,245,.35)'; [520, 1528].forEach((x) => g.fillRect(x - 2, 680, 4, 46));
      tex.needsUpdate = true;
    };
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    draw(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); kick(); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, W / 2), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .6, metalness: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(0, .0012, 0); scene.add(m);
    return m;
  })();
  // indicator LEDs beside the labels
  const led = (mat, x) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.0058, 20, 12), mat); m.position.set(x, .0022, .0375); m.scale.y = .5; scene.add(m); return m; };
  led(M.ledR, -.0985); led(M.ledG, .0985);

  // the boot: wrinkled leather that bends with the stick
  const BH = .105, RS = 72, VS = 44;
  const boot = new THREE.BufferGeometry();
  const base = new Float32Array((RS + 1) * (VS + 1) * 3), pos = new Float32Array(base.length), uv = new Float32Array((RS + 1) * (VS + 1) * 2), idx = [];
  for (let j = 0; j <= VS; j++) {
    const t = j / VS, y = t * BH;
    const r0 = .057 * (1 - t) + .0175 * t + .010 * Math.sin(Math.PI * t) * (1 - t);
    for (let i = 0; i <= RS; i++) {
      const a = i / RS * Math.PI * 2;
      const fold = 1 + .15 * Math.sin(6 * a + t * 7) * Math.pow(1 - t, .7) * (.55 + .45 * Math.sin(t * 23 + a * 2));
      const ring = 1 + .085 * Math.pow(Math.abs(Math.sin(t * Math.PI * 7)), .6) * (1 - t * .7);
      const r = r0 * fold * ring;
      const k = (j * (RS + 1) + i) * 3; base[k] = Math.cos(a) * r; base[k + 1] = y; base[k + 2] = Math.sin(a) * r;
      const u = (j * (RS + 1) + i) * 2; uv[u] = i / RS; uv[u + 1] = t;
    }
  }
  for (let j = 0; j < VS; j++) for (let i = 0; i < RS; i++) { const a = j * (RS + 1) + i, b = a + RS + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  boot.setIndex(idx); boot.setAttribute('position', new THREE.BufferAttribute(pos, 3)); boot.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const bootMesh = new THREE.Mesh(boot, M.leather); bootMesh.position.y = -.012; scene.add(bootMesh);

  // stick: shaft, collar, knob with a red ring and a "Z2" cap
  const stick = new THREE.Group(); stick.position.y = -.012; scene.add(stick);
  const LIFT = .085;   // a tall, short-throw racing stalk
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.0072, .0088, .11 + LIFT, 32), M.chrome); shaft.position.y = .15 + LIFT / 2; stick.add(shaft);
  const top = new THREE.Group(); top.position.y = LIFT; stick.add(top);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(.0185, .0195, .009, 40), M.brushed); collar.position.y = BH + .002; stick.add(collar);
  const prof = [[0, .186], [.009, .186], [.013, .192], [.022, .203], [.031, .216], [.0345, .232], [.0335, .246], [.029, .255], [.0262, .257], [0, .257]].map(([x, y]) => new THREE.Vector2(x, y));
  const knob = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), M.leather); top.add(knob);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.0318, .0022, 16, 72), M.redRing); ring.rotation.x = Math.PI / 2; ring.position.y = .2175; top.add(ring);
  const capTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    const draw = () => {
      const grd = g.createRadialGradient(256, 256, 20, 256, 256, 256); grd.addColorStop(0, '#2a2f33'); grd.addColorStop(1, '#111416');
      g.fillStyle = grd; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(255,255,255,${.015 + Math.random() * .03})`; g.beginPath(); g.arc(256, 256, 40 + i * 2.4, 0, Math.PI * 2); g.stroke(); }
      g.font = 'italic 900 230px Saira, "Segoe UI", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const w = g.measureText('Z2').width, x0 = 256 - w / 2;
      g.textAlign = 'left'; g.fillStyle = '#f4f6f5'; g.fillText('Z', x0, 270);
      g.fillStyle = '#c1121f'; g.fillText('2', x0 + g.measureText('Z').width - 6, 270);
      t.needsUpdate = true;
    };
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    draw(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); kick(); });
    return t;
  })();
  const cap = new THREE.Mesh(new THREE.CircleGeometry(.0262, 64), new THREE.MeshPhysicalMaterial({ map: capTex, metalness: .6, roughness: .35, clearcoat: 1, clearcoatRoughness: .1 }));
  cap.rotation.x = -Math.PI / 2; cap.rotation.z = Math.PI / 2; cap.position.y = .2572; top.add(cap);

  // ---------- pose ----------
  const MAX = .36;   // ±20.6° of throw
  let pulse = 0, lit = reduce ? 1 : 0, lighting = null, dirty = true;
  function pose(q) {
    const a = -(q - .5) * 2 * MAX;
    stick.rotation.z = a;
    for (let j = 0; j <= VS; j++) {
      const t = j / VS, bend = a * Math.pow(t, 1.25), c = Math.cos(bend), s = Math.sin(bend);
      for (let i = 0; i <= RS; i++) {
        const k = (j * (RS + 1) + i) * 3, x = base[k], y = base[k + 1], z = base[k + 2];
        pos[k] = x * c - y * s; pos[k + 1] = x * s + y * c; pos[k + 2] = z;
      }
    }
    boot.attributes.position.needsUpdate = true; boot.computeVertexNormals();
    const qq = Math.min(1, Math.max(0, q));
    M.ledR.emissiveIntensity = (1 - qq) * 3.2 * lit;
    M.ledG.emissiveIntensity = (qq * 3.2 + pulse * 5) * lit;
    M.redRing.emissiveIntensity = .3 + pulse * .9;
  }

  function fit() {
    const r = box.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    st.resize(w, h);
    const aspect = w / h;
    camera.fov = 30;
    const wide = aspect > 1.2;
    // keep the whole console (≈ .44 wide) inside the frame, the knob in the upper third
    const dist = wide ? .74 : Math.max(.95, .66 / Math.min(1, aspect));
    camera.position.set(0, dist * .55, dist); camera.lookAt(0, wide ? .16 : .14, 0);
    camera.clearViewOffset(); camera.updateProjectionMatrix();
    dirty = true; kick();
  }
  fit(); addEventListener('resize', fit);

  let q = 0, qShown = -1, lastT = performance.now();
  function render() {
    const now = performance.now(), dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    if (lighting) {
      lighting.k = Math.min(1, lighting.k + dt / .9);
      const e = 1 - Math.pow(1 - lighting.k, 3);
      lit = e; renderer.toneMappingExposure = e;
      if (lighting.k >= 1) { const cb = lighting.cb; lighting = null; cb && cb(); }
      dirty = true;
    }
    if (pulse > 0) { pulse = Math.max(0, pulse - dt * 2.2); dirty = true; }
    if (q !== qShown || dirty) { pose(q); qShown = q; dirty = false; composer.render(); }
  }
  // only render while something is happening
  let visible = true;
  new IntersectionObserver((es) => es.forEach((e) => { visible = e.isIntersecting; })).observe(box);
  let spin = 0;
  function tick() { spin = 0; if (!visible) return; render(); if (lighting || pulse > 0) spin = requestAnimationFrame(tick); }
  const ask = () => { if (!spin) spin = requestAnimationFrame(tick); };
  pose(0); composer.render();

  return {
    set(v) { q = v; ask(); },
    pulse() { pulse = 1; ask(); },
    busy() { return !!lighting || pulse > 0; },
    lightsUp(cb) { if (reduce) { cb && cb(); return; } lighting = { k: 0, cb }; ask(); },
  };
}
