export const colliders = [];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  const disc = (w, h, c) => put(new THREE.CylinderGeometry(1, 1, h, 40).scale(w, 1, w * 0.56), c, 0, h / 2, 0); disc(17, 0.06, 'coral'); disc(15.6, 0.12, 'cream'); disc(14, 0.18, 'rose');
  return g;
}
