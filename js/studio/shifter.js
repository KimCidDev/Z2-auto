// Z2 Auto — "Shift from damage to done". An automatic gear selector drives the before/after:
// D shows the damage, R reverses it, N brings the next car, P parks it at Z2 (WhatsApp).
// Tapping a letter is all it takes. The photo logic works without WebGL; the 3D selector is
// built when the section comes near the screen and only renders while something moves.
import * as THREE from 'three';
import { createStage, COLORS } from './stage.js';

const ORDER = ['P', 'R', 'N', 'D'];          // lever position s = index along the gate
const root = document.querySelector('[data-shift]');
if (root) init(root);

function init(root) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (q) => root.querySelector(q);
  const frameEl = $('.shift__frame'), imgB = $('.shift__img--before'), imgA = $('.shift__img--after');
  const edge = $('.shift__edge'), stD = $('.shift__state-d'), stR = $('.shift__state-r');
  const cap = { model: $('.shift__model'), what: $('.shift__what'), n: $('.shift__n'), live: $('.shift__live') };
  const gate = $('.gate'), canvas = $('.gate__canvas');
  const pos = ORDER.map((g) => gate.querySelector(`[data-gear="${g}"]`));
  const cars = JSON.parse($('.shift__data').textContent);

  let s = 3, v = 0, sT = 3, gear = 'D', car = 0, used = false, switching = false, byUser = false;
  let three = null, raf = 0, last = 0;
  const SKEW = .14;
  let fw = 1, fh = 1;
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const reveal = (x) => clamp01(2 - x);      // N → R uncovers the repair; P stays on the repaired car

  function measure() { const r = frameEl.getBoundingClientRect(); fw = r.width || 1; fh = r.height || 1; }
  measure();
  new ResizeObserver(() => { measure(); paint(); }).observe(frameEl);

  function paint() {
    const p = reveal(s);
    const xt = p * (1 + SKEW), xb = xt - SKEW;
    imgA.style.clipPath = `polygon(0 0, ${xt * 100}% 0, ${xb * 100}% 100%, 0 100%)`;
    edge.style.left = `${(xt + xb) / 2 * 100}%`;
    edge.style.transform = `rotate(${Math.atan2(SKEW * fw, fh)}rad)`;
    edge.style.opacity = p > .004 && p < .996 ? Math.min(1, Math.min(p, 1 - p) * 14).toFixed(3) : 0;
    imgA.style.transform = `scale(${(1.035 - .035 * p).toFixed(4)})`;
    stD.style.opacity = (1 - smooth(.4, .6, p)).toFixed(3);
    stR.style.opacity = smooth(.4, .6, p).toFixed(3);
    gate.style.setProperty('--s', Math.min(3, Math.max(0, s)).toFixed(3));
    if (three) three.set(s, v, gear);
  }

  // ---------- the lever: a spring into each detent ----------
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(now) {
    raf = 0;
    const dt = Math.min(.033, (now - last) / 1000); last = now;
    if (reduce) { s = sT; v = 0; }
    else { v += (sT - s) * 230 * dt; v *= Math.exp(-15 * dt); s += v * dt; }
    const done = Math.abs(sT - s) < .002 && Math.abs(v) < .02;
    if (done) { s = sT; v = 0; }
    paint();
    if (done) arrived(ORDER[sT]);
    else raf = requestAnimationFrame(loop);
  }
  function arrived(g) {
    if (g === 'R') {
      if (window.Z2Sound) window.Z2Sound.play('shift');
      if (byUser && navigator.vibrate) try { navigator.vibrate(14); } catch (e) {}
      if (!reduce) { frameEl.classList.remove('is-flash'); void frameEl.offsetWidth; frameEl.classList.add('is-flash'); }
      if (three) three.pulse();
    } else if (g === 'D' && used && window.Z2Sound) window.Z2Sound.play('tick');
    else if (g === 'N' && !switching) nextCar(1);
  }
  function shift(g, user = true) {
    if (switching && g !== 'P') return;
    if (user) { used = true; byUser = true; }
    gear = g; root.dataset.gear = g;
    pos.forEach((b) => { if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', String(b.dataset.gear === g)); });
    if (user && (g === 'R' || g === 'D')) announce();
    sT = ORDER.indexOf(g); kick();
  }

  // ---------- cars ----------
  const srcset = (k, side) => `assets/img/shift/${k}-${side}-800.webp 800w, assets/img/shift/${k}-${side}-1200.webp 1200w`;
  const preload = (k) => ['before', 'after'].forEach((side) => { const i = new Image(); i.sizes = imgB.sizes; i.srcset = srcset(k, side); });
  function load(img, k, side) {
    return new Promise((res) => { img.onload = img.onerror = () => res(); img.srcset = srcset(k, side); img.src = `assets/img/shift/${k}-${side}-1200.webp`; if (img.complete) res(); })
      .then(() => (img.decode ? img.decode().catch(() => {}) : null));
  }
  function announce() {
    const c = cars[car];
    cap.live.textContent = `${c.model}, ${c.what.toLowerCase()}. ${gear === 'R' ? 'After the repair.' : 'Before the repair.'}`;
  }
  async function nextCar(dir) {
    switching = true;
    car = (car + dir + cars.length) % cars.length;
    const c = cars[car];
    frameEl.classList.add('is-switching');
    await new Promise((r) => setTimeout(r, reduce ? 0 : 220));
    // the new car arrives damaged: drop the cover before the pictures swap
    if (s < 2) { s = 2; v = 0; } paint();
    await Promise.all([load(imgB, c.key, 'before'), load(imgA, c.key, 'after')]);
    imgB.alt = `${c.model} before the repair`; imgA.alt = `${c.model} after the repair`;
    cap.model.textContent = c.model; cap.what.textContent = c.what; cap.n.textContent = String(car + 1);
    frameEl.classList.remove('is-switching');
    switching = false;
    shift('D', false);
    announce();
    preload(cars[(car + 1) % cars.length].key);
  }

  // ---------- input ----------
  pos.forEach((b) => b.addEventListener('click', () => shift(b.dataset.gear)));   // P is a WhatsApp link: it still opens
  let px = 0, py = 0, pid = null;
  frameEl.addEventListener('pointerdown', (e) => { if (e.button > 0) return; pid = e.pointerId; px = e.clientX; py = e.clientY; });
  frameEl.addEventListener('pointercancel', () => { pid = null; });
  frameEl.addEventListener('pointerup', (e) => {
    if (e.pointerId !== pid) return; pid = null;
    const dx = e.clientX - px, dy = e.clientY - py;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) { if (!switching) { used = true; byUser = true; nextCar(dx < 0 ? 1 : -1); } }
    else if (Math.abs(dx) < 12 && Math.abs(dy) < 12) shift(gear === 'R' ? 'D' : 'R');
  });

  paint(); announce();
  preload(cars[1].key);

  // ---------- first look: the lights come up, then it shifts into R once by itself ----------
  let built = false, seen = false;
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting && !built) { built = true; build(); }
    if (e.isIntersecting && e.intersectionRatio > .5 && !seen) {
      seen = true;
      const demo = () => setTimeout(() => { if (!used && !reduce) shift('R', false); }, 450);
      if (three) three.lightsUp(demo); else demo();
    }
  }), { rootMargin: '300px 0px', threshold: [0, .5] });
  io.observe(root);

  function build() {
    try { three = createGate(canvas, gate, pos, reduce); } catch (e) { console.warn(e); three = null; }
    if (three) { root.classList.add('has-3d'); three.set(s, v, gear); }
  }
}

