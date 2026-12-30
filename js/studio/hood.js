// Z2 Auto — "Wanna see how it works under the hood?"
// One car at a time, in turns: D shows the damage, R the repair, N brings the next car.
// On a computer the shifter sits right in the section, next to the photo ("inline").
// On a phone "Change gears" opens it full screen. Either way the 3D shifter is built and its
// shaders compiled in the background before the section arrives, so nothing stutters; if the
// visitor gets there first, a small D R N loader holds the place. Photos work without WebGL,
// and the shifter only renders while something moves.
import * as THREE from 'three';
import { createStage, COLORS } from './stage.js';

const GEARS = ['D', 'R', 'N'];
const T = { before: 800, after: 1400, wipe: 480, slide: 460 };   // automatic timing, ms
const root = document.querySelector('[data-hood]');
if (root) init(root);

function init(root) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cars = JSON.parse(root.querySelector('.hood__data').textContent);
  const view = root.querySelector('.shift__view'), home = root.querySelector('.hood__home');
  const $v = (q) => view.querySelector(q);
  const frame = $v('.shift__frame'), imgB = $v('.shift__img--before'), imgA = $v('.shift__img--after');
  const edge = $v('.shift__edge'), stD = $v('.shift__state-d'), stR = $v('.shift__state-r');
  const tag = { model: $v('.shift__model'), what: $v('.shift__what'), n: $v('.shift__n') };
  const live = $v('.shift__live'), endCard = $v('.shift__end');
  const actions = root.querySelector('.hood__actions'), autobar = root.querySelector('.hood__autobar');
  const ck = document.querySelector('.cockpit');
  const ckView = ck.querySelector('.cockpit__view'), ckN = ck.querySelector('.cockpit__n'), ckMode = ck.querySelector('.cockpit__mode-txt');
  const ckHint = ck.querySelector('.cockpit__hint');
  const gearBtns = [...ck.querySelectorAll('.gearbar__g')];
  const stickBox = ck.querySelector('.stick'), stickCanvas = ck.querySelector('.stick__canvas');
  const btn = (q, el = ck) => el.querySelector(q);

  // ---------- state ----------
  let car = 0, gear = 'D', p = 0, busy = false, queued = null, open = false, auto = null, stick = null, ended = false;
  let mode = null;   // 'inline' (computer, in the section) | 'full' (phone, full screen) | null
  const wide = matchMedia('(min-width: 901px)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const hintManual = () => (fine.matches ? 'Click the shifter, or drag it, to change gear.' : 'Tap the shifter to change gear.');
  const ckHome = { parent: ck.parentNode, next: ck.nextSibling };
  const SKEW = .14;
  let fw = 1, fh = 1;
  const measure = () => { const r = frame.getBoundingClientRect(); fw = r.width || 1; fh = r.height || 1; };
  new ResizeObserver(() => { measure(); paint(); }).observe(frame);
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));

  function paint() {
    const xt = p * (1 + SKEW), xb = xt - SKEW;
    imgA.style.clipPath = `polygon(0 0, ${xt * 100}% 0, ${xb * 100}% 100%, 0 100%)`;
    edge.style.left = `${(xt + xb) / 2 * 100}%`;
    edge.style.transform = `rotate(${Math.atan2(SKEW * fw, fh)}rad)`;
    edge.style.opacity = p > .004 && p < .996 ? Math.min(1, Math.min(p, 1 - p) * 14).toFixed(3) : 0;
    imgA.style.transform = `scale(${(1.035 - .035 * p).toFixed(4)})`;
    stD.style.opacity = (1 - smooth(.4, .6, p)).toFixed(3);
    stR.style.opacity = smooth(.4, .6, p).toFixed(3);
  }
  function wipeTo(target) {
    return new Promise((res) => {
      if (reduce) { p = target; paint(); return res(); }
      const from = p, t0 = performance.now(), dur = T.wipe * Math.abs(target - from);
      if (dur < 1) return res();
      const step = (now) => {
        const k = clamp01((now - t0) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        p = from + (target - from) * e; paint();
        if (k < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  }

  // ---------- pictures: every car is fetched before it is needed, so N is instant ----------
  // the Image objects stay referenced, so the browser keeps them decoded in memory and
  // N swaps pictures without asking the network again
  const cache = new Map(), kept = [];
  const wantW = () => (Math.min(innerWidth, 1400) * (devicePixelRatio || 1) > 900 ? 1200 : 800);
  const url = (k, side, w = wantW()) => `assets/img/shift/${k}-${side}-${w}.webp`;
  function fetchCar(i) {
    const k = cars[i].key;
    if (cache.has(k)) return cache.get(k);
    const pr = Promise.all(['before', 'after'].map((side) => new Promise((res) => {
      const im = new Image(); im.decoding = 'async'; im.src = url(k, side); kept.push(im);
      (im.decode ? im.decode() : new Promise((r) => { im.onload = r; })).then(res, res);
    })));
    cache.set(k, pr); return pr;
  }
  // one car after another, when the browser is idle, so nothing competes with scrolling
  let queuedAll = false;
  function fetchAll() {
    if (queuedAll) return; queuedAll = true;
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 120));
    let i = 0;
    const next = () => { if (i >= cars.length) return; fetchCar(i++).then(() => idle(next, { timeout: 800 })); };
    next();
  }

  function setCar(i) {
    const c = cars[i];
    imgB.removeAttribute('srcset'); imgA.removeAttribute('srcset');
    imgB.src = url(c.key, 'before'); imgA.src = url(c.key, 'after');
    imgB.alt = `${c.model} before the repair`; imgA.alt = `${c.model} after the repair`;
    tag.model.textContent = c.model; tag.what.textContent = c.what;
    tag.n.textContent = ckN.textContent = String(i + 1);
  }
  async function slideTo(i) {
    await fetchCar(i);
    // freeze the current picture in a ghost layer and slide it away while the next car slides in
    const ghost = document.createElement('div'); ghost.className = 'shift__ghost';
    const gb = imgB.cloneNode(), ga = imgA.cloneNode(); gb.removeAttribute('class'); ga.removeAttribute('class');
    ga.style.clipPath = imgA.style.clipPath; ga.style.transform = imgA.style.transform;
    ghost.append(gb, ga); frame.appendChild(ghost);
    car = i; p = 0; paint(); setCar(i);
    if (!reduce && ghost.animate) {
      const o = { duration: T.slide, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' };
      const a1 = ghost.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-100%)' }], o);
      const ins = [imgB, imgA].map((im) => im.animate([{ translate: '100% 0' }, { translate: '0 0' }], o));
      await a1.finished.catch(() => {});
      ins.forEach((a) => a.cancel());
    }
    ghost.remove();
    fetchCar((i + 1) % cars.length);
  }

  // ---------- gears, in turns: the lever moves, then the picture answers ----------
  function showGear(g) {
    gear = g; view.dataset.gear = g; ck.style.setProperty('--q', GEARS.indexOf(g));
    gearBtns.forEach((b) => { b.classList.toggle('is-on', b.dataset.gear === g); if (b.dataset.gear !== 'N') b.setAttribute('aria-pressed', String(b.dataset.gear === g)); });
  }
  function say(text) { live.textContent = text; }
  async function lever(g) { if (stick && open) await stick.to(g); else await wait(g === 'N' ? 120 : 60); }
  async function shiftTo(g, user = true) {
    if (busy) { if (user) queued = g; return; }
    if (ended) return;
    if (g === gear && g !== 'N') return;
    busy = true;
    showGear(g);
    await lever(g);
    if (g === 'R') {
      clunk(true, user); await wipeTo(1);
      if (user) say(`${cars[car].model}: after the repair.`);
    } else if (g === 'D') {
      clunk(false, user); await wipeTo(0);
      if (user) say(`${cars[car].model}: before the repair.`);
    } else {
      clunk(true, user);
      if (car === cars.length - 1) { await showEnd(); busy = false; return; }
      await slideTo(car + 1);
      showGear('D'); await lever('D');
      if (user) say(`Car ${car + 1} of ${cars.length}: ${cars[car].model}, ${cars[car].what.toLowerCase()}. Before the repair.`);
    }
    busy = false;
    if (queued) { const q = queued; queued = null; shiftTo(q); }
  }
  const nextGear = () => (gear === 'D' ? 'R' : 'N');
  function clunk(intoGear, user) {
    if (window.Z2Sound) window.Z2Sound.play(intoGear ? 'shift' : 'tick');
    if (intoGear && user && navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
    if (intoGear && gear === 'R' && !reduce) { frame.classList.remove('is-flash'); void frame.offsetWidth; frame.classList.add('is-flash'); }
    if (stick && open) stick.pulse();
  }
  async function showEnd() {
    ended = true; stopAuto(); endCard.hidden = false; ckHint.textContent = 'That’s all seven. Start over, or park it at Z2.';
    say('That is the work. Your car next? Message Bakhtyar on WhatsApp, or start over.');
    const a = endCard.querySelector('a'); if (a) a.focus({ preventScroll: true });
  }
  async function startOver() {
    endCard.hidden = true; ended = false; reflectAuto();
    await slideTo(0); showGear('D'); await lever('D');
    say(`Car 1 of ${cars.length}: ${cars[0].model}. Before the repair.`);
  }
  endCard.querySelector('.shift__again').addEventListener('click', () => { if (!busy) startOver(); });

  // ---------- automatic: D for a beat, R a little longer, then the next car ----------
  async function startAuto(where) {
    stopAuto(); if (reduce) return;
    if (ended) await startOver();
    auto = { where, paused: false, timer: 0, run: 0 };
    reflectAuto(); autoStep();
  }
  function autoStep() {
    if (!auto || auto.paused) return;
    const run = ++auto.run;
    const later = (ms, fn) => { auto.timer = setTimeout(() => { if (auto && auto.run === run && !auto.paused) fn(); }, ms); };
    if (gear === 'D') later(T.before, () => shiftTo('R', false).then(() => later(T.after, () => shiftTo('N', false).then(() => { if (auto && !ended) autoStep(); }))));
    else later(T.after, () => shiftTo('N', false).then(() => { if (auto && !ended) autoStep(); }));
  }
  function pauseAuto(v) {
    if (!auto) return; auto.paused = v; clearTimeout(auto.timer); auto.run++;
    reflectAuto(); if (!v) autoStep();
  }
  function stopAuto() { if (auto) { clearTimeout(auto.timer); auto.run++; auto = null; } reflectAuto(); }
  function skip() {
    if (!auto || busy) return; clearTimeout(auto.timer); auto.run++;
    shiftTo('N', false).then(() => { if (auto && !ended && !auto.paused) autoStep(); });
  }
  function reflectAuto() {
    const inline = !!auto && auto.where === 'inline', inCk = !!auto && auto.where === 'cockpit';
    actions.hidden = inline; autobar.hidden = !inline;
    const ip = btn('.hood__pause', autobar); ip.textContent = auto && auto.paused ? 'Play' : 'Pause'; ip.setAttribute('aria-pressed', String(!!(auto && auto.paused)));
    ck.classList.toggle('is-auto', inCk);
    ckMode.textContent = inCk ? 'On automatic' : 'You’re on manual';
    btn('.ck-auto').hidden = inCk; btn('.ck-pause').hidden = !inCk; btn('.ck-skip').hidden = !inCk; btn('.ck-manual').hidden = !inCk;
    btn('.ck-pause').textContent = auto && auto.paused ? 'Play' : 'Pause';
    ckHint.textContent = inCk ? 'Sit back: it shifts by itself. Skip to the next car any time.' : hintManual();
  }
  root.querySelector('.hood__auto').addEventListener('click', () => { fetchAll(); startAuto('inline'); });
  btn('.hood__pause', autobar).addEventListener('click', () => pauseAuto(!auto.paused));
  btn('.hood__skip', autobar).addEventListener('click', skip);
  btn('.ck-auto').addEventListener('click', () => { startAuto('cockpit').then(() => btn('.ck-pause').focus({ preventScroll: true })); });
  btn('.ck-pause').addEventListener('click', () => pauseAuto(!auto.paused));
  btn('.ck-skip').addEventListener('click', skip);
  btn('.ck-manual').addEventListener('click', () => { stopAuto(); btn('.ck-auto').focus({ preventScroll: true }); });
  // automatic on the page waits while the section is off screen
  new IntersectionObserver((es) => es.forEach((e) => {
    if (auto && (auto.where === 'inline' || mode === 'inline')) { if (!e.isIntersecting && !auto.paused) { auto.offscreen = true; pauseAuto(true); } else if (e.isIntersecting && auto.offscreen) { auto.offscreen = false; pauseAuto(false); } }
  }), { threshold: .2 }).observe(root);

  // ---------- the shifter is built ahead of time, in idle moments ----------
  let tried = false, prep = null;
  function ensureStick() {
    if (tried) return stick; tried = true;
    try { stick = createStick(stickCanvas, stickBox, reduce); } catch (err) { console.warn(err); stick = null; }
    if (stick) { ck.classList.add('has-3d'); stick.snap(gear); } else ck.style.setProperty('--q', GEARS.indexOf(gear));
    return stick;
  }
  function prepare() {
    if (prep) return prep;
    prep = new Promise((done) => {
      const idle = window.requestIdleCallback || ((f) => setTimeout(f, 60));
      idle(() => {
        ensureStick();
        const cap = new Promise((r) => setTimeout(r, 5000));   // never wait forever
        Promise.race([Promise.all([stick ? stick.warm() : 0, fetchCar(car)]), cap]).then(done, done);
      }, { timeout: 1500 });
    });
    return prep;
  }

  // ---------- on a computer: the shifter lives in the section ----------
  let shown = false, seen = false;
  function reveal() {
    if (shown || mode !== 'inline' || !seen) return;
    prepare().then(() => {
      if (shown || mode !== 'inline') return; shown = true;
      ck.classList.remove('is-loading'); ck.setAttribute('aria-busy', 'false');
      if (stick) { stick.resize(); stick.lightsUp(() => { if (!usedStick) stick.nudge(); }); }
    });
  }
  new IntersectionObserver((es) => es.forEach((e) => { seen = e.isIntersecting; if (seen) reveal(); }), { threshold: .3 }).observe(ck);
  function resetTour() {
    if (ended || car !== 0 || gear !== 'D') { endCard.hidden = true; ended = false; car = 0; p = 0; setCar(0); showGear('D'); reflectAuto(); if (stick) stick.snap('D'); }
  }
  function enterInline() {
    if (mode === 'inline') return;
    if (mode === 'full') closeCockpit(false);
    stopAuto(); mode = 'inline'; open = true;
    ck.removeAttribute('aria-modal'); ck.setAttribute('role', 'group'); ck.removeAttribute('aria-labelledby'); ck.setAttribute('aria-label', 'Gear shifter: real repairs from the shop');
    ck.classList.add('cockpit--inline'); ck.classList.remove('is-in');
    if (!shown) { ck.classList.add('is-loading'); ck.setAttribute('aria-busy', 'true'); }
    root.classList.add('is-inline'); root.insertBefore(ck, home);
    ck.hidden = false; ckView.appendChild(view); measure(); paint(); reflectAuto();
    if (stick) stick.resize();
    reveal();
  }
  function leaveInline() {
    if (mode !== 'inline') return;
    stopAuto(); mode = null; open = false;
    ck.classList.remove('cockpit--inline', 'is-loading'); ck.removeAttribute('aria-busy'); ck.removeAttribute('aria-label');
    ck.setAttribute('role', 'dialog'); ck.setAttribute('aria-modal', 'true'); ck.setAttribute('aria-labelledby', 'cockpit-mode');
    root.classList.remove('is-inline'); ckHome.parent.insertBefore(ck, ckHome.next); ck.hidden = true;
    resetTour(); home.appendChild(view); measure(); paint();
  }

  // ---------- the cockpit (full screen) ----------
  let lastFocus = null, pushed = false;
  function openCockpit(e) {
    if (open) return;
    fetchAll(); mode = 'full';
    const wasInlineAuto = auto && auto.where === 'inline'; stopAuto();
    lastFocus = e && e.currentTarget || document.activeElement;
    ck.hidden = false; ck.classList.remove('is-in'); void ck.offsetWidth; ck.classList.add('is-in');
    ckView.appendChild(view); measure(); paint();
    document.documentElement.classList.add('cockpit-open');
    open = true;
    try { history.pushState({ z2cockpit: 1 }, ''); pushed = true; } catch (err) { pushed = false; }
    ensureStick();
    if (stick) { stick.resize(); stick.snap(gear); stick.lightsUp(() => { if (!usedStick) stick.nudge(); }); }
    else ck.style.setProperty('--q', GEARS.indexOf(gear));
    (gearBtns.find((b) => b.dataset.gear === nextGear()) || gearBtns[0]).focus({ preventScroll: true });
    if (wasInlineAuto) startAuto('cockpit');
  }
  function closeCockpit(fromPop) {
    if (mode !== 'full') return;
    stopAuto(); open = false; mode = null;
    // back on the page the tour starts again from the first car, damaged
    resetTour();
    home.appendChild(view); measure(); paint();
    ck.hidden = true; document.documentElement.classList.remove('cockpit-open');
    if (pushed && !fromPop) { pushed = false; history.back(); } else pushed = false;
    if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
  }
  root.querySelectorAll('.hood__open').forEach((b) => b.addEventListener('click', openCockpit));
  btn('.cockpit__close').addEventListener('click', () => closeCockpit(false));
  addEventListener('popstate', () => { if (mode === 'full') closeCockpit(true); });
  document.addEventListener('keydown', (e) => {
    if (mode !== 'full') return;
    if (e.key === 'Escape') { e.preventDefault(); closeCockpit(false); return; }
    if (e.key === 'Tab') {   // keep focus inside the cockpit
      const f = [...ck.querySelectorAll('button:not([hidden]), a[href]')].filter((el) => el.offsetParent !== null);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (i < 0) { e.preventDefault(); f[0].focus(); return; }
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });

  // ---------- input ----------
  let usedStick = false;
  gearBtns.forEach((b) => b.addEventListener('click', () => { usedStick = true; if (auto) stopAuto(); shiftTo(b.dataset.gear); }));
  // the shifter itself: a tap goes up one gear; on a computer it can also be dragged
  let sx = 0, sy = 0, sid = null, dragging = false;
  stickBox.addEventListener('pointerdown', (e) => { if (e.button > 0 || (auto && !auto.paused)) return; sid = e.pointerId; sx = e.clientX; sy = e.clientY; dragging = false; stickBox.setPointerCapture(sid); });
  stickBox.addEventListener('pointermove', (e) => {
    if (e.pointerId !== sid || !stick) return;
    const dx = e.clientX - sx;
    if (!dragging && Math.abs(dx) > 10 && !busy) dragging = true;
    if (dragging) stick.drag(GEARS.indexOf(gear) + dx / Math.max(80, stickBox.clientWidth * .28));
  });
  const up = (e) => {
    if (e.pointerId !== sid) return; sid = null; usedStick = true;
    if (auto) stopAuto();
    if (dragging && stick) { dragging = false; const g = GEARS[Math.round(Math.min(2, Math.max(0, stick.where())))]; if (g === gear) stick.to(g); else shiftTo(g); return; }
    if (Math.abs(e.clientX - sx) < 12 && Math.abs(e.clientY - sy) < 12) shiftTo(nextGear());
  };
  stickBox.addEventListener('pointerup', up); stickBox.addEventListener('pointercancel', (e) => { if (e.pointerId === sid) { sid = null; dragging = false; if (stick) stick.to(gear); } });
  // the picture: tap = next gear, swipe left = next car (inside the cockpit); on the page a tap opens it
  let px = 0, py = 0, pid = null;
  frame.addEventListener('pointerdown', (e) => { if (e.button > 0) return; pid = e.pointerId; px = e.clientX; py = e.clientY; });
  frame.addEventListener('pointerup', (e) => {
    if (e.pointerId !== pid || e.target.closest('.shift__end')) return; pid = null;
    const dx = e.clientX - px, dy = e.clientY - py;
    if (!open) { if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && !(auto && auto.where === 'inline')) openCockpit({ currentTarget: root.querySelector('.hood__open') }); return; }
    if (auto) return;
    usedStick = true;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3 && dx < 0) shiftTo('N');
    else if (Math.abs(dx) < 12 && Math.abs(dy) < 12) shiftTo(nextGear());
  });
  frame.addEventListener('pointercancel', () => { pid = null; });

  // start: the first car, damaged; fetch the rest when the section gets close
  paint(); showGear('D');
  say(`Car 1 of ${cars.length}: ${cars[0].model}, ${cars[0].what.toLowerCase()}. Before the repair.`);
  new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { fetchAll(); o.disconnect(); } }), { rootMargin: '400px 0px' }).observe(root);
  new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { prepare(); o.disconnect(); } }), { rootMargin: '900px 0px' }).observe(root);
  if (wide.matches) enterInline();
  wide.addEventListener('change', (e) => (e.matches ? enterInline() : leaveInline()));
  new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { root.classList.add('is-live'); o.disconnect(); } }), { threshold: .5 }).observe(root.querySelector('.hood__actions'));
  if (reduce) root.querySelector('.hood__auto').hidden = true;
}

