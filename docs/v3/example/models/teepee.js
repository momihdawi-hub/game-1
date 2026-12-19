export const colliders = [{ x: 0, y: 6, z: -4.2, w: 8, h: 12, d: 1.4 }, { x: -4.6, y: 4, z: -0.5, w: 1.4, h: 8, d: 8 }, { x: 4.6, y: 4, z: -0.5, w: 1.4, h: 8, d: 8 }, { x: 0, y: 14, z: 0, w: 3.4, h: 9, d: 3.4 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  const cloth = (r) => new THREE.CylinderGeometry(0.5, r, 17, 6, 1, true, Math.PI / 6, Math.PI * 5 / 3), lining = cloth(6.9), n = lining.attributes.normal;
  lining.setIndex([...lining.index.array].reverse()); for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  put(cloth(7), 'rose', 0, 8.5, 0); put(lining, 'cream', 0, 8.5, 0);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, p = put(new THREE.CylinderGeometry(0.22, 0.22, 20.5, 6), 'wood', Math.sin(a) * 3.05, 9.8, Math.cos(a) * 3.05); p.rotation.set(-0.365, a, 0, 'YXZ'); }
  return g;
}
