export const colliders = [{ x: 0, y: 1.7, z: 0, w: 3.7, h: 3.4, d: 1.8 }];
export function build(T, mat) {
  const g = new T.Group();
  const fabric = new T.BoxGeometry(1, 1, 1, 6, 6, 3);
  const p = fabric.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    p.setXYZ(i, x*(3.65 + y*y), y*(3.3 + x*x), z*(2.3 - 3.8*(x*x+y*y)));
  }
  fabric.computeVertexNormals();
  const cushion = new T.Mesh(fabric, mat('butter'));
  cushion.position.y = 1.8;
  fabric.rotateX(-.24);
  g.add(cushion);
  const button = new T.Mesh(new T.SphereGeometry(.31, 10, 6), mat('terracotta'));
  button.position.set(0, 2.05, 1.02);
  g.add(button);
  return g;
}
