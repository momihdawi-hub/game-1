// What the scan shows at its real place in the camera picture: spots where a surface was found, outlines of walls and things.
import { corners } from '../flight/shape.js';
const CELL = 0.17, MOST = 1400, LINES = 420, SHORT = 0.4;       // m between spots; spots; edges; s a new spot takes to settle
const COLOUR = { floor: 0x52f5bf, wall: 0x9db4ff, top: 0xffe34d }, EDGE = { wall: 0xfff3dc, box: 0xffe34d, on: 0x52f5bf, spot: 0xff6558 };

export function createMarks({ THREE, scene }) {
  const group = new THREE.Group(); scene.add(group); group.renderOrder = 5;
  const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.052, 10), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }), MOST);
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthTest: false, depthWrite: false, toneMapped: false }), LINES);
  const pins = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.09, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: EDGE.spot, depthTest: false, transparent: true, toneMapped: false })); m.visible = false; group.add(m); return m; });
  for (const m of [dots, bars]) { m.count = 0; m.frustumCulled = false; group.add(m); } bars.renderOrder = 6;
  const cells = new Map(), fresh = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), n = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1), x = new THREE.Vector3(1, 0, 0), c = new THREE.Color();
  let drawn = -1, marked = null, next = 0;
  function set(spot, size) { p.copy(spot.point).addScaledVector(n.copy(spot.normal).normalize(), 0.006); q.setFromUnitVectors(z, n); dots.setMatrixAt(spot.i, m.compose(p, q, s.setScalar(size))); dots.instanceMatrix.needsUpdate = true; }
  return {
    /** A surface hit in the map's world. */
    hit(h, floor) {
      const key = [h.point.x, h.point.y, h.point.z].map((v) => Math.round(v / CELL)).join(); if (cells.has(key)) return;
      const i = next++ % MOST; cells.set(key, i); dots.count = Math.min(MOST, next);
      dots.setColorAt(i, c.set(Math.abs(h.normal.y) < 0.6 ? COLOUR.wall : Math.abs(h.point.y - floor) < 0.1 ? COLOUR.floor : COLOUR.top)); dots.instanceColor.needsUpdate = true;
      const spot = { i, point: h.point, normal: h.normal, t: 0 }; fresh.push(spot); set(spot, 0.01);
    },
    /** Outlines again, when the room or the chosen thing changed. */
    outline(room, chosen = null) {
      if (drawn === room.version && marked === chosen) return; drawn = room.version; marked = chosen;
      const floor = room.toMetres({ x: 0, y: 0, z: 0 }).y; let k = 0;
      const bar = (a, b, colour, w = 0.016) => { if (k >= LINES) return; p.set(a[0] + b[0], a[1] + b[1], a[2] + b[2]).multiplyScalar(0.5); n.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = n.length(); if (L < 0.01) return; q.setFromUnitVectors(x, n.divideScalar(L)); bars.setMatrixAt(k, m.compose(p, q, s.set(L + w, w, w))); bars.setColorAt(k++, c.set(colour)); };
      for (const w of room.plan().walls) { const y = floor + room.ceiling, A = [w.x0, floor, w.z0], B = [w.x1, floor, w.z1], C = [w.x1, y, w.z1], D = [w.x0, y, w.z0]; bar(A, B, EDGE.wall); bar(B, C, EDGE.wall); bar(C, D, EDGE.wall); bar(D, A, EDGE.wall); }
      for (const t of room.things) if (t.kind === 'box') {
        const on = t === chosen, colour = on ? EDGE.on : EDGE.box, w = on ? 0.03 : 0.02, cs = corners(t), lo = floor + t.y, hi = lo + t.h;
        cs.forEach((a, i) => { const b = cs[(i + 1) % 4]; bar([a.x, lo, a.z], [b.x, lo, b.z], colour, w); bar([a.x, hi, a.z], [b.x, hi, b.z], colour, w); bar([a.x, lo, a.z], [a.x, hi, a.z], colour, w); });
      }
      bars.count = k; bars.instanceMatrix.needsUpdate = true; if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
    },
    pins(list) { pins.forEach((o, i) => { o.visible = !!list[i]; if (list[i]) o.position.set(list[i].x, list[i].y + 0.01, list[i].z); }); },
    update(dt) { for (let i = fresh.length; i--;) { const f = fresh[i]; f.t += dt / SHORT; set(f, f.t >= 1 ? 1 : 1.6 * Math.sin(f.t * 2.46)); if (f.t >= 1) fresh.splice(i, 1); } },
    show(spots, lines) { dots.visible = spots; bars.visible = lines; },
    clear() { cells.clear(); fresh.length = 0; next = dots.count = bars.count = 0; drawn = -1; },
    get count() { return cells.size; },
  };
}
