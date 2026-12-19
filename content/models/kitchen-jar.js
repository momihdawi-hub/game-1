export const colliders = [{ x: 0, y: 1.5, z: 0, w: 2, h: 3, d: 2 }];

export function build(T, mat) {
  const group = new T.Group();
  const jar = new T.Mesh(new T.CylinderGeometry(0.95, 0.93, 2.6, 16), mat('terracotta'));
  jar.position.set(0, 1.3, 0);
  group.add(jar);
  const stripe = new T.Mesh(new T.CylinderGeometry(0.96, 0.96, 0.8, 16), mat('cream'));
  stripe.position.set(0, 1.4, 0);
  group.add(stripe);
  const lid = new T.Mesh(new T.CylinderGeometry(0.95, 1, 0.4, 16), mat('oak'));
  lid.position.set(0, 2.8, 0);
  group.add(lid);
  return group;
}
