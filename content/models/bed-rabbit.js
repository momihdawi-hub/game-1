export const colliders = [
  { x: 0, y: 2.1, z: 0, w: 4.4, h: 4.2, d: 3.7 },
  { x: 0, y: 5, z: 0, w: 3.7, h: 3, d: 1.2 },
];
export function build(T, mat) {
  const rabbit = new T.Group();
  const shape = new T.SphereGeometry(1, 10, 7);
  function puff(color, x, y, z, w, h, d, roll = 0) {
    const part = new T.Mesh(shape, mat(color));
    part.scale.set(w, h, d);
    part.position.set(x, y, z);
    part.rotation.z = roll;
    rabbit.add(part);
  }
  puff('cream', 0, 2, 0, 2.28, 2, 1.93);
  for (const s of [-1, 1]) {
    puff('cream', 1.1*s, 4.78, 0, .71, 2, .6, -.22*s);
    puff('blush', 1.12*s, 4.92, .48, .39, 1.36, .18, -.22*s);
    puff('ink', .8*s, 2.16, 1.8, .2, .29, .18);
    puff('rose', 1.21*s, 1.65, 1.61, .32, .17, .15);
    puff('cream', 1.38*s, .48, 1.74, .66, .48, .63);
  }
  puff('berry', 0, 1.81, 1.94, .29, .2, .17);
  return rabbit;
}
