export const colliders = [{ x: 0, y: .84, z: 0, w: 4, h: 1.68, d: 3.1 }];
export function build(T, mat) {
  const group = new T.Group();
  const pages = new T.InstancedMesh(new T.BoxGeometry(3.95, .36, 2.5), mat('cream'), 3);
  for (const [i, colour] of ['denim', 'berry', 'sage'].entries()) {
    const turn = [0, .24, -.16][i];
    const cover = new T.Mesh(new T.BoxGeometry(4.1, .56, 2.83), mat(colour));
    cover.position.y = .28 + i * .56;
    cover.rotation.y = turn;
    group.add(cover);
    const pose = new T.Matrix4().makeRotationY(turn).setPosition(0, cover.position.y, 0);
    pages.setMatrixAt(i, pose.multiply(new T.Matrix4().makeTranslation(0, 0, .18)));
  }
  group.add(pages);
  return group;
}