/* ===================================================================================== */
/* The 3D selector. The HTML letters own the layout; the scene is fitted to them by casting
   each stop onto the console plane, so the lever always lands exactly beside its letter. */
function createGate(canvas, box, pos, reduce) {
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return null;
  const small = matchMedia('(max-width: 900px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
  const st = createStage(canvas, { quality: small ? 'low' : 'high', env: { green: 1.1, redFloor: 1.2 } });
  const { scene, camera, renderer, composer, lights } = st;
  st.floor.visible = false; st.contact.visible = false; scene.fog = null;
  renderer.toneMappingExposure = reduce ? 1 : 0;
  st.bloom.strength = .75; st.bloom.threshold = .72; st.bloom.radius = .4;

  const M = {
    plate: new THREE.MeshPhysicalMaterial({ color: 0x0b0d0e, roughness: .6, metalness: .05, clearcoat: .25, clearcoatRoughness: .5, sheen: .45, sheenColor: new THREE.Color(0x2a2d30) }),
    slot: new THREE.MeshBasicMaterial({ color: 0x000000 }),
    chrome: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: .07 }),
    brushed: new THREE.MeshPhysicalMaterial({ color: 0xb9c0c4, metalness: 1, roughness: .3 }),
    leather: new THREE.MeshPhysicalMaterial({ color: 0x0e0f11, roughness: .48, sheen: .8, sheenRoughness: .55, sheenColor: new THREE.Color(0x3a3d42), clearcoat: .2, clearcoatRoughness: .45 }),
    stitch: new THREE.MeshPhysicalMaterial({ color: 0x6a0b12, roughness: .6, emissive: COLORS.red, emissiveIntensity: .05 }),
    ring: new THREE.MeshPhysicalMaterial({ color: COLORS.red, metalness: .2, roughness: .25, clearcoat: 1, clearcoatRoughness: .05, emissive: COLORS.red, emissiveIntensity: .35 }),
  };
  const ledColor = { P: 0xf4f6f5, R: 0x2bdc8a, N: 0xf4f6f5, D: 0xff2233 };
  const leds = ORDER.map((g) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: ledColor[g], emissiveIntensity: 0 }));

  let spin = 0, dirty = true;
  const ask = () => { if (!spin) { lastT = performance.now(); spin = requestAnimationFrame(tick); } };

  // ---------- the lever (unit height, scaled to the gate) ----------
  const lever = new THREE.Group(); scene.add(lever);
  const tilt = new THREE.Group(); lever.add(tilt);
  const carriage = new THREE.Mesh(new THREE.CylinderGeometry(.2, .23, .04, 48), M.brushed); carriage.position.y = .02; lever.add(carriage);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.045, .055, .56, 32), M.chrome); shaft.position.y = .28; tilt.add(shaft);
  const k = 1 / .071;   // the knob profile from the first shifter, normalised to half a unit
  const ky = (y) => .5 + (y - .186) * k * .5;
  const prof = [[0, .186], [.009, .186], [.013, .192], [.022, .203], [.031, .216], [.0345, .232], [.0335, .246], [.029, .255], [.0262, .257], [0, .257]]
    .map(([x, y]) => new THREE.Vector2(x * k * .5, ky(y)));
  tilt.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 64), M.leather));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.0318 * k * .5, .0024 * k * .5, 16, 72), M.ring);
  ring.rotation.x = Math.PI / 2; ring.position.y = ky(.2175); tilt.add(ring);
  const capTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const draw = () => {
      const grd = g.createRadialGradient(256, 256, 20, 256, 256, 256); grd.addColorStop(0, '#2a2f33'); grd.addColorStop(1, '#111416');
      g.fillStyle = grd; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(255,255,255,${.015 + Math.random() * .03})`; g.beginPath(); g.arc(256, 256, 40 + i * 2.4, 0, Math.PI * 2); g.stroke(); }
      g.font = 'italic 900 230px Saira, "Segoe UI", Arial, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
      const wz = g.measureText('Z').width, w2 = g.measureText('2').width, x0 = 256 - (wz + w2 - 6) / 2;
      g.fillStyle = '#f4f6f5'; g.fillText('Z', x0, 270);
      g.fillStyle = '#c1121f'; g.fillText('2', x0 + wz - 6, 270);
      t.needsUpdate = true;
    };
    draw(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); ask(); });
    return t;
  })();
  const capM = new THREE.Mesh(new THREE.CircleGeometry(.0262 * k * .5, 64), new THREE.MeshPhysicalMaterial({ map: capTex, metalness: .6, roughness: .35, clearcoat: 1, clearcoatRoughness: .1 }));
  capM.rotation.x = -Math.PI / 2; capM.position.y = ky(.2572) + .002; tilt.add(capM);

  // ---------- layout: plate, slot and stops follow the HTML letters ----------
  const fixed = new THREE.Group(); scene.add(fixed);
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  let stops = [], mode = 'v', unit = .1;
  function hit(x, y, w, h, lift = 0) {
    ray.setFromCamera(new THREE.Vector2(x / w * 2 - 1, -(y / h * 2 - 1)), camera);
    plane.constant = -lift;
    const p = new THREE.Vector3(); ray.ray.intersectPlane(plane, p); p.y = 0; return p;
  }
  function roundRect(x0, y0, x1, y1, r) {
    const sh = new THREE.Shape();
    sh.moveTo(x0 + r, y0); sh.lineTo(x1 - r, y0); sh.quadraticCurveTo(x1, y0, x1, y0 + r); sh.lineTo(x1, y1 - r); sh.quadraticCurveTo(x1, y1, x1 - r, y1);
    sh.lineTo(x0 + r, y1); sh.quadraticCurveTo(x0, y1, x0, y1 - r); sh.lineTo(x0, y0 + r); sh.quadraticCurveTo(x0, y0, x0 + r, y0);
    return sh;
  }
  function layout() {
    const r = box.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (w < 20 || h < 20) return;
    st.resize(w, h);
    mode = h > w ? 'v' : 'h';
    // the tall gate uses a long lens so the knob keeps its size from P to D; the wide one a normal lens
    const el = mode === 'v' ? .92 : .86, D = mode === 'v' ? 5 : 2;
    camera.fov = mode === 'v' ? 12 : 30; camera.position.set(0, D * Math.sin(el), D * Math.cos(el)); camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const cells = pos.map((b) => { const qr = b.getBoundingClientRect(); return [qr.left - r.left + qr.width / 2, qr.top - r.top + qr.height / 2]; });
    const stopAt = (lift) => cells.map(([cx, cy]) => (mode === 'v' ? hit(w / 2, cy, w, h, lift) : hit(cx, h * .5, w, h, lift)));
    stops = stopAt(0);
    const scale = stops[1].distanceTo(stops[2]) * (mode === 'v' ? 1.05 : .62);
    // on the tall gate the knob, not the base, should sit level with its letter
    if (mode === 'v') stops = stopAt(scale * .78);
    if (mode === 'v') stops.forEach((p) => { p.x = 0; });          // the centre line is the world z axis
    unit = stops[1].distanceTo(stops[2]);
    fixed.children.slice().forEach((c) => { fixed.remove(c); if (c.geometry) c.geometry.dispose(); });
    // console plate: as wide as the near edge allows, so the far corners show the perspective
    const tl = hit(4, 4, w, h), bl = hit(4, h - 4, w, h);
    const halfW = Math.abs(bl.x) * .97, zFar = tl.z, zNear = bl.z;
    const T = unit * .12, R0 = Math.min(unit * .3, halfW * .3);
    const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(roundRect(-halfW, -zNear, halfW, -zFar, R0), { depth: T, bevelEnabled: true, bevelThickness: T * .25, bevelSize: T * .25, bevelSegments: 3, curveSegments: 16 }), M.plate);
    plate.rotation.x = -Math.PI / 2; plate.position.y = -T - T * .25; fixed.add(plate);
    // red stitching, inset from the plate edge
    const ins = Math.min(unit * .16, halfW * .12), th = unit * .014, zc = (zFar + zNear) / 2, zl = (zNear - zFar) - 2 * ins, xl = 2 * (halfW - ins);
    [[xl, th, th, 0, zFar + ins], [xl, th, th, 0, zNear - ins], [th, th, zl, halfW - ins, zc], [th, th, zl, -(halfW - ins), zc]].forEach(([a, b, c, x, z]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), M.stitch); m.position.set(x, th / 2, z); fixed.add(m);
    });
    // slot: a capsule from P to D with a chrome lip
    const a = stops[0].clone(), b = stops[3].clone(), dir = b.clone().sub(a).normalize();
    const ext = unit * .32, half = unit * .17;
    a.addScaledVector(dir, -ext); b.addScaledVector(dir, ext);
    const len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(.5), ang = Math.atan2(dir.x, dir.z);
    const capsule = new THREE.Shape();
    capsule.absarc(0, -len / 2 + half, half, Math.PI, 2 * Math.PI, false);
    capsule.absarc(0, len / 2 - half, half, 0, Math.PI, false);
    const slot = new THREE.Mesh(new THREE.ShapeGeometry(capsule, 24), M.slot);
    slot.rotation.order = 'YXZ'; slot.rotation.y = ang; slot.rotation.x = -Math.PI / 2;
    slot.position.set(mid.x, .0015, mid.z); fixed.add(slot);
    const pts = capsule.getSpacedPoints(200).map((p) => new THREE.Vector3(p.x, 0, -p.y));
    const lip = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 300, unit * .022, 10, true), M.chrome);
    lip.rotation.y = ang; lip.position.set(mid.x, .004, mid.z); fixed.add(lip);
    // a small lamp beside each stop, between the slot and its letter
    cells.forEach(([cx, cy], i) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(unit * .045, 20, 12), leds[i]); m.scale.y = .45;
      m.position.copy(mode === 'v' ? hit(w / 2 + 44, cy, w, h) : hit(cx - 26, h * .5 + 26, w, h)); m.position.y = .003;
      fixed.add(m);
    });
    lever.scale.setScalar(scale);
    const s = Math.max(halfW, Math.abs(zNear - zFar) / 2);
    lights.key.position.set(s * .4, s * 3, s * 1.6); lights.key.lookAt(0, 0, 0); lights.key.intensity = 3.6;
    lights.rim.position.set(-s * 2.2, s * 1.2, -s * 2); lights.rim.lookAt(0, 0, 0); lights.rim.intensity = 7;
    lights.kick.position.set(s * 2.2, s * .8, s * 1.4); lights.kick.lookAt(0, 0, 0); lights.kick.intensity = 2.6;
    dirty = true; ask();
  }

  // ---------- pose ----------
  let q = 3, vel = 0, gear = 'D', pulse = 0, lit = reduce ? 1 : 0, lighting = null, lastT = performance.now(), visible = true;
  function at(x) {
    const i = Math.min(2, Math.max(0, Math.floor(x))), t = x - i;
    return stops[i].clone().lerp(stops[i + 1], t);
  }
  function pose() {
    if (!stops.length) return;
    lever.position.copy(at(Math.min(3, Math.max(0, q))));
    const lean = Math.max(-.32, Math.min(.32, vel * .07));          // the knob trails the move a little
    if (mode === 'v') { tilt.rotation.x = -lean; tilt.rotation.z = 0; } else { tilt.rotation.z = lean; tilt.rotation.x = 0; }
    leds.forEach((m, i) => { m.emissiveIntensity = (ORDER[i] === gear ? 3.2 : 0) * lit; });
    M.ring.emissiveIntensity = .3 + pulse * 1.1;
  }
  new IntersectionObserver((es) => es.forEach((e) => { visible = e.isIntersecting; if (visible) ask(); })).observe(box);
  function tick() {
    spin = 0; if (!visible) return;
    const now = performance.now(), dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    if (lighting) {
      lighting.k = Math.min(1, lighting.k + dt / .9); const e = 1 - Math.pow(1 - lighting.k, 3);
      lit = e; renderer.toneMappingExposure = e;
      if (lighting.k >= 1) { const cb = lighting.cb; lighting = null; cb && cb(); }
    }
    if (pulse > 0) pulse = Math.max(0, pulse - dt * 2.2);
    pose(); composer.render(); dirty = false;
    if (lighting || pulse > 0) spin = requestAnimationFrame(tick);
  }

  new ResizeObserver(() => layout()).observe(box);
  layout();

  return {
    set(x, v, g) { q = x; vel = v; gear = g; ask(); },
    pulse() { pulse = 1; ask(); },
    lightsUp(cb) { if (reduce) { cb && cb(); return; } lighting = { k: 0, cb }; ask(); },
  };
}
