export const colliders = [
  { x: 0, y: 3.45, z: 0, w: 13, h: 3.9, d: 25 },
  { x: 0, y: 5, z: -12, w: 13, h: 10, d: 1 },
  ...[-5.5, 5.5].map(x => ({ x, y: 1, z: 11, w: 1.2, h: 2, d: 1.2 })),
];
export function build(T, mat) {
  const bed = new T.Group();
  function panel(w, h, d, x, y, z, finish) {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), mat(finish));
    part.position.set(x, y, z);
    bed.add(part);
  }
  panel(13, 1.4, 25, 0, 2.2, 0, 'denim');
  panel(12.8, 2.5, 24, 0, 4.15, .5, 'cream');
  panel(13, 10, 1, 0, 5, -12, 'denim');
  panel(12, 1.7, .2, 0, 8.4, -11.48, 'sky');
  for (const x of [-5.5, 5.5]) panel(1.2, 1.5, 1.2, x, .75, 11, 'wood');
  return bed;
}
