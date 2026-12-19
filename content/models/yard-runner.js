export const colliders = [];
export function build(T, mat) {
  const group = new T.Group();
  function cloth(w, d, z, y, color) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, .018, d), mat(color));
    mesh.position.set(0, y, z);
    group.add(mesh);
    return mesh;
  }
  cloth(7, 40, 0, .01, 'teal');
  cloth(6.5, 39, 0, .03, 'linen');
  cloth(6, 38, 0, .05, 'rose');
  for (const z of [-14, -7, 0, 7, 14]) cloth(2.6, 2.6, z, .07, 'blush').rotation.y = Math.PI / 4;
  return group;
}
