export const colliders = [
  { x: 0, y: 4.5, z: 0, w: 6.4, h: 9, d: 8 },
  { x: -1.75, y: 11.7, z: 0, w: 1.1, h: 5.4, d: 1.1 },
  { x: 0, y: 14.2, z: 0, w: 4.1, h: 2.4, d: .7 },
];
export function build(T, mat) {
  const group = new T.Group();
  const cabinet = new T.Mesh(new T.BoxGeometry(6.4, 8.5, 7.7), mat('teal'));
  cabinet.position.y = 4.25;
  const board = new T.Mesh(new T.BoxGeometry(6.4, .5, 8), mat('porcelain'));
  board.position.y = 8.75;
  const curve = new T.CatmullRomCurve3([[-1.75, 9, 0], [-1.75, 13, 0], [-1.15, 14.6, 0],
    [.25, 15, 0], [1.55, 14.2, 0], [1.75, 13, 0]].map(p => new T.Vector3(...p)));
  const tap = new T.Mesh(new T.TubeGeometry(curve, 16, .34, 8), mat('brass'));
  const collar = new T.Mesh(new T.CylinderGeometry(.48, .8, .9, 10), mat('walnut'));
  collar.position.set(-1.75, 9.45, 0);
  // The sloped drainboard feeds the bowl without crowding the window.
  const channel = new T.Mesh(new T.BoxGeometry(3.5, .14, 1.5), mat('water'));
  channel.position.set(2.8, 9.10, -.2);
  channel.rotation.z = -.035;
  group.add(cabinet, board, tap, collar, channel);
  return group;
}
