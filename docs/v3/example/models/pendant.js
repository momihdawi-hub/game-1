export const colliders = [{ x: 0, y: 1.8, z: 0, w: 6, h: 3.6, d: 6 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(new THREE.SphereGeometry(3.6, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'coral', 0, 0.2, 0);
  put(new THREE.CircleGeometry(3.55, 24).rotateX(Math.PI / 2), 'white', 0, 0.2, 0); put(new THREE.SphereGeometry(1.1, 14, 8).scale(1, 0.35, 1), 'cream', 0, 0.4, 0); put(new THREE.TorusGeometry(3.6, 0.2, 6, 24).rotateX(Math.PI / 2), 'white', 0, 0.22, 0);
  put(new THREE.CylinderGeometry(0.14, 0.14, 5, 6), 'rubber', 0, 5.9, 0); put(new THREE.CylinderGeometry(1, 1.3, 0.5, 14), 'white', 0, 8.2, 0);
  return g;
}
