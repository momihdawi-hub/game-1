export const colliders = [{ x: 0, y: 1.05, z: 0, w: 9, h: 2.1, d: 4 }];
export function build(T, mat) {
  const g = new T.Group();
  const puff = new T.Mesh(new T.SphereGeometry(1, 14, 10), mat('blush'));
  puff.scale.set(5, 1.4, 2.4);
  puff.position.y = 1.4;
  g.add(puff);
  return g;
}
