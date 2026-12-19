export const colliders = [{ x: 0, y: 12, z: .76, w: 7, h: 24, d: 1.5 }];

export function build(T, mat) {
  const group = new T.Group();
  // Pinch the flutes at the brass sash and let the cloth flare at the hem.
  const cloth = new T.PlaneGeometry(7, 24, 32, 8);
  const vertices = cloth.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const y = vertices.getY(i) + 12;
    const x = vertices.getX(i);
    const pinch = 1 - .48 * Math.exp(-((y - 9) ** 2) / 20);
    const fold = Math.cos(x * 8 * Math.PI / 7);
    vertices.setXYZ(i, x * pinch, y + (y === 0 ? .2 * (1 + fold) : 0), .8 + fold * .55);
  }
  cloth.computeVertexNormals();
  // The player can see the back of the folds from the garden.
  const faces = Array.from(cloth.index.array);
  cloth.setIndex([...faces, ...faces.reverse()]);
  group.add(new T.Mesh(cloth, mat('rose')));
  const sash = new T.Mesh(new T.BoxGeometry(4.15, 1, 1.55), mat('brass'));
  sash.position.set(0, 9, .79);
  group.add(sash);
  const rod = new T.Mesh(new T.CylinderGeometry(.22, .22, 7.6, 10), mat('walnut'));
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 24, .8);
  group.add(rod);
  return group;
}
