export const colliders = [{ x: 0, y: 0.25, z: 0, w: 14, h: 0.5, d: 3.5 }];

export function build(T, mat) {
  const group = new T.Group();
  const lip = new T.Mesh(new T.BoxGeometry(14, 0.5, 3.5), mat('walnut'));
  lip.position.set(0, 0.25, 0);
  group.add(lip);
  return group;
}
