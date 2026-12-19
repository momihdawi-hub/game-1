export const colliders = [{ x: 0, y: .75, z: 0, w: 6.5, h: 1.5, d: 6.5 }];
export function build(T, mat) {
  const g = new T.Group();
  const profile = [[0,0],[2.3,0],[3,.28],[3.65,.94],[3.95,1.61],[3.9,1.78],[3.61,1.78],[3.42,1.43],[0,1.43]];
  g.add(new T.Mesh(new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), 28), mat('porcelain')));
  const pool = new T.Mesh(new T.CylinderGeometry(3.53, 3.44, .16, 32), mat('water'));
  pool.position.y = 1.51;
  g.add(pool);
  const foot = new T.Mesh(new T.CylinderGeometry(3.4, 2.9, .52, 28), mat('teal'));
  foot.position.y = .51;
  g.add(foot);
  return g;
}
