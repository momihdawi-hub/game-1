const soft = (T, w, h, d, r = 0.5) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(0.3, r * 0.6, d * 0.3), k = r - b, q = Math.PI / 2; s.absarc(x, y, k, 0, q); s.absarc(-x, y, k, q, 2 * q); s.absarc(-x, -y, k, 2 * q, 3 * q); s.absarc(x, -y, k, 3 * q, 4 * q); return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, b - d / 2); };
export const colliders = [];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(soft(THREE, 10, 8, 0.5, 0.5), 'wood', 0, 4.1, 0.25); put(new THREE.BoxGeometry(8.4, 6.4, 0.2), 'sky', 0, 4.1, 0.5); put(new THREE.CircleGeometry(1.1, 18), 'white', 2, 5.6, 0.62);
  const hill = (x, w, h, c, z) => put(new THREE.CircleGeometry(1, 20, 0, Math.PI), c, x, 0.95, z).scale.set(w, h, 1); hill(-1.2, 2.9, 3.4, 'sage', 0.63); hill(1.9, 2.2, 2.2, 'leaf', 0.64);
  return g;
}
