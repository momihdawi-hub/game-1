export const colliders = [{ x: 0, y: 3.5, z: .34, w: 7, h: 7, d: .68 }];
export function build(T, mat) {
  const group = new T.Group();
  for (const [radius, depth, z, colour] of [[3.5,.5,.25,'brass'], [3.15,.16,.56,'cream']]) {
    const dial = new T.Mesh(new T.CylinderGeometry(radius, radius, depth, 32), mat(colour));
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0, 3.5, z);
    group.add(dial);
  }
  for (const [angle, length] of [[1.04, 1.85], [-.64, 2.53]]) {
    const hand = new T.Mesh(new T.BoxGeometry(.28, length, .12), mat('ink'));
    hand.rotation.z = angle;
    hand.position.set(-Math.sin(angle) * length / 2, 3.5 + Math.cos(angle) * length / 2, .7);
    group.add(hand);
  }
  return group;
}
