export const colliders = [{ x: 0, y: 3.5, z: 0, w: 4.5, h: 7, d: 4.5 }];

export function build(T, mat) {
  const group = new T.Group();
  const cord = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 5, 16), mat('walnut'));
  cord.position.set(0, 4.5, 0);
  group.add(cord);
  const shade = new T.Mesh(new T.CylinderGeometry(0.65, 2.25, 1.85, 16), mat('clay'));
  shade.position.set(0, 1.25, 0);
  group.add(shade);
  const rim = new T.Mesh(new T.CylinderGeometry(2.25, 2.3, 0.22, 16), mat('brass'));
  rim.position.set(0, 0.33, 0);
  group.add(rim);
  const bulb = new T.Mesh(new T.SphereGeometry(0.65, 12, 7), mat('cream'));
  bulb.position.set(0, 0.65, 0);
  bulb.rotation.set(0, 0, 0);
  bulb.scale.set(1, 1, 1);
  group.add(bulb);
  return group;
}
