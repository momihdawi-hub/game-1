export const colliders = [{ x: 0, y: 1.6, z: 0, w: 3.8, h: 3.2, d: 3.6 }];
export function build(T, mat) {
  const group = new T.Group();
  for (const x of [-1, 1]) {
    function piece(geometry, color, y, z) {
      const part = new T.Mesh(geometry, mat(color));
      part.position.set(x, y, z);
      group.add(part);
      return part;
    }
    piece(new T.CylinderGeometry(.84, .7, 2.8, 10), 'terracotta', 1.6, -.75);
    piece(new T.CylinderGeometry(.9, .9, .3, 10), 'butter', 3, -.75);
    piece(new T.CylinderGeometry(.67, .67, .1, 10), 'bark', 3.13, -.75);
    piece(new T.SphereGeometry(1, 10, 6), 'terracotta', .68, .2).scale.set(.78, .65, 1.57);
    piece(new T.BoxGeometry(1.5, .25, 3.25), 'bark', .125, .06);
  }
  return group;
}
