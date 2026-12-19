export const colliders = [{ x: 0, y: 4, z: 0, w: 23, h: 8, d: 1 }];
export function build(T, mat) {
  const group = new T.Group();
  const slats = new T.InstancedMesh(new T.BoxGeometry(1.83, 7.6, .5), mat('linen'), 11);
  for (let i = 0; i < 11; i++) slats.setMatrixAt(i, new T.Matrix4().makeTranslation((i - 5) * 2.09, 3.8, 0));
  group.add(slats);
  for (const y of [1.8, 5.9]) {
    const rail = new T.Mesh(new T.BoxGeometry(23, .66, .92), mat('oak'));
    rail.position.y = y;
    group.add(rail);
  }
  return group;
}
