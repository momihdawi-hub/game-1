const soft = (T, w, h, d, r = 0.5) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(0.3, r * 0.6, d * 0.3), k = r - b, q = Math.PI / 2; s.absarc(x, y, k, 0, q); s.absarc(-x, y, k, q, 2 * q); s.absarc(-x, -y, k, 2 * q, 3 * q); s.absarc(x, -y, k, 3 * q, 4 * q); return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, b - d / 2); };
export const colliders = [{ x: -4.6, y: 4, z: 0, w: 3, h: 8, d: 3 }, { x: 4.6, y: 4, z: 0, w: 3, h: 8, d: 3 }, { x: 0, y: 9.4, z: 0, w: 12.4, h: 2.8, d: 3 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  [['coral', -4.6, 2], ['teal', -4.6, 6], ['lilac', 4.6, 2], ['sage', 4.6, 6]].forEach(([c, x, y]) => put(soft(THREE, 3, 4, 3, 0.4), c, x, y, 0)); put(soft(THREE, 12.4, 2.8, 3, 0.5), 'wood', 0, 9.4, 0);
  put(new THREE.ConeGeometry(1.9, 2.8, 4).rotateY(Math.PI / 4), 'coral', 4.4, 12.2, 0); put(new THREE.SphereGeometry(1.2, 14, 10), 'rose', -4.4, 12, 0);
  return g;
}
