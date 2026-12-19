export const colliders = [{ x: 0, y: .06, z: 0, w: 16, h: .12, d: 27 }];
export function build(T, mat) {
  const g = new T.Group();
  function field(color, width, depth, y) {
    const a = width/2, b = depth/2, r = 1.25;
    const s = new T.Shape();
    s.moveTo(-a+r, -b);
    s.lineTo(a-r, -b); s.quadraticCurveTo(a, -b, a, -b+r);
    s.lineTo(a, b-r); s.quadraticCurveTo(a, b, a-r, b);
    s.lineTo(-a+r, b); s.quadraticCurveTo(-a, b, -a, b-r);
    s.lineTo(-a, -b+r); s.quadraticCurveTo(-a, -b, -a+r, -b);
    const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .04, bevelEnabled: false, curveSegments: 4 }), mat(color));
    m.rotation.x = -Math.PI/2;
    m.position.y = y;
    g.add(m);
  }
  field('clay', 16, 27, 0);
  field('cream', 15, 26, .04);
  field('terracotta', 14.2, 25.2, .08);
  for (const x of [-5.15, 5.15]) {
    const diamonds = new T.InstancedMesh(new T.BoxGeometry(1.48, .02, 1.48), mat('butter'), 7);
    for (let i = 0; i < 7; i++) {
      diamonds.setMatrixAt(i, new T.Matrix4().makeRotationY(Math.PI/4).setPosition(x, .125, 3.5*(i-3)));
    }
    g.add(diamonds);
  }
  return g;
}
