export const colliders = [{ x: 0, y: 5, z: 0, w: 2, h: 10, d: 2 }, { x: 0, y: 16, z: 0, w: 11, h: 12, d: 11 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(new THREE.CylinderGeometry(0.9, 1.4, 12, 10), 'walnut', 0, 6, 0); for (const [x, y, z, r, c] of [[0, 17.5, 0, 6, 'leaf'], [-3.8, 14.5, 1.6, 4.2, 'sage'], [3.9, 14.8, -1, 4.4, 'leaf'], [0.4, 14, 3.8, 3.8, 'sage'], [0, 21, -1, 4, 'sage']]) put(new THREE.SphereGeometry(r, 14, 9), c, x, y, z);
  return g;
}
