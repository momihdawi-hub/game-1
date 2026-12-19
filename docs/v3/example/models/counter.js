const soft = (T, w, h, d, r = 0.5) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(0.3, r * 0.6, d * 0.3), k = r - b, q = Math.PI / 2; s.absarc(x, y, k, 0, q); s.absarc(-x, y, k, q, 2 * q); s.absarc(-x, -y, k, 2 * q, 3 * q); s.absarc(x, -y, k, 3 * q, 4 * q); return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, b - d / 2); };
export const colliders = [{ x: 0, y: 4.2, z: -0.3, w: 32, h: 8.4, d: 6.4 }, { x: -9.6, y: 8.7, z: 0, w: 12.8, h: 0.6, d: 7 }, { x: 9.6, y: 8.7, z: 0, w: 12.8, h: 0.6, d: 7 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(new THREE.BoxGeometry(32, 1, 5.8), 'walnut', 0, 0.5, -0.5); put(soft(THREE, 32, 6.4, 6.4, 0.3), 'sage', 0, 4.2, -0.3);
  for (const x of [-12, -4, 4, 12]) { put(soft(THREE, 7.2, 5.6, 0.5, 0.5), 'mint', x, 4.2, 2.95); put(new THREE.CapsuleGeometry(0.2, 1.8, 3, 8).rotateZ(Math.PI / 2), 'wood', x, 6, 3.4); }
  for (const x of [-9.7, 9.7]) put(new THREE.BoxGeometry(12.6, 1.4, 7), 'white', x, 8.3, 0); for (const z of [-3, 3]) put(new THREE.BoxGeometry(6.8, 1.4, 1), 'white', 0, 8.3, z);
  put(new THREE.BoxGeometry(6.8, 0.2, 5), 'water', 0, 8.35, 0); put(new THREE.CylinderGeometry(0.25, 0.3, 1.2, 8), 'steel', 3.9, 9.4, -2.8); put(new THREE.CapsuleGeometry(0.22, 2, 3, 8).rotateZ(1.5), 'steel', 2.9, 9.75, -2.6);   // low tap: the window above stays open
  return g;
}
