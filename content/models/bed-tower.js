export const colliders = [
  { x: 0, y: 4.4, z: 0, w: 5, h: 8.8, d: 5 },
  { x: 0, y: 10, z: 0, w: 3.5, h: 3, d: 3.5 },
];
export function build(T, mat) {
  const g = new T.Group();
  function round(top, bottom, h, y, key) {
    const part = new T.Mesh(new T.CylinderGeometry(top, bottom, h, 12), mat(key));
    part.position.y = y;
    g.add(part);
  }
  round(2.5, 2.5, 1.5, .75, 'denim');
  round(2.1, 2.1, 6, 4.5, 'butter');
  round(2.5, 2.5, 1, 8, 'blush');
  round(.06, 3, 4.6, 10.8, 'berry');
  const window = new T.Mesh(new T.BoxGeometry(.16, 2.5, 1.2), mat('plum'));
  window.position.set(-2.1, 5, 0);
  g.add(window);
  return g;
}
