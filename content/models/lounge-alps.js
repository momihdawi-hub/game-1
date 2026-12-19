// Three layers of cut paper held just proud of the backing.
export const colliders = [{ x: 0, y: 5.6, z: .36, w: 23, h: 11.2, d: .72 }];
export function build(T, mat) {
  const g = new T.Group();
  function layer(geo, color, z, x = 0, y = 5.6) {
    const m = new T.Mesh(geo, mat(color));
    m.position.set(x, y, z);
    g.add(m);
  }
  function range(points, color, z) {
    const path = new T.Shape(points.map(([x,y]) => new T.Vector2(x,y)));
    layer(new T.ShapeGeometry(path), color, z, 0, 0);
  }
  layer(new T.BoxGeometry(23, 11.2, .4), 'walnut', .2);
  layer(new T.BoxGeometry(22.3, 10.5, .1), 'cream', .44);
  layer(new T.PlaneGeometry(21, 9.2), 'sky', .51);
  layer(new T.CircleGeometry(1.72, 32), 'butter', .53, 6.4, 7.8);
  range([[-10.5,1],[-10.5,3],[-6,7.5],[-4,5.8],[-.6,9.5],[6,1]],'denim', .55);
  range([[-3.33,6.53],[-.6,9.5],[2.05,6.49],[.3,7.24],[-.6,6.54],[-1.5,7.36]],'cream', .57);
  range([[-8,1],[4,6.2],[7,4.7],[10.5,6.8],[10.5,1]], 'teal', .6);
  range([[-10.5,1],[-10.5,4.8],[-5,3.3],[0,3.7],[8,1]], 'seafoam', .63);
  return g;
}
