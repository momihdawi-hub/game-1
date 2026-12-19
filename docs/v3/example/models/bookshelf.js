const soft = (T, w, h, d, r = 0.5) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(0.3, r * 0.6, d * 0.3), k = r - b, q = Math.PI / 2; s.absarc(x, y, k, 0, q); s.absarc(-x, y, k, q, 2 * q); s.absarc(-x, -y, k, 2 * q, 3 * q); s.absarc(x, -y, k, 3 * q, 4 * q); return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, b - d / 2); };
export const colliders = [{ x: 0, y: 11, z: -1.8, w: 12.4, h: 22, d: 0.4 }, { x: -6.6, y: 11, z: 0, w: 0.8, h: 22, d: 4 }, { x: 6.6, y: 11, z: 0, w: 0.8, h: 22, d: 4 }, { x: 0, y: 0.7, z: 0, w: 12.4, h: 1, d: 4 }, { x: 0, y: 6.6, z: 0, w: 12.4, h: 0.8, d: 4 }, { x: 0, y: 14, z: 0, w: 12.4, h: 0.8, d: 4 }, { x: 0, y: 21.6, z: 0, w: 12.4, h: 0.8, d: 4 }, { x: -2.4, y: 9, z: 0, w: 6.4, h: 4, d: 3 }, { x: 3, y: 3.4, z: 0, w: 5, h: 4.4, d: 3 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  for (const x of [-6.6, 6.6]) put(soft(THREE, 0.8, 22, 4, 0.3), 'cream', x, 11, 0); for (const y of [0.7, 6.6, 14, 21.6]) put(new THREE.BoxGeometry(12.6, 0.8, 3.8), 'cream', 0, y, 0);
  put(new THREE.BoxGeometry(12.6, 21.4, 0.3), 'rose', 0, 11, -1.85);          // a back, so no plane slips behind the books
  ['coral', 'teal', 'lilac', 'sage', 'rose'].forEach((c, i) => put(new THREE.BoxGeometry(1.15, 3.6 + (i % 2) * 0.7, 2.8), c, -5 + i * 1.28, 8.9 + (i % 2) * 0.35, 0));
  put(soft(THREE, 5, 4.4, 3, 0.6), 'mint', 3, 3.4, 0); put(new THREE.TorusGeometry(0.8, 0.2, 6, 14), 'wood', 3, 3.6, 1.6);
  put(new THREE.SphereGeometry(1.3, 14, 10), 'clay', -3.6, 15.7, 0); put(new THREE.ConeGeometry(0.9, 2.4, 14), 'leaf', -3.6, 18, 0);       // the empty space at the top right is the shortcut
  return g;
}
