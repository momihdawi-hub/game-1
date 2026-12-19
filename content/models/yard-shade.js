export const colliders = [
  { x: 0, y: 1.4, z: 0, w: 4, h: 2.8, d: 4 },
  { x: 0, y: 5.8, z: 0, w: .15, h: 6.4, d: .15 },
];
export function build(T, mat) {
  const group = new T.Group();
  function layer(geometry, color, y) {
    const mesh = new T.Mesh(geometry, mat(color));
    mesh.position.y = y;
    group.add(mesh);
  }
  layer(new T.CylinderGeometry(.08, .08, 6.4, 6), 'bark', 5.8);
  layer(new T.CylinderGeometry(.62, 2, 2, 16), 'brass', 1.8);
  layer(new T.CylinderGeometry(2.05, 2, .16, 16), 'walnut', .8);
  layer(new T.SphereGeometry(.76, 12, 8), 'cream', .76);
  return group;
}
