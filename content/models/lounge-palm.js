export const colliders = [
  { x: 0, y: 2, z: 0, w: 4, h: 4, d: 4 },
  { x: 0, y: 6.3, z: 0, w: 1, h: 5, d: 1 },
  { x: 0, y: 10, z: 0, w: 6, h: 4, d: 6 },
];
export function build(T, mat) {
  const group = new T.Group();
  const pot = [[0,0],[1.4,0],[1.9,3.2],[2.1,3.2],[2.1,3.9],[1.8,3.9],[1.8,3.5],[0,3.5]];
  group.add(new T.Mesh(new T.LatheGeometry(pot.map(p => new T.Vector2(...p)), 12), mat('clay')));
  const stalk = new T.Mesh(new T.CylinderGeometry(.26, .48, 5.6, 8), mat('bark'));
  stalk.position.y = 6.25;
  group.add(stalk);
  for (const [tier, colour] of ['moss', 'leaf'].entries()) {
    const leaves = new T.InstancedMesh(new T.SphereGeometry(1, 7, 4), mat(colour), 5);
    for (let i = 0; i < 5; i++) {
      const turn = i * 2 * Math.PI / 5 + tier * .58;
      const pose = new T.Matrix4().makeRotationY(turn);
      pose.multiply(new T.Matrix4().makeTranslation(0, 9.1 + tier * 1.3, 1.65 - tier * .52));
      pose.multiply(new T.Matrix4().makeRotationX(-.25 - tier * .68));
      leaves.setMatrixAt(i, pose.scale(new T.Vector3(1.03, .34, 2.48)));
    }
    group.add(leaves);
  }
  return group;
}
