const soft = (T, w, h, d, r = 0.5) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(0.3, r * 0.6, d * 0.3), k = r - b, q = Math.PI / 2; s.absarc(x, y, k, 0, q); s.absarc(-x, y, k, q, 2 * q); s.absarc(-x, -y, k, 2 * q, 3 * q); s.absarc(x, -y, k, 3 * q, 4 * q); return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, b - d / 2); };
export const colliders = [{ x: 0, y: 7.1, z: 0, w: 28, h: 0.8, d: 13 }, { x: -12, y: 3.4, z: -4.8, w: 1, h: 6.8, d: 1 }, { x: 12, y: 3.4, z: -4.8, w: 1, h: 6.8, d: 1 }, { x: -12, y: 3.4, z: 4.8, w: 1, h: 6.8, d: 1 }, { x: 12, y: 3.4, z: 4.8, w: 1, h: 6.8, d: 1 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(soft(THREE, 28, 13, 0.8, 1.8).rotateX(-Math.PI / 2), 'wood', 0, 7.1, 0); put(new THREE.BoxGeometry(24, 0.9, 9.6), 'cream', 0, 6.3, 0);
  for (const x of [-12, 12]) for (const z of [-4.8, 4.8]) put(new THREE.CylinderGeometry(0.6, 0.4, 6.8, 10), 'cream', x, 3.4, z);
  return g;
}
