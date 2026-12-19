export const colliders = [];
export function build(T, mat) {
  const group = new T.Group();
  const pennant = new T.Shape();
  pennant.moveTo(0, 0);
  pennant.lineTo(2.25, 1.6);
  pennant.lineTo(2.25, 6.5);
  pennant.lineTo(-2.25, 6.5);
  pennant.lineTo(-2.25, 1.6);
  pennant.closePath();
  group.add(new T.Mesh(new T.ShapeGeometry(pennant), mat('teal')));
  const patch = new T.Mesh(new T.BoxGeometry(1.87, 1.87, .05), mat('butter'));
  patch.rotation.z = Math.PI / 4;
  patch.position.set(0, 3.85, .037);
  const rail = new T.Mesh(new T.BoxGeometry(5.42, .27, .23), mat('walnut'));
  rail.position.set(0, 6.5, .09);
  group.add(rail, patch);
  return group;
}
