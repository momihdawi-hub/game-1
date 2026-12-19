// A ginger cat has borrowed a pair of pilot goggles.
export const colliders = [{ x: 0, y: 1.7, z: 0, w: 4.4, h: 3.4, d: 3 }];
export function build(T, mat) {
  const g = new T.Group();
  function put(geo, color, x, y, z) {
    const m = new T.Mesh(geo, mat(color));
    m.position.set(x, y, z);
    g.add(m);
    return m;
  }
  put(new T.SphereGeometry(1, 12, 8), 'terracotta', -1, 1, -.25).scale.set(2, 1, 1.48);
  put(new T.SphereGeometry(1, 12, 8), 'blush', 0, 1.85, .55).scale.set(1.8, 1.55, 1.3);
  for (const s of [-1, 1]) {
    put(new T.ConeGeometry(.9, 1.85, 6), 'terracotta', s*1.07, 3.08, .43).rotation.z = -s*.31;
    put(new T.SphereGeometry(1, 8, 5), 'cream', s*.91, .43, 1.45).scale.set(.62, .43, .64);
    put(new T.CylinderGeometry(.8, .8, .6, 16), 'walnut', s*.78, 2.15, 1.63).rotation.x = Math.PI/2;
    put(new T.SphereGeometry(1, 10, 6), 'ink', s*.78, 2.15, 1.95).scale.set(.61, .61, .24);
    put(new T.SphereGeometry(.15, 6, 4), 'cream', s*.78-.18, 2.36, 2.15);
  }
  put(new T.ConeGeometry(.27, .32, 3), 'bark', 0, 1.35, 1.83).rotation.z = Math.PI;
  return g;
}
