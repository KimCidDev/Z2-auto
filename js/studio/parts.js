// Z2 Auto — procedural studio parts used by the site: the loader wheel (tire, rim, brake).
// Every model here is built from code: no third-party car, wheel or brand geometry.
// The body-panel pieces used only by the lab tools live in tools/lab-parts.js.
// Units are roughly metres. Wheel axis is +Z (the wheel face looks at the camera).
import * as THREE from 'three';

const TAU = Math.PI * 2;

/* ---------- textures drawn on canvas ---------- */
function canvasTex(w, h, draw, { repeat = [1, 1], color = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Tread + sidewall relief for the tire (bump map). u = around the tire, v = across the profile.
function tireBump() {
  return canvasTex(2048, 256, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    // sidewall micro-ridges (concentric)
    for (let y = 0; y < h; y += 3) {
      if (y > h * .32 && y < h * .68) continue;
      g.fillStyle = (y / 3) % 2 ? '#7a7a7a' : '#868686'; g.fillRect(0, y, w, 1.5);
    }
    // tread band
    const t0 = h * .34, t1 = h * .66;
    g.fillStyle = '#9a9a9a'; g.fillRect(0, t0, w, t1 - t0);
    // circumferential grooves
    g.fillStyle = '#202020';
    [0.42, 0.5, 0.58].forEach(p => g.fillRect(0, h * p - 3, w, 6));
    // directional V blocks
    const n = 64, step = w / n;
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 5;
    for (let i = 0; i < n; i++) {
      const x = i * step;
      g.beginPath(); g.moveTo(x, t0); g.lineTo(x + step * .55, h * .5); g.lineTo(x, t1); g.stroke();
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(x + step * .5, t0 + 4); g.lineTo(x + step * .8, h * .46); g.stroke();
      g.beginPath(); g.moveTo(x + step * .5, t1 - 4); g.lineTo(x + step * .8, h * .54); g.stroke();
      g.lineWidth = 5;
    }
  });
}

// Fine brushed / concentric machining for the brake disc
function discTex() {
  return canvasTex(512, 512, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = '#8d9398'; g.fillRect(0, 0, w, h);
    for (let r = 2; r < w / 2; r += 1.2) {
      const v = 128 + Math.round((Math.random() - .5) * 46);
      g.strokeStyle = `rgb(${v},${v + 3},${v + 6})`; g.lineWidth = .8;
      g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    }
    // faint heat bloom near the outer edge
    const grd = g.createRadialGradient(cx, cy, w * .3, cx, cy, w * .5);
    grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(.8, 'rgba(70,40,90,.18)'); grd.addColorStop(1, 'rgba(160,80,40,.22)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  }, { color: true });
}

/* ---------- materials ---------- */
export function makeMaterials() {
  return {
    rubber: new THREE.MeshPhysicalMaterial({ color: 0x0c0c0d, roughness: .78, metalness: 0, bumpMap: tireBump(), bumpScale: 2.2, sheen: .25, sheenRoughness: .8, sheenColor: new THREE.Color(0x2a2a2a) }),
    rimFace: new THREE.MeshPhysicalMaterial({ color: 0xb8c0c5, metalness: 1, roughness: .18, clearcoat: .8, clearcoatRoughness: .08 }),
    rimDark: new THREE.MeshPhysicalMaterial({ color: 0x1d2226, metalness: 1, roughness: .32, clearcoat: .7, clearcoatRoughness: .12 }),
    disc: new THREE.MeshPhysicalMaterial({ map: discTex(), metalness: 1, roughness: .34 }),
    discHat: new THREE.MeshStandardMaterial({ color: 0x24282c, metalness: .9, roughness: .45 }),
    caliper: new THREE.MeshPhysicalMaterial({ color: 0xc1121f, metalness: .15, roughness: .32, clearcoat: 1, clearcoatRoughness: .06 }),
    paint: new THREE.MeshPhysicalMaterial({ color: 0x050607, metalness: .55, roughness: .3, clearcoat: 1, clearcoatRoughness: .025 }),
    trim: new THREE.MeshPhysicalMaterial({ color: 0x0c0e10, metalness: .3, roughness: .55 }),
    chrome: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: .06 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0b0f12, metalness: 0, roughness: .02, clearcoat: 1, transparent: true, opacity: .55 }),
    lens: new THREE.MeshPhysicalMaterial({ color: 0x0a0c0e, metalness: .1, roughness: .02, clearcoat: 1, clearcoatRoughness: 0 }),
    drl: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xe8f6ff, emissiveIntensity: 0 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveIntensity: 0 }),
    bead: new THREE.MeshPhysicalMaterial({ color: 0x1a1d20, metalness: .2, roughness: 0, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 3.5 }),
  };
}

