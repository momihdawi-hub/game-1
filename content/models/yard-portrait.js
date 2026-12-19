// A sunrise in a thick frame.
export const colliders = [{ x: 0, y: 3.5, z: .22, w: 7, h: 7, d: .44 }];
export function build(T, mat) {
  const group = new T.Group();
  function add(geometry, color, x, y, z) {
    const mesh = new T.Mesh(geometry, mat(color));
    mesh.position.set(x, y, z);
    group.add(mesh);
  }
  add(new T.BoxGeometry(7, 7, .32), 'walnut', 0, 3.5, .16);
  add(new T.BoxGeometry(6.5, 6.5, .06), 'cream', 0, 3.5, .33);
  add(new T.BoxGeometry(5.6, 5.6, .04), 'blush', 0, 3.5, .38);
  add(new T.CircleGeometry(1.3, 16), 'butter', .65, 4.2, .41);
  add(new T.BoxGeometry(5.6, 2.6, .04), 'teal', 0, 2, .44);
  add(new T.BoxGeometry(2, .25, .06), 'seafoam', .6, 2.8, .47);
  return group;
}
