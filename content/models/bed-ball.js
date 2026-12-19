export const colliders = [{ x: 0, y: 1.8, z: 0, w: 3.2, h: 3.2, d: 3.2 }];
export function build(T, mat) {
  const g = new T.Group();
  for (let i = 0; i < 6; i++) {
    const panel = new T.SphereGeometry(1.8, 4, 10, i*Math.PI/3, Math.PI/3);
    const mesh = new T.Mesh(panel, mat(['berry', 'cream', 'sky'][i%3]));
    mesh.position.y = 1.8;
    panel.rotateZ(.6);
    g.add(mesh);
  }
  return g;
}
