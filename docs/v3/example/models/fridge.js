const soft = (T, w, h, d, r = 0.5) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(0.3, r * 0.6, d * 0.3), k = r - b, q = Math.PI / 2; s.absarc(x, y, k, 0, q); s.absarc(-x, y, k, q, 2 * q); s.absarc(-x, -y, k, 2 * q, 3 * q); s.absarc(x, -y, k, 3 * q, 4 * q); return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, b - d / 2); };
export const colliders = [{ x: 0, y: 10, z: 0, w: 9, h: 20, d: 8 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(soft(THREE, 9, 19.4, 7.2, 1), 'sky', 0, 10.2, -0.4); put(soft(THREE, 8.8, 12, 0.9, 0.8), 'sky', 0, 7, 3.5); put(soft(THREE, 8.8, 6, 0.9, 0.8), 'sky', 0, 16.6, 3.5);
  for (const [y, l] of [[8.5, 3.4], [15.8, 1.8]]) put(new THREE.CapsuleGeometry(0.25, l, 3, 8), 'white', -3.2, y, 4.2); for (const [x, y, c] of [[1.6, 10, 'coral'], [2.6, 8.6, 'lilac'], [0.4, 17, 'leaf']]) put(new THREE.CylinderGeometry(0.55, 0.55, 0.3, 12).rotateX(Math.PI / 2), c, x, y, 4.05);
  return g;
}
