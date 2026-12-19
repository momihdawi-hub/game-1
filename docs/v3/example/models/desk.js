const soft = (T, w, h, d, r = 0.5) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(0.3, r * 0.6, d * 0.3), k = r - b, q = Math.PI / 2; s.absarc(x, y, k, 0, q); s.absarc(-x, y, k, q, 2 * q); s.absarc(-x, -y, k, 2 * q, 3 * q); s.absarc(x, -y, k, 3 * q, 4 * q); return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, b - d / 2); };
export const colliders = [{ x: 0, y: 7.1, z: 0, w: 15, h: 0.8, d: 7 }, { x: 5, y: 4, z: 0, w: 4.4, h: 6, d: 6.4 }, { x: -2.5, y: 10, z: -1.6, w: 5, h: 4.4, d: 1 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(soft(THREE, 15, 7, 0.8, 0.8).rotateX(-Math.PI / 2), 'wood', 0, 7.1, 0); put(soft(THREE, 4.4, 6, 6.4, 0.4), 'white', 5, 3.8, 0); for (const y of [2.4, 4.9]) { put(soft(THREE, 3.6, 2, 0.4, 0.3), 'sky', 5, y, 3.3); put(new THREE.SphereGeometry(0.3, 8, 6), 'wood', 5, y, 3.6); }
  for (const z of [-2.8, 2.8]) put(new THREE.CylinderGeometry(0.4, 0.3, 6.8, 8), 'white', -6.6, 3.4, z); put(soft(THREE, 5, 4.4, 0.8, 0.6), 'coral', -2.5, 9.9, -1.6); put(new THREE.PlaneGeometry(3.8, 3), 'sky', -2.5, 10, -1.15);
  return g;
}
