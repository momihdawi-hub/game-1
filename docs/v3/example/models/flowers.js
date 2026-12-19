const soft = (T, w, h, d, r = 0.5) => { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, b = Math.min(0.3, r * 0.6, d * 0.3), k = r - b, q = Math.PI / 2; s.absarc(x, y, k, 0, q); s.absarc(-x, y, k, q, 2 * q); s.absarc(-x, -y, k, 2 * q, 3 * q); s.absarc(x, -y, k, 3 * q, 4 * q); return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, b - d / 2); };
export const colliders = [{ x: 0, y: 1.4, z: 0, w: 12, h: 2.8, d: 4 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(soft(THREE, 12, 2.8, 4, 0.5), 'wood', 0, 1.4, 0); ['coral', 'rose', 'lilac', 'white', 'coral'].forEach((c, i) => { const x = -4.6 + i * 2.3, y = 5 + (i % 2) * 1.1, z = i % 2 ? -0.7 : 0.6; put(new THREE.CylinderGeometry(0.14, 0.14, y - 2, 5), 'leaf', x, (y + 2) / 2, z); put(new THREE.SphereGeometry(1.15, 10, 6).scale(1, 0.7, 1), c, x, y, z); put(new THREE.SphereGeometry(0.45, 7, 4), 'cream', x, y + 0.65, z); put(new THREE.SphereGeometry(1, 7, 5).scale(1, 0.7, 1), 'leaf', x, 3, z); });
  return g;
}
