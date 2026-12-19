export const colliders = [{ x: 0, y: 1, z: 0, w: 14, h: 2, d: 14 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  [['coral', 0.8], ['white', 2.1]].forEach(([c, y]) => put(new THREE.TorusGeometry(8, 0.8, 7, 28).rotateX(Math.PI / 2), c, 0, y, 0)); put(new THREE.CylinderGeometry(7.8, 7.8, 1.7, 30), 'water', 0, 0.95, 0);
  put(new THREE.SphereGeometry(1.1, 14, 10).scale(1.2, 0.8, 0.9), 'flame', 3, 2.3, 2); put(new THREE.SphereGeometry(0.7, 12, 8), 'flame', 3.8, 3.5, 2); put(new THREE.ConeGeometry(0.3, 0.7, 8).rotateZ(-Math.PI / 2), 'coral', 4.7, 3.4, 2);
  return g;
}
