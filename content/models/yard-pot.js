export const colliders = [
  { x: 0, y: 1, z: 0, w: 3, h: 2, d: 3 },
  { x: 0, y: 3.8, z: 0, w: 2.4, h: 3.6, d: 1 },
];
export function build(T, mat) {
  const group = new T.Group();
  function piece(shape, color, x, y, z) {
    const mesh = new T.Mesh(shape, mat(color));
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  piece(new T.CylinderGeometry(1.36, .95, 1.9, 10), 'clay', 0, .95, 0);
  piece(new T.CylinderGeometry(1.54, 1.54, .38, 10), 'terracotta', 0, 1.85, 0);
  piece(new T.CylinderGeometry(1.31, 1.31, .1, 10), 'bark', 0, 2, 0);
  piece(new T.CylinderGeometry(.12, .16, 2.9, 6), 'moss', 0, 3.35, 0);
  for (const side of [-1, 1]) {
    const leaf = piece(new T.SphereGeometry(1, 7, 4), 'leaf', side * .7, 3, 0);
    leaf.scale.set(1, .35, .38);
    leaf.rotation.z = side * .55;
  }
  const petals = new T.InstancedMesh(new T.SphereGeometry(1, 7, 4), mat('butter'), 8);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const petal = new T.Matrix4().makeRotationZ(angle).scale(new T.Vector3(.45, .8, .28));
    petal.setPosition(-.85 * Math.sin(angle), 4.8 + .85 * Math.cos(angle), 0);
    petals.setMatrixAt(i, petal);
  }
  group.add(petals);
  piece(new T.SphereGeometry(.68, 10, 6), 'walnut', 0, 4.8, .18);
  return group;
}