/* ===================================================================================== */
/* The manual shifter, seen from the side: console, wrinkled leather boot, chrome stalk and
   the Z2 knob. Three positions along one throw: D (left), R (centre), N (right).          */
function createStick(canvas, box, reduce) {
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return null;
  const small = matchMedia('(max-width: 900px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
  const st = createStage(canvas, { quality: small ? 'low' : 'high', env: { green: 1.2, redFloor: 1.3 } });
  const { scene, camera, renderer, composer, lights } = st;
  st.floor.visible = false; st.contact.visible = false; scene.fog = null;
  renderer.toneMappingExposure = reduce ? 1 : 0;
  lights.key.intensity = 3.2; lights.key.position.set(.15, 1.2, .7); lights.key.lookAt(0, .05, 0);
  lights.rim.intensity = 7; lights.rim.position.set(-1.2, .5, -.9); lights.rim.lookAt(0, .15, 0);
  lights.kick.intensity = 2.4; lights.kick.position.set(1.2, .3, .6); lights.kick.lookAt(0, .12, 0);
  st.bloom.strength = .75; st.bloom.threshold = .74; st.bloom.radius = .45;

  const M = {
    console: new THREE.MeshPhysicalMaterial({ color: 0x0b0d0e, roughness: .58, metalness: .05, clearcoat: .25, clearcoatRoughness: .5, sheen: .4, sheenColor: new THREE.Color(0x2a2d30) }),
    leather: new THREE.MeshPhysicalMaterial({ color: 0x0e0f11, roughness: .5, sheen: .8, sheenRoughness: .55, sheenColor: new THREE.Color(0x3a3d42), clearcoat: .2, clearcoatRoughness: .45 }),
    chrome: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: .07 }),
    brushed: new THREE.MeshPhysicalMaterial({ color: 0xb9c0c4, metalness: 1, roughness: .28 }),
    stitch: new THREE.MeshPhysicalMaterial({ color: 0x7a0c14, roughness: .6, emissive: COLORS.red, emissiveIntensity: .06 }),
    ring: new THREE.MeshPhysicalMaterial({ color: COLORS.red, metalness: .2, roughness: .25, clearcoat: 1, clearcoatRoughness: .05, emissive: COLORS.red, emissiveIntensity: .35 }),
    well: new THREE.MeshBasicMaterial({ color: 0x000000 }),
  };
  let spin = 0;
  const ask = () => { if (!spin) { lastT = performance.now(); spin = requestAnimationFrame(tick); } };

  // console slab, top at y = 0, with the boot opening
  const W = .44, D = .26, TH = .05, R = .045;
  const sh = new THREE.Shape();
  sh.moveTo(-W / 2 + R, -D / 2); sh.lineTo(W / 2 - R, -D / 2); sh.quadraticCurveTo(W / 2, -D / 2, W / 2, -D / 2 + R);
  sh.lineTo(W / 2, D / 2 - R); sh.quadraticCurveTo(W / 2, D / 2, W / 2 - R, D / 2); sh.lineTo(-W / 2 + R, D / 2);
  sh.quadraticCurveTo(-W / 2, D / 2, -W / 2, D / 2 - R); sh.lineTo(-W / 2, -D / 2 + R); sh.quadraticCurveTo(-W / 2, -D / 2, -W / 2 + R, -D / 2);
  const hole = new THREE.Path(); hole.absarc(0, 0, .056, 0, Math.PI * 2, true); sh.holes.push(hole);
  const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: TH, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 4, curveSegments: 32 }), M.console);
  slab.rotation.x = -Math.PI / 2; slab.position.y = -TH - .008; scene.add(slab);
  const well = new THREE.Mesh(new THREE.CircleGeometry(.058, 48), M.well); well.rotation.x = -Math.PI / 2; well.position.y = -.03; scene.add(well);
  const ins = .018;
  [[W - ins * 2, .0015, .0015, 0, D / 2 - ins], [W - ins * 2, .0015, .0015, 0, -D / 2 + ins], [.0015, .0015, D - ins * 2, W / 2 - ins, 0], [.0015, .0015, D - ins * 2, -W / 2 + ins, 0]].forEach(([a, b, c, x, z]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), M.stitch); m.position.set(x, .0008, z); scene.add(m);
  });
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(.060, .0065, 20, 80), M.chrome); bezel.rotation.x = Math.PI / 2; bezel.position.y = .002; scene.add(bezel);

  // the gate printed on the console: a groove and the three letters, each lit when engaged
  const MAX = .36, LIFT = .085, KNOB_Y = .232 + LIFT;
  const xs = GEARS.map((_, i) => Math.sin(-(i - 1) * -MAX) * KNOB_Y);   // where the knob sits above each letter
  const groove = (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 1024, 0);
    grd.addColorStop(0, 'rgba(193,18,31,0)'); grd.addColorStop(.12, 'rgba(193,18,31,.7)'); grd.addColorStop(.5, 'rgba(244,246,245,.25)'); grd.addColorStop(.88, 'rgba(244,246,245,.35)'); grd.addColorStop(1, 'rgba(244,246,245,0)');
    g.fillStyle = grd; g.fillRect(0, 26, 1024, 10);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(xs[2] - xs[0] + .06, .008), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(0, .0013, .082); scene.add(m); return m;
  })();
  const letterMats = GEARS.map((L) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const draw = () => { g.clearRect(0, 0, 256, 256); g.font = 'italic 900 210px Saira, "Segoe UI", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(L, 128, 140); t.needsUpdate = true; };
    draw(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); ask(); });
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: 0x3b4144 });
  });
  const ON = { D: new THREE.Color(0xff3344).multiplyScalar(2.2), R: new THREE.Color(0x45e39d).multiplyScalar(2.2), N: new THREE.Color(0xf4f6f5).multiplyScalar(1.6) };
  const OFF = new THREE.Color(0x4a5255);
  GEARS.forEach((L, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.05, .05), letterMats[i]); m.rotation.x = -Math.PI / 2; m.position.set(xs[i], .0016, .108); scene.add(m); });

  // the boot: wrinkled leather that bends with the stick
  const BH = .105, RS = 72, VS = 44;
  const boot = new THREE.BufferGeometry();
  const base = new Float32Array((RS + 1) * (VS + 1) * 3), pos = new Float32Array(base.length), idx = [];
  for (let j = 0; j <= VS; j++) {
    const t = j / VS, y = t * BH;
    const r0 = .057 * (1 - t) + .0175 * t + .010 * Math.sin(Math.PI * t) * (1 - t);
    for (let i = 0; i <= RS; i++) {
      const a = i / RS * Math.PI * 2;
      const fold = 1 + .15 * Math.sin(6 * a + t * 7) * Math.pow(1 - t, .7) * (.55 + .45 * Math.sin(t * 23 + a * 2));
      const ring = 1 + .085 * Math.pow(Math.abs(Math.sin(t * Math.PI * 7)), .6) * (1 - t * .7);
      const r = r0 * fold * ring, k = (j * (RS + 1) + i) * 3;
      base[k] = Math.cos(a) * r; base[k + 1] = y; base[k + 2] = Math.sin(a) * r;
    }
  }
  for (let j = 0; j < VS; j++) for (let i = 0; i < RS; i++) { const a = j * (RS + 1) + i, b = a + RS + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  boot.setIndex(idx); boot.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const bootMesh = new THREE.Mesh(boot, M.leather); bootMesh.position.y = -.012; scene.add(bootMesh);

  // the stalk and the knob
  const stickG = new THREE.Group(); stickG.position.y = -.012; scene.add(stickG);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.0072, .0088, .11 + LIFT, 32), M.chrome); shaft.position.y = .15 + LIFT / 2; stickG.add(shaft);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(.0185, .0195, .009, 40), M.brushed); collar.position.y = BH + .002; stickG.add(collar);
  const top = new THREE.Group(); top.position.y = LIFT; stickG.add(top);
  const prof = [[0, .186], [.009, .186], [.013, .192], [.022, .203], [.031, .216], [.0345, .232], [.0335, .246], [.029, .255], [.0262, .257], [0, .257]].map(([x, y]) => new THREE.Vector2(x, y));
  top.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 64), M.leather));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.0318, .0022, 16, 72), M.ring); ring.rotation.x = Math.PI / 2; ring.position.y = .2175; top.add(ring);
  const capTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const draw = () => {
      const grd = g.createRadialGradient(256, 256, 20, 256, 256, 256); grd.addColorStop(0, '#2a2f33'); grd.addColorStop(1, '#111416');
      g.fillStyle = grd; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(255,255,255,${.015 + Math.random() * .03})`; g.beginPath(); g.arc(256, 256, 40 + i * 2.4, 0, Math.PI * 2); g.stroke(); }
      g.font = 'italic 900 230px Saira, "Segoe UI", Arial, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
      const wz = g.measureText('Z').width, w2 = g.measureText('2').width, x0 = 256 - (wz + w2 - 6) / 2;
      g.fillStyle = '#f4f6f5'; g.fillText('Z', x0, 270); g.fillStyle = '#c1121f'; g.fillText('2', x0 + wz - 6, 270);
      t.needsUpdate = true;
    };
    draw(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); ask(); });
    return t;
  })();
  const cap = new THREE.Mesh(new THREE.CircleGeometry(.0262, 64), new THREE.MeshPhysicalMaterial({ map: capTex, metalness: .6, roughness: .35, clearcoat: 1, clearcoatRoughness: .1 }));
  cap.rotation.x = -Math.PI / 2; cap.rotation.z = Math.PI / 2; cap.position.y = .2572; top.add(cap);

  // ---------- motion ----------
  let q = 0, v = 0, target = 0, free = false, pulse = 0, lit = reduce ? 1 : 0, lighting = null, nudge = null, lastT = performance.now(), visible = true, engaged = 'D';
  let arrive = null;
  function pose() {
    const a = -(q - 1) * MAX;
    stickG.rotation.z = a;
    for (let j = 0; j <= VS; j++) {
      const t = j / VS, bend = a * Math.pow(t, 1.25), c = Math.cos(bend), s = Math.sin(bend);
      for (let i = 0; i <= RS; i++) { const k = (j * (RS + 1) + i) * 3, x = base[k], y = base[k + 1]; pos[k] = x * c - y * s; pos[k + 1] = x * s + y * c; pos[k + 2] = base[k + 2]; }
    }
    boot.attributes.position.needsUpdate = true; boot.computeVertexNormals();
    letterMats.forEach((m, i) => m.color.copy(GEARS[i] === engaged ? ON[GEARS[i]] : OFF).multiplyScalar(GEARS[i] === engaged ? Math.max(.25, lit) : 1));
    M.ring.emissiveIntensity = .3 + pulse * 1.1;
  }
  function tick(now) {
    spin = 0; if (!visible) return;
    const dt = Math.min(.033, (now - lastT) / 1000); lastT = now;
    let moving = false;
    if (lighting) {
      lighting.k = Math.min(1, lighting.k + dt / .7); const e = 1 - Math.pow(1 - lighting.k, 3);
      lit = e; renderer.toneMappingExposure = e; moving = true;
      if (lighting.k >= 1) { const cb = lighting.cb; lighting = null; cb && cb(); }
    }
    if (nudge) {
      nudge.k += dt / .9; const x = nudge.k;
      q = nudge.from + .32 * Math.sin(Math.PI * Math.min(1, x / .5)) * (x < .5 ? 1 : 0) + .22 * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - .5) / .5))) * (x >= .5 ? 1 : 0);
      if (x >= 1) { q = nudge.from; nudge = null; }
      moving = true;
    } else if (!free) {
      if (reduce) { q = target; v = 0; }
      else { v += (target - q) * 300 * dt; v *= Math.exp(-17 * dt); q += v * dt; }
      if (arrive && Math.abs(target - q) < .06) { const r = arrive; arrive = null; r(); }
      if (Math.abs(target - q) > .001 || Math.abs(v) > .01) moving = true; else { q = target; v = 0; }
    }
    if (pulse > 0) { pulse = Math.max(0, pulse - dt * 2.2); moving = true; }
    pose(); composer.render();
    if (moving) spin = requestAnimationFrame(tick);
  }
  function resize() {
    const r = box.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    st.resize(w, h);
    const aspect = w / h, wide = aspect > 1.15;
    camera.fov = 30;
    // keep the knob inside the frame at full throw and the D R N letters on the console in view
    const dist = wide ? Math.max(.86, 1.05 / Math.min(1.8, aspect)) : Math.max(1.0, .74 / Math.min(1, aspect));
    camera.position.set(0, dist * .52, dist); camera.lookAt(0, .135, 0);
    camera.clearViewOffset(); camera.updateProjectionMatrix();
    ask();
  }
  new ResizeObserver(resize).observe(box);
  new IntersectionObserver((es) => es.forEach((e) => { visible = e.isIntersecting; if (visible) ask(); })).observe(box);

  return {
    resize,
    // compile every shader in the background (parallel compile where the GPU supports it), then one
    // hidden frame so the post-processing passes are ready too: the first real frame is cheap
    warm() {
      const c = renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera));
      return c.then(() => { pose(); composer.render(); }).catch(() => {});
    },
    to(g) { target = GEARS.indexOf(g); engaged = g; free = false; return new Promise((r) => { arrive = r; ask(); if (reduce) { q = target; } }); },
    snap(g) { q = target = GEARS.indexOf(g); engaged = g; v = 0; ask(); },
    drag(x) { free = true; q = Math.min(2.15, Math.max(-.15, x)); ask(); },
    where() { return q; },
    pulse() { pulse = 1; ask(); },
    nudge() { if (reduce) return; nudge = { k: 0, from: q }; ask(); },
    lightsUp(cb) { if (reduce || lit >= 1) { lit = 1; renderer.toneMappingExposure = 1; cb && cb(); ask(); return; } lighting = { k: 0, cb }; ask(); },
  };
}