/* ---------- tire ---------- */
export function buildTire(m, { R = 0.335, rim = 0.232, W = 0.245 } = {}) {
  const hw = W / 2;
  const prof = new THREE.SplineCurve([
    new THREE.Vector2(rim + .004, -hw * .86),
    new THREE.Vector2(rim + .03, -hw * 1.0),
    new THREE.Vector2((rim + R) / 2, -hw * 1.06),
    new THREE.Vector2(R - .016, -hw * .97),
    new THREE.Vector2(R - .002, -hw * .78),
    new THREE.Vector2(R, -hw * .4),
    new THREE.Vector2(R, hw * .4),
    new THREE.Vector2(R - .002, hw * .78),
    new THREE.Vector2(R - .016, hw * .97),
    new THREE.Vector2((rim + R) / 2, hw * 1.06),
    new THREE.Vector2(rim + .03, hw * 1.0),
    new THREE.Vector2(rim + .004, hw * .86),
  ]).getPoints(90);
  const g = new THREE.LatheGeometry(prof, 160);
  g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, m.rubber);
}

/* ---------- rim ---------- */
function spokeShape(r0, r1, w0, w1, split) {
  const s = new THREE.Shape();
  s.moveTo(r0, -w0 / 2);
  s.lineTo(r1, -w1 / 2);
  s.quadraticCurveTo(r1 + .012, 0, r1, w1 / 2);
  s.lineTo(r0, w0 / 2);
  s.quadraticCurveTo(r0 - .01, 0, r0, -w0 / 2);
  if (split) {
    const h = new THREE.Path();
    const a = r0 + (r1 - r0) * .42, b = r1 - .012;
    h.moveTo(a, 0); h.lineTo(b, -w1 * .18); h.lineTo(b, w1 * .18); h.lineTo(a, 0);
    s.holes.push(h);
  }
  return s;
}

export function buildRim(m, { r = 0.232, spokes = 5, lip = 0.105 } = {}) {
  const g = new THREE.Group();
  // barrel + lip (lathe)
  const barrel = new THREE.LatheGeometry([
    new THREE.Vector2(r - .006, -.11), new THREE.Vector2(r, -.104), new THREE.Vector2(r - .012, -.09),
    new THREE.Vector2(r - .016, .07), new THREE.Vector2(r - .004, lip - .006), new THREE.Vector2(r + .006, lip),
    new THREE.Vector2(r + .004, lip + .006), new THREE.Vector2(r - .01, lip + .004),
  ], 128);
  barrel.rotateX(Math.PI / 2);
  g.add(new THREE.Mesh(barrel, m.rimDark));
  // polished outer lip ring
  const ring = new THREE.TorusGeometry(r - .002, .0045, 10, 160);
  ring.translate(0, 0, lip + .002);
  g.add(new THREE.Mesh(ring, m.rimFace));

  // spokes: extruded, then bent into a concave dish (hub sits deeper than the lip)
  const hubZ = .035, rimZ = lip - .004;
  for (let i = 0; i < spokes; i++) {
    const geo = new THREE.ExtrudeGeometry(spokeShape(.062, r - .006, .062, .05, true), {
      depth: .022, bevelEnabled: true, bevelThickness: .004, bevelSize: .0035, bevelSegments: 3, curveSegments: 8, steps: 1,
    });
    const p = geo.attributes.position;
    // subdivide-free bend: offset z by radius
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k);
      const d = Math.hypot(x, y);
      const t = THREE.MathUtils.clamp((d - .062) / (r - .068), 0, 1);
      const ease = t * t * (3 - 2 * t);
      p.setZ(k, p.getZ(k) + hubZ + (rimZ - .024 - hubZ) * ease);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, [m.rimFace, m.rimDark]);
    mesh.rotation.z = (i / spokes) * TAU + Math.PI / 2;
    g.add(mesh);
  }
  // hub + center cap + lug nuts
  const hub = new THREE.CylinderGeometry(.075, .082, .05, 48); hub.rotateX(Math.PI / 2); hub.translate(0, 0, .03);
  g.add(new THREE.Mesh(hub, m.rimDark));
  const cap = new THREE.CylinderGeometry(.034, .036, .012, 48); cap.rotateX(Math.PI / 2); cap.translate(0, 0, .061);
  g.add(new THREE.Mesh(cap, m.trim));
  const capRing = new THREE.TorusGeometry(.03, .0018, 8, 64); capRing.translate(0, 0, .068);
  g.add(new THREE.Mesh(capRing, m.caliper));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + Math.PI / 5;
    const nut = new THREE.CylinderGeometry(.0085, .0095, .018, 6); nut.rotateX(Math.PI / 2);
    nut.translate(Math.cos(a) * .052, Math.sin(a) * .052, .062);
    g.add(new THREE.Mesh(nut, m.chrome));
  }
  return g;
}

