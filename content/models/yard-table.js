export const colliders = [{ x: 0, y: 7, z: 0, w: 12, h: 1, d: 24 }];
for (const x of [-5, 5]) {
  for (const z of [-10, 10]) colliders.push({ x, y: 3.25, z, w: 1, h: 6.5, d: 1 });
}
export function build(T, mat) {
  const group = new T.Group();
  function plank(color, w, h, d, x, y, z) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), mat(color));
    mesh.position.set(x, y, z);
    group.add(mesh);
  }
  plank('walnut', 12, .7, 24, 0, 6.85, 0);
  for (let i = -2; i <= 2; i++) plank(i % 2 ? 'wood' : 'oak', 2.36, .3, 24, i * 2.4, 7.35, 0);
  for (const leg of colliders.slice(1)) {
    plank('teal', 1, 6.5, 1, leg.x, 3.25, leg.z);
    plank('seafoam', 1.1, .6, 1.1, leg.x, .3, leg.z);
  }
  return group;
}
