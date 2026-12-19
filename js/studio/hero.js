// Z2 Auto — hero: wheel loader, then slow lateral travellings over studio-lit car parts.
// Falls back to a still poster without WebGL, and to a single frame with reduced motion.
import * as THREE from 'three';
import { createStage } from './stage.js';
import * as P from './parts.js';

const root = document.documentElement;
const canvas = document.getElementById('hero-canvas');
const loader = document.getElementById('loader');
const bar = document.getElementById('loader-bar');
const skipBtn = document.getElementById('loader-skip');
const hudN = document.getElementById('hud-n'), hudL = document.getElementById('hud-label'), hudP = document.getElementById('hud-progress');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const gsap = window.gsap;

function finishLoading() {
  root.classList.remove('is-loading');
  loader && loader.classList.add('is-done');
}

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}

if (!canvas || !hasWebGL() || !gsap) {
  root.classList.add('no-webgl');
  finishLoading();
} else {
  start();
}

function start() {
  root.classList.add('has-webgl');
  const small = matchMedia('(max-width: 900px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
  const st = createStage(canvas, { quality: small ? 'low' : 'high' });
  const { scene, camera, renderer, composer, spinBlur } = st;
  const m = P.makeMaterials();

  // the "car corner": wheel inside a fender, plus a headlight staged to the side
  const wheel = P.buildWheel(m); wheel.position.set(0, .335, 0); scene.add(wheel);
  const body = P.buildBodySide(m, small ? { seg: .02 } : {}); scene.add(body);
  scene.add(P.buildBeads(m, body.userData.zOf, { n: small ? 90 : 160 }));
  const lamp = P.buildHeadlight(m); lamp.position.set(3, .6, 0); scene.add(lamp);
  const spin = wheel.userData.spin;

  const v3 = (a) => new THREE.Vector3(...a);
  const shots = [
    { n: '01', label: 'Grip', dur: 6, p0: [.78, .2, .66], p1: [.36, .23, .74], t0: [.02, .3, .05], t1: [-.12, .31, .05], spin: .35 },
    { n: '02', label: 'Stopping power', dur: 6, p0: [.44, .52, .62], p1: [.24, .56, .64], t0: [.04, .45, 0], t1: [.12, .46, 0], spin: .08 },
    { n: '03', label: 'Finish', dur: 6.5, p0: [.5, .82, .64], p1: [-.12, .85, .6], t0: [.18, .76, .2], t1: [-.32, .76, .2], env: [-.25, .45] },
    { n: '04', label: 'Light', dur: 6, p0: [3.34, .63, .46], p1: [3.16, .67, .38], t0: [3.02, .6, 0], t1: [3.0, .61, 0], drl: true },
  ];
  const faceShot = { p: [0, .335, 2.05], t: [0, .335, 0] };
  const state = { shot: 0, k: 0, exposure: 1, wheelSpeed: 0, env: 0, drl: 3 };
  const tgt = new THREE.Vector3();

  function applyShot() {
    const s = shots[state.shot], k = state.k;
    camera.position.lerpVectors(v3(s.p0), v3(s.p1), k);
    tgt.lerpVectors(v3(s.t0), v3(s.t1), k);
    camera.lookAt(tgt);
    scene.environmentRotation.y = s.env ? s.env[0] + (s.env[1] - s.env[0]) * k : 0;
  }

  // off-centre lens: the subject sits right of the copy on wide screens, above it on phones
  let frameShift = true;
  function resize() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    st.resize(w, h);
    camera.clearViewOffset(); camera.filmOffset = 0;
    if (frameShift) {
      if (w / h > 1.15) camera.filmOffset = -Math.min(10, (w / h) * 5.2);
      else camera.setViewOffset(w, h, 0, h * .2, w, h);
    }
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  // ----- render loop (only while the hero is on screen) -----
  let running = false, visible = true, last = performance.now(), mode = 'loader';
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    spin.rotation.z -= state.wheelSpeed * dt;
    renderer.toneMappingExposure = state.exposure;
    m.drl.emissiveIntensity = state.drl; m.lamp.emissiveIntensity = state.drl * .5;
    if (mode === 'shots') applyShot();
    composer.render(dt);
    if (running) requestAnimationFrame(frame);
  }
  function play() { if (running || !visible || document.hidden || reduce.matches) return; running = true; last = performance.now(); requestAnimationFrame(frame); }
  function pause() { running = false; }
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : play()));
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; visible ? play() : pause(); }, { threshold: .02 }).observe(canvas);

  // ----- travellings -----
  let reel = null;
  function setHud(s) { if (hudN) { hudN.textContent = s.n; hudL.textContent = s.label; } }
  function startShots(fromStill) {
    mode = 'shots'; frameShift = true; resize();
    state.shot = 0; state.k = 0; spinBlur.enabled = false;
    if (reduce.matches) { state.exposure = 1; state.wheelSpeed = 0; applyShot(); setHud(shots[0]); composer.render(); return; }
    reel = gsap.timeline({ repeat: -1 });
    shots.forEach((s, i) => {
      reel.call(() => { state.shot = i; state.k = 0; setHud(s); state.wheelSpeed = s.spin || 0; if (s.drl) state.drl = 0; })
        .to(state, { exposure: 1, duration: i === 0 && fromStill ? .01 : .55, ease: 'power2.out' }, '<')
        .to(state, { k: 1, duration: s.dur, ease: 'sine.inOut' }, '<')
        .fromTo(hudP, { width: '0%' }, { width: '100%', duration: s.dur, ease: 'none' }, '<');
      if (s.drl) reel.to(state, { drl: 3.2, duration: 1.2, ease: 'power2.in' }, `<.6`);
      reel.to(state, { exposure: 0, duration: .45, ease: 'power2.in' }, `>-.45`);
    });
    play();
  }

  // ----- loader: the wheel spins from still until the spokes blur into one pattern -----
  const seen = (() => { try { return sessionStorage.getItem('z2-intro') === '1'; } catch (e) { return false; } })();
  const blurInfo = () => {
    const c = wheel.position.clone().project(camera), e = wheel.position.clone().add(new THREE.Vector3(.34, 0, 0)).project(camera);
    spinBlur.uniforms.center.value.set((c.x + 1) / 2, (c.y + 1) / 2);
    spinBlur.uniforms.radius.value = Math.abs(e.x - c.x) / 2 * camera.aspect;
  };

  if (reduce.matches || seen || !loader) {
    if (bar) bar.style.width = '100%';
    finishLoading();
    startShots(true);
    if (reduce.matches) { state.exposure = 1; applyShot(); composer.render(); }
    return;
  }

  frameShift = false; resize();
  camera.position.set(...faceShot.p); camera.lookAt(v3(faceShot.t));
  blurInfo(); addEventListener('resize', blurInfo);
  state.exposure = 0; state.drl = 0;
  skipBtn && skipBtn.setAttribute('tabindex', '0');
  play();

  let done = false;
  const ready = Promise.all([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }))),
  ]);
  const intro = gsap.timeline();
  intro.to(state, { exposure: 1, duration: .6, ease: 'power2.out' })
    .to(state, { wheelSpeed: 46, duration: 1.7, ease: 'power2.in', onUpdate: () => {
      spinBlur.enabled = state.wheelSpeed > 2;
      spinBlur.uniforms.amount.value = Math.min(1.6, state.wheelSpeed * .034);
    } }, '<.15')
    .to(bar, { width: '70%', duration: 1.8, ease: 'power1.out' }, 0);

  function end() {
    if (done) return; done = true;
    try { sessionStorage.setItem('z2-intro', '1'); } catch (e) { /* storage may be blocked */ }
    intro.kill();
    if (bar) bar.style.width = '100%';
    gsap.timeline()
      .to(state, { exposure: 1.9, duration: .18, ease: 'power2.in' })
      .call(() => { finishLoading(); spinBlur.enabled = false; startShots(true); });
  }
  skipBtn && skipBtn.addEventListener('click', end);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') end(); }, { once: true });
  Promise.all([ready, new Promise((r) => setTimeout(r, 2300))]).then(end);
  setTimeout(end, 4200); // never hold anyone longer than this

  // test hook: advance the reel deterministically with the loop stopped
  window.__z2hero = { seek(t) { pause(); if (reel) { reel.pause(); reel.time(t); } applyShot(); renderer.toneMappingExposure = state.exposure; m.drl.emissiveIntensity = state.drl; composer.render(); }, state };
}
