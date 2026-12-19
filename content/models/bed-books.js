export const colliders = [{ x: 0, y: 2, z: 0, w: 7, h: 4, d: 3 }];
export function build(T, mat) {
  const g = new T.Group();
  const colors = ['berry', 'butter', 'sky', 'teal', 'denim', 'rose'];
  const heights = [4, 3.7, 4.1, 3.4, 4.2, 4.1];
  colors.forEach((color, i) => {
    const h = heights[i];
    const book = new T.Mesh(new T.BoxGeometry(1.1, h, 3), mat(color));
    book.position.set((i - 2.5) * 1.15, h/2, 0);
    g.add(book);
  });
  return g;
}
