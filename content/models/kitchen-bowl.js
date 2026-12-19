export const colliders = [{ x: 0, y: 1.5, z: 0, w: 4.6, h: 3, d: 3.5 }];

export function build(T, mat) {
  const group = new T.Group();
  const bowl = new T.Mesh(new T.CylinderGeometry(2.25, 1.3, 1.7, 16), mat('clay'));
  bowl.position.set(0, 0.85, 0);
  group.add(bowl);
  const rim = new T.Mesh(new T.TorusGeometry(2.21, 0.13, 6, 18, 6.283), mat('butter'));
  rim.position.set(0, 1.68, 0);
  rim.rotation.set(1.571, 0, 0);
  group.add(rim);
  const pear = new T.Mesh(new T.SphereGeometry(0.9, 12, 7), mat('sage'));
  pear.position.set(-0.9, 2, 0);
  pear.rotation.set(0, 0, 0);
  pear.scale.set(1, 1.35, 1);
  group.add(pear);
  const apple = new T.Mesh(new T.SphereGeometry(1, 12, 7), mat('berry'));
  apple.position.set(0.45, 2.1, -0.6);
  apple.rotation.set(0, 0, 0);
  apple.scale.set(1, 1, 1);
  group.add(apple);
  const orange = new T.Mesh(new T.SphereGeometry(0.85, 12, 7), mat('flame'));
  orange.position.set(0.55, 2, 0.8);
  orange.rotation.set(0, 0, 0);
  orange.scale.set(1, 1, 1);
  group.add(orange);
  return group;
}
