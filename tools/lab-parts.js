// Z2 Auto — extra procedural parts for the lab tools only (tools/lab.html, tools/stills.html):
// body side, beads, headlight, windshield. The site itself only needs the wheel from js/studio/parts.js.
import * as THREE from 'three';
export * from '../js/studio/parts.js';

const TAU = Math.PI * 2;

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
