const soft = (T, w, h, d, r = 0.5) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(0.3, r * 0.6, d * 0.3), k = r - b, q = Math.PI / 2; s.absarc(x, y, k, 0, q); s.absarc(-x, y, k, q, 2 * q); s.absarc(-x, -y, k, 2 * q, 3 * q); s.absarc(x, -y, k, 3 * q, 4 * q); return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, b - d / 2); };
export const colliders = [{ x: 0, y: 4.5, z: 0, w: 11, h: 9, d: 7 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(soft(THREE, 11, 8.6, 6.8, 0.5), 'white', 0, 4.4, 0); put(soft(THREE, 8, 4.2, 0.4, 0.5), 'rubber', 0, 3.8, 3.5); put(new THREE.CapsuleGeometry(0.22, 6, 3, 8).rotateZ(Math.PI / 2), 'steel', 0, 6.4, 3.9); put(new THREE.BoxGeometry(10.6, 0.3, 6.6), 'rubber', 0, 8.8, 0);
  for (const x of [-3.6, -1.2, 1.2, 3.6]) put(new THREE.CylinderGeometry(0.5, 0.5, 0.5, 12).rotateX(Math.PI / 2), 'coral', x, 7.7, 3.5);
  put(new THREE.CylinderGeometry(2.1, 1.8, 0.9, 20), 'steel', -2.6, 9.4, 0.4); put(new THREE.CylinderGeometry(1.8, 1.8, 0.1, 18), 'flame', -2.6, 9.86, 0.4); put(new THREE.CapsuleGeometry(0.25, 3, 3, 8).rotateX(Math.PI / 2), 'walnut', -2.6, 9.6, 3.9);
  return g;
}
