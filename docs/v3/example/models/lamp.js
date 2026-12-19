export const colliders = [{ x: 0, y: 0.4, z: 0, w: 4, h: 0.8, d: 4 }, { x: 0, y: 8, z: 0, w: 0.6, h: 15, d: 0.6 }, { x: 0, y: 17.6, z: 0, w: 5.6, h: 5, d: 5.6 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  put(new THREE.CylinderGeometry(2, 2.3, 0.8, 20), 'walnut', 0, 0.4, 0); put(new THREE.CylinderGeometry(0.3, 0.3, 15, 8), 'walnut', 0, 8, 0);
  put(new THREE.CylinderGeometry(2.1, 3.4, 5, 24), 'rose', 0, 17.6, 0); for (const [r, y] of [[3.42, 15.3], [2.15, 19.9]]) put(new THREE.TorusGeometry(r, 0.18, 6, 24), 'white', 0, y, 0).rotation.x = Math.PI / 2;
  return g;
}
