export const colliders = [{ x: 0, y: 4.5, z: 0, w: 16, h: 9, d: 8 }];
export function build(T, mat) {
  const group = new T.Group();
  function slab(colour, w, h, d, x, y, z) {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), mat(colour));
    part.position.set(x, y, z);
    group.add(part);
  }
  slab('teal', 15.8, 7.9, 7.6, 0, 3.95, 0);
  for (const side of [-1, 1]) {
    slab('seafoam', 7.3, 5.9, .15, side * 3.85, 3.8, 3.82);
    slab('brass', .4, 1.35, .3, side * .8, 5, 3.97);
    slab('porcelain', 1, 1.2, 8, side * 7.5, 8.4, 0);
    slab('porcelain', 14, 1.2, 1, 0, 8.4, side * 3.5);
  }
  slab('water', 14, .95, 6, 0, 8.225, 0);
  for (const [x, z, length] of [[-4, -1, 3], [-3, -.5, 1.6], [4, 1, 2.3]]) {
    slab('porcelain', length, .03, .12, x, 8.71, z);
  }
  return group;
}
