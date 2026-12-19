// A red flowerpot, four cardboard fins and a gold porthole.
export const colliders = [
  { x: 0, y: 5, z: 0, w: 6, h: 10, d: 6 },
  { x: 0, y: 2.3, z: 0, w: 9, h: 4.6, d: 3 },
];
export function build(T, mat) {
  const g = new T.Group();
  function add(geometry, color, x, y, z) {
    const part = new T.Mesh(geometry, mat(color));
    part.position.set(x, y, z);
    g.add(part);
    return part;
  }
  add(new T.CylinderGeometry(3, 2.3, 8, 14), 'berry', 0, 5.4, 0);
  add(new T.CylinderGeometry(2.2, 2.6, 1.5, 14), 'ink', 0, .75, 0);
  add(new T.CylinderGeometry(3.25, 3.25, .7, 14), 'cream', 0, 9, 0);
  add(new T.CylinderGeometry(2.55, 2.55, .45, 14), 'blush', 0, 2.8, 0);
  for (const x of [-3.15, 3.15]) {
    const fin = add(new T.ConeGeometry(1.7, 5.2, 4), 'butter', x, 2.6, 0);
    fin.rotation.y = Math.PI / 4;
  }
  add(new T.TorusGeometry(1.2, .23, 6, 16), 'brass', 0, 6.1, 2.67);
  add(new T.CircleGeometry(1.18, 16), 'sky', 0, 6.1, 2.8);
  return g;
}
