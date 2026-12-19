export const colliders = [
  { x: 0, y: 7, z: 0, w: .6, h: 14, d: .6 },
  { x: 0, y: 14.8, z: 0, w: 16, h: 3.6, d: 16 },
  { x: 0, y: .4, z: 0, w: 4, h: .8, d: 4 },
];
export function build(T, mat) {
  const group = new T.Group();
  function piece(shape, color, height) {
    const mesh = new T.Mesh(shape, mat(color));
    mesh.position.y = height;
    group.add(mesh);
  }
  piece(new T.CylinderGeometry(1.6, 2, .8, 12), 'teal', .4);
  piece(new T.CylinderGeometry(.2, .3, 16, 8), 'walnut', 8);
  const width = Math.PI / 6;
  for (let i = 0; i < 12; i++) {
    piece(new T.ConeGeometry(8, 3.6, 1, 1, true, width * i, width), i % 2 ? 'cream' : 'rose', 14.8);
  }
  piece(new T.CylinderGeometry(7.9, 7.9, .18, 12), 'terracotta', 13);
  piece(new T.SphereGeometry(.52, 8, 5), 'brass', 16.6);
  return group;
}
