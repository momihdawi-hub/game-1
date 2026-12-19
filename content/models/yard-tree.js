export const colliders = [
  { x: 0, y: 5, z: 0, w: 2.8, h: 10, d: 2.8 },
  { x: 0, y: 15.5, z: 0, w: 13, h: 13, d: 12 },
];
export function build(T, mat) {
  const group = new T.Group();
  const trunk = new T.Mesh(new T.CylinderGeometry(.85, 1.45, 13, 9), mat('walnut'));
  trunk.position.y = 6.5;
  group.add(trunk);
  function crown(x, y, z, radius, color) {
    const mesh = new T.Mesh(new T.DodecahedronGeometry(radius, 0), mat(color));
    mesh.position.set(x, y, z);
    group.add(mesh);
  }
  crown(-3, 13, 0, 4.9, 'moss');
  crown(2.8, 14, -1.1, 5.2, 'leaf');
  crown(0, 18.5, 0, 5.6, 'sage');
  crown(.6, 13.8, 3.3, 4, 'leaf');
  for (const [x,y,z] of [[-3.1,11,4],[2,14,6.8],[5.9,13.4,2.5],[-1.4,18,5.1]]) {
    crown(x,y,z,.94,'berry');
  }
  return group;
}
