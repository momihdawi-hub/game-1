const legs = [-4.1, 4.1].flatMap(x => [-9.4, 9.4].map(z => ({ x, z, y: 3.25, h: 6.5, d: 1, w: 1 })));
export const colliders = [{ x: 0, y: 7, z: 0, w: 11, h: 1, d: 22.5 }, ...legs];
export function build(T, mat) {
  const g = new T.Group();
  const s = new T.Shape();
  s.moveTo(-5.3, -9.5);
  s.quadraticCurveTo(-5.3, -11, -3.8, -11); s.lineTo(3.8, -11);
  s.quadraticCurveTo(5.3, -11, 5.3, -9.5); s.lineTo(5.3, 9.5);
  s.quadraticCurveTo(5.3, 11, 3.8, 11); s.lineTo(-3.8, 11);
  s.quadraticCurveTo(-5.3, 11, -5.3, 9.5);
  for (const [color, y] of [['walnut', 6.68], ['oak', 7.18]]) {
    const slab = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .14, curveSegments: 4,
      bevelThickness: .18, bevelSize: .18, bevelSegments: 2 }), mat(color));
    slab.rotation.x = -Math.PI/2;
    slab.position.y = y;
    g.add(slab);
  }
  for (const {x, y, z} of legs) {
    const leg = new T.Mesh(new T.CylinderGeometry(.66, .38, 6.5, 10), mat('walnut'));
    leg.position.set(x, y, z);
    g.add(leg);
  }
  return g;
}