/* ---------- brake: drilled disc + caliper ---------- */
export function buildBrake(m, { R = .175 } = {}) {
  const g = new THREE.Group();
  const s = new THREE.Shape(); s.absarc(0, 0, R, 0, TAU, false);
  const inner = new THREE.Path(); inner.absarc(0, 0, .082, 0, TAU, true); s.holes.push(inner);
  const rows = [.112, .132, .152];
  for (let i = 0; i < 24; i++) {
    rows.forEach((rr, j) => {
      const a = (i / 24) * TAU + j * .09;
      const h = new THREE.Path(); h.absarc(Math.cos(a) * rr, Math.sin(a) * rr, .0052, 0, TAU, true); s.holes.push(h);
    });
  }
  const disc = new THREE.ExtrudeGeometry(s, { depth: .026, bevelEnabled: true, bevelThickness: .0015, bevelSize: .0015, bevelSegments: 2, curveSegments: 72 });
  disc.translate(0, 0, -.045);
  // planar UVs so the machining texture lines up with the disc
  const uv = disc.attributes.uv, pos = disc.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / (2 * R) + .5, pos.getY(i) / (2 * R) + .5);
  g.add(new THREE.Mesh(disc, m.disc));
  const hat = new THREE.CylinderGeometry(.085, .088, .04, 48); hat.rotateX(Math.PI / 2); hat.translate(0, 0, -.02);
  g.add(new THREE.Mesh(hat, m.discHat));

  // caliper: an annular sector that wraps the disc edge
  const c = new THREE.Shape();
  const a0 = -.42, a1 = .42, ri = .132, ro = R + .022;
  c.absarc(0, 0, ro, a0, a1, false);
  c.absarc(0, 0, ri, a1, a0, true);
  const cal = new THREE.ExtrudeGeometry(c, { depth: .058, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 5, curveSegments: 40 });
  cal.translate(0, 0, -.062);
  const calMesh = new THREE.Mesh(cal, m.caliper);
  calMesh.rotation.z = Math.PI * .26;
  g.add(calMesh);
  // two small bridge bolts for detail
  [-.24, .24].forEach(a => {
    const b = new THREE.CylinderGeometry(.007, .007, .02, 12); b.rotateX(Math.PI / 2);
    const aa = a + Math.PI * .26;
    b.translate(Math.cos(aa) * (R + .016), Math.sin(aa) * (R + .016), .012);
    g.add(new THREE.Mesh(b, m.chrome));
  });
  g.userData.caliper = calMesh;
  return g;
}

/* ---------- wheel assembly ---------- */
export function buildWheel(m, opts = {}) {
  const root = new THREE.Group();
  const spin = new THREE.Group();          // rotates (tire + rim + disc)
  spin.add(buildTire(m, opts));
  spin.add(buildRim(m, opts));
  const brake = buildBrake(m);
  const disc = brake.children[0], hat = brake.children[1];
  spin.add(disc, hat);                      // disc spins with the wheel
  brake.remove(disc); brake.remove(hat);
  root.add(spin, brake);                    // caliper stays put
  root.userData.spin = spin;
  return root;
}
