export const colliders = [{ x: 0, y: 1.6, z: 0, w: 3.2, h: 3.2, d: 3.2 }];
export function build(T, mat) {
  const g = new T.Group();
  const cube = new T.Mesh(new T.BoxGeometry(3.2, 3.2, 3.2), mat('oak'));
  cube.position.y = 1.6;
  g.add(cube);
  const ring = new T.Mesh(new T.RingGeometry(.65, 1.13, 16), mat('berry'));
  ring.position.set(0, 1.6, 1.61);
  g.add(ring);
  return g;
}
