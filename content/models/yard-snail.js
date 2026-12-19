// A terracotta snail with a little racing helmet and a painted spiral.
export const colliders = [{ x: 0, y: 2, z: 0, w: 6.4, h: 4, d: 3.4 }];
export function build(T, mat) {
  const group = new T.Group();
  function oval(color, x, y, z, w, h, d) {
    const mesh = new T.Mesh(new T.SphereGeometry(1, 9, 6), mat(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    group.add(mesh);
  }
  oval('butter', 0, .73, 0, 3.4, .73, 1.2);
  oval('butter', 2.2, 1.6, 0, 1.1, 1.45, 1);
  oval('terracotta', -.68, 2.31, 0, 2.15, 2.12, 1.65);
  oval('cream', -.68, 2.31, 1.18, 1.4, 1.4, .56);
  oval('clay', -.68, 2.31, 1.5, .84, .84, .42);
  oval('teal', 2.2, 2.9, 0, 1.22, .82, 1.15);
  for (const z of [-.62, .62]) oval('ink', 2.98, 2.13, z, .17, .23, .17);
  return group;
}
