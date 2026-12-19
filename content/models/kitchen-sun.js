export const colliders = [{ x: 0, y: 4, z: 0, w: 8, h: 8, d: 0.55 }];

export function build(T, mat) {
  const group = new T.Group();
  const frame = new T.Mesh(new T.BoxGeometry(8, 8, 0.35), mat('oak'));
  frame.position.set(0, 4, 0);
  group.add(frame);
  const paper = new T.Mesh(new T.BoxGeometry(7.3, 7.3, 0.08), mat('seafoam'));
  paper.position.set(0, 4, 0.2);
  group.add(paper);
  const sun = new T.Mesh(new T.SphereGeometry(2.2, 12, 7), mat('butter'));
  sun.position.set(0, 4, 0.26);
  sun.rotation.set(0, 0, 0);
  sun.scale.set(1, 1, 0.06);
  group.add(sun);
  const leaf = new T.Mesh(new T.SphereGeometry(1.4, 12, 7), mat('leaf'));
  leaf.position.set(1.25, 5.9, 0.42);
  leaf.rotation.set(0, 0, 0);
  leaf.scale.set(1, 0.45, 0.06);
  group.add(leaf);
  return group;
}
