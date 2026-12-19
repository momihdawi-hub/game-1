export const colliders = [];
export function build(T, mat) {
  const g = new T.Group();
  const cloud = new T.Shape();
  cloud.moveTo(-4, 0);
  cloud.bezierCurveTo(-8, 0, -6, 4.2, -3, 3.3);
  cloud.bezierCurveTo(-2, 7, 2.8, 6, 2.8, 3.3);
  cloud.bezierCurveTo(6, 4, 7, 0, 4, 0);
  cloud.closePath();
  g.add(new T.Mesh(new T.ShapeGeometry(cloud, 8), mat('cream')));
  const drops = new T.BufferGeometry();
  const vertices = [];
  for (const [x, y] of [[-2, -1.3], [.4, -2.7], [3, -1.7]]) {
    const top = [x, y + 4.3, .05];
    const left = [x - .4, y + 3.6, .05];
    const right = [x + .4, y + 3.6, .05];
    const bottom = [x, y + 2.9, .05];
    vertices.push(...top, ...left, ...right, ...left, ...bottom, ...right);
  }
  drops.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  drops.computeVertexNormals();
  g.add(new T.Mesh(drops, mat('sky')));
  g.children[0].position.y = 3.6;
  return g;
}
