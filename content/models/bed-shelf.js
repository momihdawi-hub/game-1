export const colliders = [{ x: 0, y: 5.5, z: 0, w: 15, h: 11, d: 5 }];
export function build(T, mat) {
  const g = new T.Group();
  function panel(w, h, d, x, y, z, color) {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), mat(color));
    part.position.set(x, y, z);
    g.add(part);
  }
  panel(15, 10.8, .4, 0, 5.4, -2.3, 'plum');
  for (const x of [-7.2, 7.2]) panel(.6, 11, 5, x, 5.5, 0, 'oak');
  for (const y of [.3, 5.2, 10.7]) panel(15, .6, 5, 0, y, 0, 'oak');
  for (const x of [-3.4, 3.4]) {
    panel(6.5, 3.8, 4, x, 2.5, 0, 'seafoam');
    panel(2, .6, .2, x, 3.6, 2.1, 'teal');
  }
  return g;
}
