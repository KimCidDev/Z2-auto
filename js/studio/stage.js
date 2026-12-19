// Z2 Auto — the studio: renderer, light rig, reflections, floor and post-processing.
// Black studio, white softbox strips overhead, a deep-red rim light, and a faint emerald kicker.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

export const COLORS = { red: 0xc1121f, redDeep: 0x780000, green: 0x0b7a4b, ice: 0xf4f6f5 };

// Reflection environment: an invisible room with emissive softboxes, baked once with PMREM.
function studioEnvironment(renderer, o = {}) {
  const g = o.green ?? 1.4, rf = o.redFloor ?? 1.1;
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x000000);
  const box = (w, h, color, intensity, pos, rot = [0, 0, 0]) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(...pos); m.rotation.set(...rot); room.add(m);
  };
  // overhead long strips (white) — they draw the highlight lines along the bodywork
  box(9, .35, 0xffffff, 6, [0, 4.2, -.6], [Math.PI / 2, 0, 0]);
  box(9, .22, 0xffffff, 4, [0, 4.2, 1.1], [Math.PI / 2, 0, 0]);
  box(9, .14, 0xffffff, 3, [0, 4.0, 2.4], [Math.PI / 2, 0, 0]);
  // big frontal soft panel, dim
  box(6, 2.2, 0xffffff, .25, [0, 1.6, 6], [0, Math.PI, 0]);
  // front light lines: these become the highlight bands that run along the curves of the body
  box(10, .1, 0xffffff, 7, [0, 1.25, 5], [0, Math.PI, 0]);
  box(10, .05, 0xffffff, 4, [0, .62, 5], [0, Math.PI, 0]);
  box(.18, 3.2, 0xffffff, 3.5, [-2.6, 1.4, 4.4], [0, Math.PI * .85, 0]);
  box(.12, 3.2, 0xffffff, 2.5, [2.9, 1.4, 4.2], [0, -Math.PI * .85, 0]);
  // red rim light, behind and to the left
  box(1.2, 3.5, COLORS.red, 5, [-5, 1.6, -2.5], [0, Math.PI / 3, 0]);
  box(6, .2, COLORS.red, rf, [0, .3, -5], [0, 0, 0]);
  // faint emerald kicker, low on the right (2–4% of the image at most)
  box(.6, 2.2, COLORS.green, g, [5.5, 1.1, 1.5], [0, -Math.PI / 2.4, 0]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(room, .035).texture;
  pmrem.dispose();
  return env;
}

export function createStage(canvas, { quality = 'high', env = {} } = {}) {
  const low = quality === 'low';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1.25 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050607);
  scene.fog = new THREE.Fog(0x050607, 3.5, 9);
  scene.environment = studioEnvironment(renderer, env);
  scene.environmentIntensity = 1;

  const camera = new THREE.PerspectiveCamera(32, 16 / 9, .02, 40);
  camera.position.set(0, .35, 2.2);

  // direct light (rubber and trim need it; paint mostly lives on reflections)
  RectAreaLightUniformsLib.init();
  const key = new THREE.RectAreaLight(0xffffff, 3.2, 3.2, .5); key.position.set(0, 2.6, .9); key.lookAt(0, .3, 0); scene.add(key);
  const rim = new THREE.RectAreaLight(COLORS.red, 5.5, .5, 1.8); rim.position.set(-2.2, 1.1, -1.6); rim.lookAt(0, .35, 0); scene.add(rim);
  const kick = new THREE.RectAreaLight(COLORS.green, 2.2, .4, 1.4); kick.position.set(2.4, .6, 1.2); kick.lookAt(0, .35, 0); scene.add(kick);
  scene.add(new THREE.HemisphereLight(0x8090a0, 0x050505, .18));

  // concrete floor: dark, slightly glossy; a soft contact shadow under the wheel
  const floorMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0d0e, roughness: .42, metalness: 0, clearcoat: .35, clearcoatRoughness: .4 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), floorMat);
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const shadowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.9)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  })();
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .6), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2; contact.position.y = .002; scene.add(contact);

  // post: bloom for lamps and highlights, rotational blur for the loader wheel
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const spinBlur = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, center: { value: new THREE.Vector2(.5, .5) }, radius: { value: .3 }, amount: { value: 0 }, aspect: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform vec2 center; uniform float radius, amount, aspect; varying vec2 vUv;
      void main(){
        vec2 d = vUv - center; d.x *= aspect;
        float r = length(d);
        float mask = 1. - smoothstep(radius * .96, radius * 1.02, r);
        if (amount <= 0.0001 || mask <= 0.) { gl_FragColor = texture2D(tDiffuse, vUv); return; }
        vec4 acc = vec4(0.);
        const int N = 24;
        for (int i = 0; i < N; i++) {
          float a = amount * mask * (float(i) / float(N - 1) - .5);
          float s = sin(a), c = cos(a);
          vec2 p = vec2(d.x * c - d.y * s, d.x * s + d.y * c); p.x /= aspect;
          acc += texture2D(tDiffuse, center + p);
        }
        gl_FragColor = acc / float(N);
      }`,
  });
  spinBlur.enabled = false;
  composer.addPass(spinBlur);
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), .55, .5, .82);
  bloom.enabled = !low;
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  function resize(w, h) {
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    spinBlur.uniforms.aspect.value = w / h;
  }

  return { renderer, scene, camera, composer, spinBlur, bloom, lights: { key, rim, kick }, floor, contact, resize };
}
