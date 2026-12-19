export const colliders = [{ x: 0, y: 9.5, z: 0, w: 8, h: 19, d: 8 }];

export function build(T, mat) {
  const group = new T.Group();
  const shell = new T.Mesh(new T.BoxGeometry(8, 19, 7.5), mat('teal'));
  shell.position.set(0, 9.5, -0.2);
  group.add(shell);
  const freezer = new T.Mesh(new T.BoxGeometry(7.9, 5.2, 0.6), mat('seafoam'));
  freezer.position.set(0, 16.25, 3.65);
  group.add(freezer);
  const door = new T.Mesh(new T.BoxGeometry(7.9, 13, 0.6), mat('seafoam'));
  door.position.set(0, 6.95, 3.65);
  group.add(door);
  const handle = new T.Mesh(new T.BoxGeometry(0.5, 5, 0.4), mat('brass'));
  handle.position.set(-3, 10.5, 4.1);
  group.add(handle);
  const card = new T.Mesh(new T.BoxGeometry(3, 3.5, 0.1), mat('cream'));
  card.position.set(0.6, 10, 4.01);
  group.add(card);
  const pin = new T.Mesh(new T.SphereGeometry(0.45, 12, 7), mat('berry'));
  pin.position.set(0.6, 11.4, 4.1);
  pin.rotation.set(0, 0, 0);
  pin.scale.set(1, 1, 0.4);
  group.add(pin);
  const latch = new T.Mesh(new T.BoxGeometry(0.5, 2, 0.4), mat('brass'));
  latch.position.set(-3, 15.5, 4.1);
  group.add(latch);
  return group;
}
