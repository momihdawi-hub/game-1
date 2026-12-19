const soft = (T, w, h, d, r = 0.5) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(0.3, r * 0.6, d * 0.3), k = r - b, q = Math.PI / 2; s.absarc(x, y, k, 0, q); s.absarc(-x, y, k, q, 2 * q); s.absarc(-x, -y, k, 2 * q, 3 * q); s.absarc(x, -y, k, 3 * q, 4 * q); return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, b - d / 2); };
export const colliders = [{ x: 0, y: 2.2, z: 0.6, w: 26, h: 4.4, d: 8.8 }, { x: 0, y: 5, z: -3.6, w: 26, h: 10, d: 2.8 }, { x: -11.8, y: 3.4, z: 0.4, w: 2.8, h: 6.8, d: 9.6 }, { x: 11.8, y: 3.4, z: 0.4, w: 2.8, h: 6.8, d: 9.6 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(soft(THREE, 25, 2.6, 8.8), 'teal', 0, 2.1, 0.6); put(soft(THREE, 25, 9, 2.8, 1), 'teal', 0, 5.4, -3.6);
  for (const x of [-1, 1]) { put(soft(THREE, 2.8, 5.9, 9.6, 0.9), 'teal', x * 11.8, 3.85, 0.4); put(soft(THREE, 10, 1.4, 7, 0.6), 'mint', x * 5.2, 3.9, 1.2); put(soft(THREE, 4.6, 4.2, 1.3, 1), x > 0 ? 'coral' : 'rose', x * 7.4, 6.4, -1.2).rotation.set(-0.25, 0, x * 0.15); for (const z of [-3.2, 3.8]) put(new THREE.CylinderGeometry(0.4, 0.3, 1, 8), 'walnut', x * 11, 0.5, z); }
  return g;
}
