export const colliders = [{ x: 0, y: 3, z: 0, w: 11, h: 6, d: 5.4 }];
export function build(T, mat) {
  const group = new T.Group();
  const body = new T.Mesh(new T.BoxGeometry(10.8, 5.6, 5), mat('walnut'));
  body.position.y = 2.8;
  group.add(body);
  const top = new T.Mesh(new T.BoxGeometry(11, .4, 5.4), mat('oak'));
  top.position.y = 5.8;
  group.add(top);
  const doors = new T.InstancedMesh(new T.BoxGeometry(5.08, 4.72, .2), mat('wood'), 2);
  const pulls = new T.InstancedMesh(new T.SphereGeometry(.28, 9, 5), mat('butter'), 2);
  for (const [index, side] of [-1, 1].entries()) {
    doors.setMatrixAt(index, new T.Matrix4().makeTranslation(side * 2.62, 2.98, 2.6));
    pulls.setMatrixAt(index, new T.Matrix4().makeTranslation(side * .69, 3.12, 2.85));
  }
  group.add(doors, pulls);
  return group;
}
