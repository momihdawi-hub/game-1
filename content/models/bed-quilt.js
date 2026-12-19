export const colliders = [{ x: 0, y: .4, z: 0, w: 13, h: .8, d: 17.5 }];
export function build(T, mat) {
  const g = new T.Group();
  const quilt = new T.Mesh(new T.BoxGeometry(13, .8, 17.5), mat('denim'));
  quilt.position.y = .4;
  g.add(quilt);
  for (const [z, d, color] of [[-7, 3, 'sky'], [-4.8, .6, 'cream'], [5, 1, 'lavender'], [7, 1, 'lavender']]) {
    const stripe = new T.Mesh(new T.BoxGeometry(13.08, .87, d), mat(color));
    stripe.position.set(0, .44, z);
    g.add(stripe);
  }
  return g;
}
