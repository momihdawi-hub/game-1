// Puts many small pieces into few big meshes: one per material.
const WHITE = [1, 1, 1];

export function createBrush(THREE) {
  const pots = new Map(), colours = new Map(), V = new THREE.Vector3(), M3 = new THREE.Matrix3();
  const pot = (k) => { if (!pots.has(k)) pots.set(k, { p: [], n: [], u: [], c: [], i: [], own: false }); return pots.get(k); };
  const colour = (c) => { if (!c) return WHITE; if (!colours.has(c)) { const q = new THREE.Color(c); colours.set(c, [q.r, q.g, q.b]); } return colours.get(c); };

  /** A flat piece from corners in order (seen from its front). `c` is one colour or one per corner, `uv` a list of pairs. */
  function face(key, pts, c = null, uv = null) {
    const b = pot(key), at = b.p.length / 3, [p, q, r] = pts; if (c) b.own = true;
    V.set((q[1] - p[1]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[1] - p[1]), (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]), (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])).normalize();
    pts.forEach((a, i) => { b.p.push(...a); b.n.push(V.x, V.y, V.z); b.u.push(...(uv ? uv[i] : [0, 0])); b.c.push(...colour(Array.isArray(c) ? c[i] : c)); });
    for (let i = 2; i < pts.length; i++) b.i.push(at, at + i - 1, at + i);
  }
  function box(key, x0, x1, y0, y1, z0, z1, c) {
    if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0];
    const P = (x, y, z) => [x ? x1 : x0, y ? y1 : y0, z ? z1 : z0];
    for (const f of [[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]]) face(key, f.map((q) => P(...q)), c);
  }
  /** Any three.js geometry, moved by a matrix. */
  function add(key, g, matrix, c = null) {
    const b = pot(key), at = b.p.length / 3, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, q = colour(c); if (c) b.own = true;
    M3.getNormalMatrix(matrix);
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i).applyMatrix4(matrix); b.p.push(V.x, V.y, V.z);
      if (n) V.fromBufferAttribute(n, i).applyMatrix3(M3).normalize(); else V.set(0, 1, 0); b.n.push(V.x, V.y, V.z);
      b.u.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); b.c.push(q[0], q[1], q[2]);
    }
    const flip = matrix.determinant() < 0, count = g.index ? g.index.count : p.count, I = (i) => at + (g.index ? g.index.getX(i) : i);
    for (let i = 0; i + 2 < count; i += 3) b.i.push(I(i), I(i + (flip ? 2 : 1)), I(i + (flip ? 1 : 2)));
  }
  /** One mesh per pot. `material(key)` gives the material. */
  function meshes(material) {
    const out = [];
    for (const [key, b] of pots) {
      if (!b.i.length) continue; const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
      g.setAttribute('position', f(b.p, 3)); g.setAttribute('normal', f(b.n, 3)); g.setAttribute('uv', f(b.u, 2)); if (b.own) g.setAttribute('color', f(b.c, 3));
      g.setIndex(b.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(b.i, 1) : new THREE.Uint16BufferAttribute(b.i, 1)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, material(key)); m.matrixAutoUpdate = false; out.push(m);
    }
    pots.clear(); return out;
  }
  return { face, box, add, meshes };
}
