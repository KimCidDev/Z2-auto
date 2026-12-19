// Z2 Auto — procedural studio parts.
// Every model here is built from code: no third-party car, wheel or brand geometry.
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

/* ---------- body side: a curved quarter panel with a wheel arch ---------- */
// Grid surface deformed into a car flank: tumblehome, shoulder line and a flared hip over the wheel.
export function buildBodySide(m, { arch = .395, cx = 0, cy = .335, x0 = -1.25, x1 = 1.35, y0 = .14, y1 = 1.0, seg = 0.012 } = {}) {
  const nx = Math.round((x1 - x0) / seg), ny = Math.round((y1 - y0) / seg);
  const pos = [], idx = [];
  const zOf = (x, y) => {
    const yy = (y - .62);
    let z = .2 - 0.22 * yy * yy;                                  // tumblehome
    z += .045 * Math.exp(-((x - cx) ** 2 / .32 + (y - .7) ** 2 / .05)); // hip flare over the wheel
    z -= .012 * Math.exp(-((y - .86) ** 2) / .0006);               // shoulder crease
    z -= .03 * Math.max(0, (y0 + .08 - y)) * 10;                   // tuck under at the sill
    return z;
  };
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * seg, y = y0 + j * seg;
    pos.push(x, y, zOf(x, y));
  }
  const inArch = (x, y) => Math.hypot(x - cx, y - cy) < arch && y < cy + arch;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    const xm = x0 + (i + .5) * seg, ym = y0 + (j + .5) * seg;
    if (inArch(xm, ym)) continue;
    idx.push(a, b, d, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const group = new THREE.Group();
  group.add(new THREE.Mesh(g, m.paint));
  // rolled arch lip hides the stepped edge of the grid
  const pts = [];
  for (let k = 0; k <= 120; k++) {
    const a = Math.PI * (k / 120);
    const x = cx + Math.cos(a) * (arch + .004), y = cy + Math.sin(a) * (arch + .004);
    pts.push(new THREE.Vector3(x, y, zOf(x, y) - .004));
  }
  // extend the lip down to the sill on both sides
  pts.unshift(new THREE.Vector3(cx + arch + .004, y0, zOf(cx + arch, y0) - .004));
  pts.push(new THREE.Vector3(cx - arch - .004, y0, zOf(cx - arch, y0) - .004));
  const lip = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, .014, 12, false);
  group.add(new THREE.Mesh(lip, m.paint));
  // dark sill trim
  const sill = new THREE.BoxGeometry(x1 - x0, .03, .05); sill.translate((x0 + x1) / 2, y0 - .005, zOf(0, y0) - .02);
  group.add(new THREE.Mesh(sill, m.trim));
  group.userData.zOf = zOf;
  return group;
}

/* ---------- water beads on paint ---------- */
export function buildBeads(m, zOf, { n = 160, x0 = -.3, x1 = .5, y0 = .62, y1 = .95, seed = 7 } = {}) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const geo = new THREE.SphereGeometry(1, 20, 12);
  const inst = new THREE.InstancedMesh(geo, m.bead, n);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
    const r = .003 + Math.pow(rnd(), 3) * .011;
    v.set(x, y, zOf(x, y) + r * .25);
    sc.set(r, r, r * .42);
    M.compose(v, q, sc); inst.setMatrixAt(i, M);
  }
  return inst;
}

/* ---------- headlight: projector, reflector bowl, DRL ring ---------- */
export function buildHeadlight(m) {
  const g = new THREE.Group();
  const bowl = new THREE.LatheGeometry([
    new THREE.Vector2(.0, -.06), new THREE.Vector2(.05, -.058), new THREE.Vector2(.085, -.04), new THREE.Vector2(.1, -.01), new THREE.Vector2(.104, .0),
  ], 96);
  bowl.rotateX(Math.PI / 2);
  g.add(new THREE.Mesh(bowl, m.chrome));
  const housing = new THREE.TorusGeometry(.104, .012, 16, 96);
  g.add(new THREE.Mesh(housing, m.trim));
  const lensG = new THREE.SphereGeometry(.052, 48, 24, 0, TAU, 0, Math.PI / 2.4); lensG.rotateX(Math.PI / 2); lensG.translate(0, 0, -.022);
  g.add(new THREE.Mesh(lensG, m.lens));
  const lamp = new THREE.CircleGeometry(.024, 32); lamp.translate(0, 0, -.03);
  g.add(new THREE.Mesh(lamp, m.lamp));
  const drl = new THREE.TorusGeometry(.078, .0032, 10, 120); drl.translate(0, 0, -.004);
  g.add(new THREE.Mesh(drl, m.drl));
  const cover = new THREE.SphereGeometry(.16, 48, 16, 0, TAU, 0, .72); cover.rotateX(Math.PI / 2); cover.translate(0, 0, -.12);
  g.add(new THREE.Mesh(cover, m.glass));
  return g;
}

/* ---------- windshield with a stone chip crack ---------- */
export function buildWindshield(m) {
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(1.6, .8, 64, 32);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -.25 * x * x - .08 * y * y); }
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, m.glass));
  // star crack drawn as thin bright lines
  const lines = []; let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ox = .18, oy = .05;
  for (let i = 0; i < 11; i++) {
    let a = (i / 11) * TAU + rnd() * .3, x = ox, y = oy, len = .05 + rnd() * .16;
    for (let k = 0; k < 5; k++) {
      const nx = x + Math.cos(a) * len / 5, ny = y + Math.sin(a) * len / 5;
      lines.push(x, y, -.25 * x * x - .08 * y * y + .002, nx, ny, -.25 * nx * nx - .08 * ny * ny + .002);
      x = nx; y = ny; a += (rnd() - .5) * .5;
    }
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xdfe8ee, transparent: true, opacity: .75 })));
  const chip = new THREE.CircleGeometry(.008, 16); chip.translate(ox, oy, .003);
  g.add(new THREE.Mesh(chip, new THREE.MeshBasicMaterial({ color: 0xffffff })));
  return g;
}
