export const colliders = [];
export function build(T, mat) {
  const g = new T.Group();
  const crescent = new T.Shape();
  crescent.absarc(0, 4.9, 4.8, Math.PI / 3, 5 * Math.PI / 3, false);
  crescent.quadraticCurveTo(-4.8, 5, 2.4, 9.057);
  const moon = new T.Mesh(new T.ShapeGeometry(crescent, 24), mat('butter'));
  g.add(moon);
  for (const [x,y] of [[3,5],[6,8],[-6,10],[7,2],[-8,4]]) {
    const star = new T.Mesh(new T.OctahedronGeometry(.69), mat('cream'));
    star.scale.set(.67, 1.25, .18);
    star.position.set(x, y, 0);
    g.add(star);
  }
  return g;
}
