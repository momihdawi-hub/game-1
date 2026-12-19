export const colliders = [{ x: 0, y: 1.55, z: 0, w: 4.5, h: 3.1, d: 3.2 }];

export function build(T, mat) {
  const group = new T.Group();
  const plate = new T.Mesh(new T.CylinderGeometry(2.2, 1.9, 0.3, 16), mat('rose'));
  plate.position.set(0, 0.15, 0);
  group.add(plate);
  const egg = new T.Mesh(new T.SphereGeometry(1.2, 12, 7), mat('porcelain'));
  egg.position.set(-0.1, 1.63, 0);
  egg.rotation.set(0, 0, 0);
  egg.scale.set(1, 1.25, 1);
  group.add(egg);
  const eyeLeft = new T.Mesh(new T.SphereGeometry(0.16, 12, 7), mat('ink'));
  eyeLeft.position.set(-0.58, 1.97, 1.05);
  eyeLeft.rotation.set(0, 0, 0);
  eyeLeft.scale.set(1, 1, 1);
  group.add(eyeLeft);
  const eyeRight = new T.Mesh(new T.SphereGeometry(0.16, 12, 7), mat('ink'));
  eyeRight.position.set(0.38, 1.97, 1.05);
  eyeRight.rotation.set(0, 0, 0);
  eyeRight.scale.set(1, 1, 1);
  group.add(eyeRight);
  const beak = new T.Mesh(new T.SphereGeometry(0.35, 12, 7), mat('flame'));
  beak.position.set(-0.1, 1.6, 1.17);
  beak.rotation.set(0, 0, 0);
  beak.scale.set(1, 0.48, 0.8);
  group.add(beak);
  const tuft = new T.Mesh(new T.SphereGeometry(0.35, 12, 7), mat('berry'));
  tuft.position.set(-0.1, 3, 0);
  tuft.rotation.set(0, 0, 0);
  tuft.scale.set(0.7, 1.3, 1);
  group.add(tuft);
  return group;
}
