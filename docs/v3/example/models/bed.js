const soft = (T, w, h, d, r = 0.5) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(0.3, r * 0.6, d * 0.3), k = r - b, q = Math.PI / 2; s.absarc(x, y, k, 0, q); s.absarc(-x, y, k, q, 2 * q); s.absarc(-x, -y, k, 2 * q, 3 * q); s.absarc(x, -y, k, 3 * q, 4 * q); return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, b - d / 2); };
export const colliders = [{ x: 0, y: 3, z: 0, w: 18, h: 4, d: 26 }, { x: 0, y: 3.3, z: -13.4, w: 18.6, h: 6.6, d: 1.2 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(soft(THREE, 18.6, 6.6, 1.2, 1.6), 'wood', 0, 3.3, -13.4); put(soft(THREE, 18.6, 3.4, 1, 0.8), 'wood', 0, 2.2, 13.3); put(new THREE.BoxGeometry(18, 1.4, 26), 'wood', 0, 1.8, 0); put(soft(THREE, 17.6, 2.6, 25.6, 0.7), 'white', 0, 3.5, 0);
  put(soft(THREE, 18, 2.6, 19.2, 0.7), 'lilac', 0, 3.7, 3.6); put(new THREE.BoxGeometry(18.1, 1.6, 1.6), 'rose', 0, 3.9, -5.3); for (const x of [-4.4, 4.4]) put(soft(THREE, 7.4, 1.4, 4, 0.6), 'mint', x, 4.9, -10.6);
  for (const x of [-8, 8]) for (const z of [-12, 12]) put(new THREE.CylinderGeometry(0.6, 0.5, 1.2, 8), 'walnut', x, 0.6, z);
  return g;
}
