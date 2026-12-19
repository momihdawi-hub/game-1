export const colliders = [
  { x: 0, y: 6.5, z: 0, w: 12, h: 1, d: 5 },
  ...[-5, 5].map(x => ({ x, y: 3, z: 0, w: .55, h: 6, d: 4 })),
];

export function build(T, mat) {
  const group = new T.Group();
  function plank(color, x, y, w, h, d, z = 0) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), mat(color));
    mesh.position.set(x, y, z);
    group.add(mesh);
  }
  plank('walnut', 0, 6.5, 12, 1, 5);
  for (const side of [-1, 1]) {
    plank('wood', side * 5, 3, .55, 6, 4);
    plank('oak', side * 2.95, 6.5, 5.7, .8, .12, 2.51);
    plank('brass', side * 2.95, 6.5, .8, .25, .3, 2.7);
  }
  return group;
}
