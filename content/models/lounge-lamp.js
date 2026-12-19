export const colliders = [
  { x: 0, y: 6, z: 0, w: .65, h: 12, d: .65 },
  { x: 0, y: 13.8, z: 0, w: 5, h: 4.4, d: 5 },
  { x: 0, y: .3, z: 0, w: 3.5, h: .6, d: 3.5 },
];
export function build(T, mat) {
  const g = new T.Group();
  function turned(color, top, bottom, h, y) {
    const m = new T.Mesh(new T.CylinderGeometry(top, bottom, h, 16), mat(color));
    m.position.y = y;
    g.add(m);
  }
  turned('walnut', 1.5, 1.9, .6, .3);
  turned('brass', .24, .33, 12, 6.6);
  turned('butter', 2.72, 2.8, .34, 11.77);
  turned('cream', 1.88, 2.72, 4, 13.94);
  turned('butter', 1.83, 1.88, .25, 16.065);
  return g;
}
