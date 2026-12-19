const soft = (T, w, h, d, r = 0.5) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(0.3, r * 0.6, d * 0.3), k = r - b, q = Math.PI / 2; s.absarc(x, y, k, 0, q); s.absarc(-x, y, k, q, 2 * q); s.absarc(-x, -y, k, 2 * q, 3 * q); s.absarc(x, -y, k, 3 * q, 4 * q); return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, b - d / 2); };
export const colliders = [{ x: 0, y: 2.2, z: 0.4, w: 10, h: 4.4, d: 8 }, { x: 0, y: 5, z: -3.4, w: 10, h: 10, d: 2.4 }, { x: -4.4, y: 3.2, z: 0.3, w: 2, h: 6.4, d: 8.6 }, { x: 4.4, y: 3.2, z: 0.3, w: 2, h: 6.4, d: 8.6 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(soft(THREE, 9, 2.6, 8), 'coral', 0, 2.1, 0.4); put(soft(THREE, 9.6, 9, 2.4, 1.4), 'coral', 0, 5.4, -3.4); put(soft(THREE, 6.6, 1.3, 6.6), 'rose', 0, 3.9, 0.8);
  for (const x of [-1, 1]) { put(soft(THREE, 2, 5.4, 8.6, 0.8), 'coral', x * 4.4, 3.6, 0.3); for (const z of [-3.2, 3.2]) put(new THREE.CylinderGeometry(0.4, 0.3, 1, 8), 'walnut', x * 4, 0.5, z); }
  return g;
}
