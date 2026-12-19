export const colliders = [{ x: 0, y: 2.5, z: 0, w: 4.5, h: 5, d: 4.5 }];

export function build(T, mat) {
  const group = new T.Group();
  const seat = new T.Mesh(new T.CylinderGeometry(2.25, 2.15, 0.7, 16), mat('terracotta'));
  seat.position.set(0, 4.65, 0);
  group.add(seat);
  const post = new T.Mesh(new T.CylinderGeometry(0.5, 0.6, 4, 16), mat('walnut'));
  post.position.set(0, 2.3, 0);
  group.add(post);
  const foot = new T.Mesh(new T.CylinderGeometry(1.6, 1.9, 0.4, 16), mat('teal'));
  foot.position.set(0, 0.2, 0);
  group.add(foot);
  return group;
}
