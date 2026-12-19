export const colliders = [{ x: 0, y: 1.85, z: 0, w: 4.8, h: 3.7, d: 4.8 }];

export function build(T, mat) {
  const group = new T.Group();
  const plate = new T.Mesh(new T.CylinderGeometry(2.4, 2.1, 0.25, 16), mat('teal'));
  plate.position.set(0, 0.125, 0);
  group.add(plate);
  const cake = new T.Mesh(new T.CylinderGeometry(2.05, 2.05, 1.7, 16), mat('berry'));
  cake.position.set(0, 1.1, 0);
  group.add(cake);
  const jam = new T.Mesh(new T.CylinderGeometry(2.08, 2.08, 0.37, 16), mat('blush'));
  jam.position.set(0, 1, 0);
  group.add(jam);
  const icing = new T.Mesh(new T.CylinderGeometry(2, 2.14, 0.42, 16), mat('cream'));
  icing.position.set(0, 2, 0);
  group.add(icing);
  const wax = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 1.45, 16), mat('rose'));
  wax.position.set(0, 2.925, 0);
  group.add(wax);
  const wick = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 0.35, 16), mat('ink'));
  wick.position.set(0, 3.8, 0);
  group.add(wick);
  return group;
}
