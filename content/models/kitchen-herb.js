export const colliders = [{ x: 0, y: 2.5, z: 0, w: 4, h: 5, d: 4 }];

export function build(T, mat) {
  const group = new T.Group();
  const pot = new T.Mesh(new T.CylinderGeometry(1.65, 1.2, 2, 16), mat('clay'));
  pot.position.set(0, 1, 0);
  group.add(pot);
  const lip = new T.Mesh(new T.CylinderGeometry(1.8, 1.8, 0.5, 16), mat('terracotta'));
  lip.position.set(0, 1.85, 0);
  group.add(lip);
  const leafLeft = new T.Mesh(new T.SphereGeometry(1.22, 12, 7), mat('leaf'));
  leafLeft.position.set(-0.86, 3, 0.2);
  leafLeft.rotation.set(0, 0, 0);
  leafLeft.scale.set(1, 1.3, 0.85);
  group.add(leafLeft);
  const leafRight = new T.Mesh(new T.SphereGeometry(1.3, 12, 7), mat('moss'));
  leafRight.position.set(0.86, 3, 0);
  leafRight.rotation.set(0, 0, 0);
  leafRight.scale.set(1, 1.2, 0.85);
  group.add(leafRight);
  const crown = new T.Mesh(new T.SphereGeometry(1.25, 12, 7), mat('sage'));
  crown.position.set(-0.1, 4, -0.4);
  crown.rotation.set(0, 0, 0);
  crown.scale.set(1, 1.25, 0.88);
  group.add(crown);
  return group;
}
