export const colliders = [{ x: 0, y: 1.3, z: 0, w: 2, h: 2.6, d: 2 }];
export function build(T, mat) {
  const g = new T.Group();
  for (const [r, h, y, color] of [[1.9,.3,.15,'brass'], [1,2.3,1.45,'cream'], [1.02,1.2,.9,'rose'], [.09,.37,2.77,'ink']]) {
    const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 16), mat(color));
    m.position.y = y;
    g.add(m);
  }
  // The mission owns the flame so it can disappear on a successful drop.
  return g;
}
