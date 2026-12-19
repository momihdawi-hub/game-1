export const colliders = [{ x: 0, y: 2.5, z: 0, w: 5.8, h: 5, d: 4 }];

export function build(T, mat) {
  const group = new T.Group();
  const belly = new T.Mesh(new T.SphereGeometry(2, 12, 7), mat('terracotta'));
  belly.position.set(0, 1.6, 0);
  belly.rotation.set(0, 0, 0);
  belly.scale.set(1, 0.8, 1);
  group.add(belly);
  const handle = new T.Mesh(new T.TorusGeometry(1.6, 0.22, 6, 18, 3.142), mat('ink'));
  handle.position.set(0, 3, 0);
  handle.rotation.set(0, 0, 0);
  group.add(handle);
  const lid = new T.Mesh(new T.CylinderGeometry(1.1, 1.4, 0.4, 16), mat('clay'));
  lid.position.set(0, 2.96, 0);
  group.add(lid);
  const knob = new T.Mesh(new T.SphereGeometry(0.42, 12, 7), mat('walnut'));
  knob.position.set(0, 3.36, 0);
  knob.rotation.set(0, 0, 0);
  knob.scale.set(1, 1, 1);
  group.add(knob);
  const spout = new T.Mesh(new T.CylinderGeometry(0.46, 0.85, 2.4, 12), mat('terracotta'));
  spout.position.set(2, 2.15, 0);
  spout.rotation.set(0, 0, -0.85);
  group.add(spout);
  return group;
}
