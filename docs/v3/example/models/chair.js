const soft = (T, w, h, d, r = 0.5) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(0.3, r * 0.6, d * 0.3), k = r - b, q = Math.PI / 2; s.absarc(x, y, k, 0, q); s.absarc(-x, y, k, q, 2 * q); s.absarc(-x, -y, k, 2 * q, 3 * q); s.absarc(x, -y, k, 3 * q, 4 * q); return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, b - d / 2); };
export const colliders = [{ x: 0, y: 4.5, z: 0, w: 4.8, h: 0.8, d: 4.8 }, { x: 0, y: 7.6, z: -2.2, w: 4.8, h: 4.2, d: 0.7 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(soft(THREE, 4.8, 4.8, 0.8, 0.9).rotateX(-Math.PI / 2), 'sage', 0, 4.5, 0); put(soft(THREE, 4.8, 2.8, 0.7, 0.8), 'sage', 0, 8.3, -2.2);
  for (const x of [-1.9, 1.9]) { put(new THREE.CylinderGeometry(0.28, 0.22, 4.2, 8), 'wood', x, 2.1, 1.9); put(new THREE.CylinderGeometry(0.28, 0.24, 8, 8), 'wood', x, 4, -2.1); }
  return g;
}
