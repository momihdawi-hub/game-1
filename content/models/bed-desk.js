// Splayed colour-block feet mark the edges of the fly-through.
export const colliders = [
  { x: 0, y: 7.2, z: 0, w: 10, h: 0.8, d: 21 },
  ...[-4, 4].flatMap(x => [-9, 9].map(z => ({ x, y: 3.4, z, w: 1, h: 6.8, d: 1 }))),
];
export function build(T, mat) {
  const desk = new T.Group();
  function add(geometry, color, x, y, z) {
    const part = new T.Mesh(geometry, mat(color));
    part.position.set(x, y, z);
    desk.add(part);
  }
  add(new T.BoxGeometry(10, .8, 21), 'oak', 0, 7.2, 0);
  add(new T.BoxGeometry(10.03, .2, 21.03), 'berry', 0, 7, 0);
  for (const x of [-4, 4]) for (const z of [-9, 9]) {
    add(new T.CylinderGeometry(.62, .44, 5.6, 8), 'wood', x, 4, z);
    add(new T.CylinderGeometry(.46, .4, 1.2, 8), 'denim', x, .6, z);
  }
  return desk;
}
