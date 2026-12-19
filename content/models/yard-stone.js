export const colliders = [];
export function build(T, mat) {
  const group = new T.Group();
  const stone = new T.Mesh(new T.CylinderGeometry(2.9, 3.2, .15, 9), mat('linen'));
  stone.scale.x = 1.23;
  stone.position.y = .075;
  group.add(stone);
  return group;
}
