export const colliders = [{ x: 0, y: 0.15, z: 0, w: 7, h: 0.3, d: 6 }];

export function build(T, mat) {
  const group = new T.Group();
  const panel = new T.Mesh(new T.BoxGeometry(7, 0.25, 6), mat('ink'));
  panel.position.set(0, 0.125, 0);
  group.add(panel);
  const front = new T.Mesh(new T.TorusGeometry(1.25, 0.09, 6, 18, 6.283), mat('brass'));
  front.position.set(1.6, 0.26, 1.4);
  front.rotation.set(1.571, 0, 0);
  group.add(front);
  const rear = new T.Mesh(new T.TorusGeometry(1.25, 0.09, 6, 18, 6.283), mat('brass'));
  rear.position.set(-1.6, 0.26, -1.4);
  rear.rotation.set(1.571, 0, 0);
  group.add(rear);
  return group;
}
