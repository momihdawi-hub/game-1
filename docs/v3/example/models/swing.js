const soft = (T, w, h, d, r = 0.5) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(0.3, r * 0.6, d * 0.3), k = r - b, q = Math.PI / 2; s.absarc(x, y, k, 0, q); s.absarc(-x, y, k, q, 2 * q); s.absarc(-x, -y, k, 2 * q, 3 * q); s.absarc(x, -y, k, 3 * q, 4 * q); return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, b - d / 2); };
export const colliders = [{ x: 0, y: 16.4, z: 0, w: 20, h: 0.8, d: 0.8 }, { x: -9, y: 8, z: 0, w: 0.9, h: 16, d: 5 }, { x: 9, y: 8, z: 0, w: 0.9, h: 16, d: 5 }, { x: 4, y: 4, z: 0, w: 4.4, h: 0.6, d: 2 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(new THREE.CylinderGeometry(0.45, 0.45, 20, 10).rotateZ(Math.PI / 2), 'coral', 0, 16.4, 0); for (const x of [-9, 9]) for (const s of [-1, 1]) put(new THREE.CylinderGeometry(0.4, 0.4, 16.6, 8), 'white', x, 8.2, s * 2.4).rotation.x = -s * 0.28;
  put(soft(THREE, 4.4, 2, 0.6, 0.4).rotateX(-Math.PI / 2), 'wood', 4, 4, 0); for (const x of [2.3, 5.7]) put(new THREE.CylinderGeometry(0.1, 0.1, 12.2, 5), 'wood', x, 10.2, 0);     // the left half is open: fly through
  return g;
}
