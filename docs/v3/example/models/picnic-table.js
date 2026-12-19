const soft = (T, w, h, d, r = 0.5) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(0.3, r * 0.6, d * 0.3), k = r - b, q = Math.PI / 2; s.absarc(x, y, k, 0, q); s.absarc(-x, y, k, q, 2 * q); s.absarc(-x, -y, k, 2 * q, 3 * q); s.absarc(x, -y, k, 3 * q, 4 * q); return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, b - d / 2); };
export const colliders = [{ x: 0, y: 7.1, z: 0, w: 26, h: 0.8, d: 8 }, { x: 0, y: 4.3, z: 8, w: 26, h: 0.6, d: 3 }, { x: 0, y: 4.3, z: -8, w: 26, h: 0.6, d: 3 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  for (const z of [-2.7, 0, 2.7]) put(soft(THREE, 26, 2.5, 0.8, 0.5).rotateX(-Math.PI / 2), 'wood', 0, 7.1, z); for (const z of [-8, 8]) put(soft(THREE, 26, 3, 0.6, 0.5).rotateX(-Math.PI / 2), 'wood', 0, 4.3, z);
  for (const x of [-9, 9]) { for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.9, 7.4, 0.9), 'walnut', x, 3.5, s * 4.2).rotation.x = -s * 0.5; put(new THREE.BoxGeometry(0.8, 0.8, 18), 'walnut', x, 3.6, 0); }
  return g;
}
