export const colliders = [{ x: 0, y: 2.2, z: 0, w: 4, h: 4.4, d: 4 }, { x: 0, y: 9, z: 0, w: 4.4, h: 8, d: 4.4 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(new THREE.CylinderGeometry(2.4, 1.7, 4, 20), 'clay', 0, 2, 0); put(new THREE.TorusGeometry(2.35, 0.3, 6, 20).rotateX(Math.PI / 2), 'clay', 0, 4, 0); put(new THREE.CylinderGeometry(2.1, 2.1, 0.3, 16), 'walnut', 0, 3.9, 0); put(new THREE.CylinderGeometry(0.25, 0.35, 5, 6), 'walnut', 0, 6, 0);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.9 + (i % 3) * 0.9, l = put(new THREE.SphereGeometry(1, 9, 7), i % 2 ? 'leaf' : 'sage', Math.sin(a) * r, 7.2 + i * 0.72, Math.cos(a) * r); l.scale.set(1.1, 2.1, 0.5); l.rotation.set(0.7, a, 0, 'YXZ'); }
  return g;
}
