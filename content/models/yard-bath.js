export const colliders = [{ x: 0, y: 1.5, z: 0, w: 12, h: 3, d: 12 }];
export function build(T, mat) {
  const group = new T.Group();
  function layer(geometry, color, y) {
    const mesh = new T.Mesh(geometry, mat(color));
    mesh.position.y = y;
    group.add(mesh);
    return mesh;
  }
  layer(new T.CylinderGeometry(5.9, 4.5, 2.7, 20), 'teal', 1.35);
  layer(new T.TorusGeometry(5.8, .36, 6, 22), 'porcelain', 2.7).rotation.x = Math.PI / 2;
  layer(new T.CylinderGeometry(5.6, 5.6, .15, 20), 'water', 2.72);
  const pad = layer(new T.CylinderGeometry(1.35, 1.35, .13, 12), 'moss', 2.84);
  pad.position.x = -3.7;
  layer(new T.SphereGeometry(.75, 8, 5), 'rose', 3.1).position.x = -3.7;
  return group;
}
