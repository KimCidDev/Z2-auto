// Z2 Auto — hero.
// 1) Loader (Three.js): a studio-lit wheel starts still, spins up until the spokes blur into one pattern, then the page opens.
// 2) Hero film (video): four slow travellings over the car, rendered offline in the same studio.
// Reduced motion: no loader, no autoplay, a still frame. No WebGL: no loader, the film still plays.
import * as THREE from 'three';
import { createStage } from './stage.js';
import * as P from './parts.js';

const root = document.documentElement;
const canvas = document.getElementById('hero-canvas');
const loader = document.getElementById('loader');
const bar = document.getElementById('loader-bar');
const skipBtn = document.getElementById('loader-skip');
const video = document.getElementById('hero-video');
const hudN = document.getElementById('hud-n'), hudL = document.getElementById('hud-label'), hudP = document.getElementById('hud-progress');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const gsap = window.gsap;

/* ---------------- hero film ---------------- */
const SHOTS = [{ n: '01', label: 'Grip' }, { n: '02', label: 'Lines' }, { n: '03', label: 'Light' }, { n: '04', label: 'Profile' }];
const SHOT_SEC = 5;
let filmVisible = true, filmAllowed = false;

function pickSource() {
  if (!video) return;
  const small = matchMedia('(max-width: 900px)').matches;
  const base = small ? 'assets/video/hero-960' : 'assets/video/hero-1440';
  const canWebm = video.canPlayType('video/webm; codecs="vp9"');
  video.src = canWebm ? base + '.webm' : base + '.mp4';
}
function playFilm() {
  if (!video || reduce.matches) return;
  filmAllowed = true;
  root.classList.add('film-on');
  if (filmVisible && !document.hidden) video.play().catch(() => { /* autoplay refused: the poster stays */ });
}
if (video) {
  if (!reduce.matches) pickSource();
  video.addEventListener('timeupdate', () => {
    const t = video.currentTime, i = Math.min(SHOTS.length - 1, Math.floor(t / SHOT_SEC));
    if (hudN && hudN.textContent !== SHOTS[i].n) { hudN.textContent = SHOTS[i].n; hudL.textContent = SHOTS[i].label; }
    if (hudP) hudP.style.width = ((t % SHOT_SEC) / SHOT_SEC * 100).toFixed(1) + '%';
  });
  new IntersectionObserver((e) => {
    filmVisible = e[0].isIntersecting;
    if (!filmAllowed) return;
    filmVisible && !document.hidden ? video.play().catch(() => {}) : video.pause();
  }, { threshold: .05 }).observe(video);
  document.addEventListener('visibilitychange', () => { if (filmAllowed) (document.hidden ? video.pause() : filmVisible && video.play().catch(() => {})); });
}

/* ---------------- loader ---------------- */
function finishLoading() {
  root.classList.remove('is-loading');
  loader && loader.classList.add('is-done');
  playFilm();
}
function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}
const seen = (() => { try { return sessionStorage.getItem('z2-intro') === '1'; } catch (e) { return false; } })();

if (reduce.matches || seen || !loader || !canvas || !gsap || !hasWebGL()) {
  if (!hasWebGL()) root.classList.add('no-webgl');
  if (bar) bar.style.width = '100%';
  finishLoading();
} else {
  runLoader();
}

function runLoader() {
  root.classList.add('has-webgl');
  const small = matchMedia('(max-width: 900px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
  const st = createStage(canvas, { quality: small ? 'low' : 'high' });
  const { scene, camera, renderer, composer, spinBlur } = st;
  const m = P.makeMaterials();
  const wheel = P.buildWheel(m); wheel.position.set(0, .335, 0); scene.add(wheel);
  const spin = wheel.userData.spin;
  st.contact.scale.set(.7, .7, .7);

  // wheel straight on, slightly above centre (the loader UI sits underneath)
  function frameWheel() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    st.resize(w, h);
    const fit = Math.max(1.9, 1.55 / Math.min(1, w / h));   // keep the wheel inside narrow screens
    camera.position.set(0, .29, fit); camera.lookAt(0, .29, 0);
    camera.setViewOffset(w, h, 0, h * .07, w, h); camera.updateProjectionMatrix();
    const c = wheel.position.clone().project(camera), e = wheel.position.clone().add(new THREE.Vector3(.34, 0, 0)).project(camera);
    spinBlur.uniforms.center.value.set((c.x + 1) / 2, (c.y + 1) / 2);
    spinBlur.uniforms.radius.value = Math.abs(e.x - c.x) / 2 * camera.aspect;
  }
  frameWheel();
  addEventListener('resize', frameWheel);

  const state = { exposure: 0, speed: 0 };
  let running = true, last = performance.now();
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    spin.rotation.z -= state.speed * dt;
    renderer.toneMappingExposure = state.exposure;
    spinBlur.enabled = state.speed > 2;
    spinBlur.uniforms.amount.value = Math.min(1.7, state.speed * .036);
    composer.render(dt);
    if (running) requestAnimationFrame(frame);
  }
  // draw the first frame black before anything else is visible: no flash of other imagery
  renderer.toneMappingExposure = 0; composer.render();
  requestAnimationFrame(frame);

  skipBtn && skipBtn.setAttribute('tabindex', '0');
  const intro = gsap.timeline();
  intro.to(state, { exposure: 1, duration: .7, ease: 'power2.out' })          // light comes up on a still wheel
    .to(state, { speed: 48, duration: 1.7, ease: 'power2.in' }, '+=.45')        // spin up until the spokes merge
    .to(bar, { width: '80%', duration: 2.6, ease: 'power1.out' }, 0);

  let done = false;
  function end() {
    if (done) return; done = true;
    try { sessionStorage.setItem('z2-intro', '1'); } catch (e) { /* storage blocked */ }
    intro.kill(); if (bar) bar.style.width = '100%';
    gsap.timeline()
      .to(state, { speed: Math.max(state.speed, 30), exposure: 1.8, duration: .2, ease: 'power2.in' })
      .call(() => { finishLoading(); root.classList.add('loader-out'); })
      .to(canvas, { opacity: 0, duration: .7, ease: 'power2.out' })
      .call(() => { running = false; canvas.style.display = 'none'; renderer.dispose(); });
  }
  skipBtn && skipBtn.addEventListener('click', end);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') end(); }, { once: true });
  const ready = Promise.all([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }))),
  ]);
  Promise.all([ready, new Promise((r) => setTimeout(r, 2900))]).then(end);
  setTimeout(end, 4500);
}
