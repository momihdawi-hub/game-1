// Leave the transverse crossing under the butcher block clear.
export const colliders = [{ x: 0, y: 7.4, z: 0, w: 8, h: 1.2, d: 22 }];
for (const x of [-3, 3]) for (const z of [-9.5, 9.5]) {
  colliders.push({ x, y: 3.4, z, w: 1, h: 6.8, d: 1 });
}

export function build(T, mat) {
  const group = new T.Group();
  const top = new T.Mesh(new T.BoxGeometry(8, .8, 22), mat('oak'));
  top.position.y = 7.6;
  group.add(top);
  const apron = new T.Mesh(new T.BoxGeometry(7.5, .45, 21.5), mat('walnut'));
  apron.position.y = 7;
  group.add(apron);
  const feet = new T.InstancedMesh(new T.CylinderGeometry(.58, .4, 6.8, 8), mat('teal'), 4);
  for (const [index, leg] of colliders.slice(1).entries()) {
    feet.setMatrixAt(index, new T.Matrix4().makeTranslation(leg.x, leg.y, leg.z));
  }
  group.add(feet);
  return group;
}
