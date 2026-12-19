const soft = (T, w, h, d, r = 0.5) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(0.3, r * 0.6, d * 0.3), k = r - b, q = Math.PI / 2; s.absarc(x, y, k, 0, q); s.absarc(-x, y, k, q, 2 * q); s.absarc(-x, -y, k, 2 * q, 3 * q); s.absarc(x, -y, k, 3 * q, 4 * q); return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, b - d / 2); };
export const colliders = [{ x: 0, y: 0.4, z: 2, w: 16, h: 0.8, d: 4 }, { x: 0, y: 2.2, z: 2, w: 13, h: 2.8, d: 2.6 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(soft(THREE, 16, 0.8, 4, 0.3), 'wood', 0, 0.4, 2);
  ['coral', 'mint', 'lilac', 'rose'].forEach((c, i) => { put(new THREE.CylinderGeometry(1.2, 1.1, 2.2 + (i % 2) * 0.6, 16), c, -5.1 + i * 3.4, 1.9 + (i % 2) * 0.3, 2); put(new THREE.CylinderGeometry(0.9, 0.9, 0.5, 14), 'wood', -5.1 + i * 3.4, 3.2 + (i % 2) * 0.6, 2); });
  return g;
}
