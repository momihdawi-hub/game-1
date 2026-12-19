export const colliders = [{ x: 0, y: 5.6, z: 0, w: 7, h: 0.8, d: 7 }, { x: 0, y: 2.6, z: 0, w: 1.2, h: 5.2, d: 1.2 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(new THREE.CylinderGeometry(4, 3.7, 0.8, 24), 'walnut', 0, 5.6, 0); put(new THREE.CylinderGeometry(0.5, 0.7, 5, 10), 'walnut', 0, 2.7, 0); put(new THREE.CylinderGeometry(2.2, 2.6, 0.5, 18), 'walnut', 0, 0.25, 0);
  // the candle
  put(new THREE.CylinderGeometry(1.5, 1.2, 0.4, 16), 'steel', 0, 6.2, 0); put(new THREE.CylinderGeometry(0.7, 0.7, 2, 12), 'white', 0, 7.2, 0); put(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 5), 'rubber', 0, 8.4, 0);
  return g;
}
