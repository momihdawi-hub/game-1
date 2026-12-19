export const colliders = [
  { x: 0, y: 5.15, z: 0, w: 7, h: .7, d: 7 },
  { x: 0, y: 2.4, z: 0, w: 2.3, h: 4.8, d: 2.3 },
  { x: 0, y: .3, z: 0, w: 5, h: .6, d: 5 },
];
export function build(T, mat) {
  const g = new T.Group();
  const profile = [[0,0],[2.65,0],[2.65,.32],[2.44,.59],[1.45,.82],[1,1.5],[.7,3.2],[1,4.1],[2.2,4.8],[0,4.8]];
  g.add(new T.Mesh(new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), 20), mat('walnut')));
  const top = new T.Mesh(new T.CylinderGeometry(3.7, 3.4, .7, 24), mat('oak'));
  top.position.y = 5.15;
  g.add(top);
  return g;
}
