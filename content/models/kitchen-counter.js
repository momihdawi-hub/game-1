export const colliders = [{ x: 0, y: 4.5, z: 0, w: 10, h: 9, d: 8 }];
export function build(T, mat) {
  const group = new T.Group();
  function panel(colour, w, h, d, y, z) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), mat(colour));
    mesh.position.set(0, y, z);
    group.add(mesh);
  }
  panel('teal', 9.99, 8.45, 7.6, 4.225, 0);
  panel('porcelain', 10, .55, 8, 8.725, 0);
  panel('seafoam', 9.35, 7, .16, 4.5, 3.84);
  panel('brass', 3.2, .32, .33, 7, 4);
  return group;
}
