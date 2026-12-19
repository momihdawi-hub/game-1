export const colliders = [{ x: 0, y: 6.5, z: 0, w: 6, h: 4, d: 6 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(new THREE.SphereGeometry(3.4, 20, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 'clay', 0, 8, 0); put(new THREE.TorusGeometry(3.4, 0.25, 6, 24).rotateX(Math.PI / 2), 'steel', 0, 8, 0); put(new THREE.CylinderGeometry(3.2, 3.2, 0.2, 20), 'rubber', 0, 7.9, 0);
  for (let i = 0; i < 3; i++) { const a = i * 2.09, l = put(new THREE.CylinderGeometry(0.22, 0.22, 6, 6), 'steel', Math.sin(a) * 2.3, 3, Math.cos(a) * 2.3); l.rotation.set(-0.25, a, 0, 'YXZ'); put(new THREE.CapsuleGeometry(0.35, 1.8, 3, 8).rotateX(Math.PI / 2), 'coral', -1.4 + i * 1.4, 8.3, 0); }
  return g;
}
