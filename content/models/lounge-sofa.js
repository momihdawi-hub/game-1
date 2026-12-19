export const colliders = [
  { x: 0, y: 2, z: 0, w: 25, h: 4, d: 9 },
  { x: 0, y: 6, z: -3.1, w: 24, h: 4.8, d: 2.7 },
  ...[-11.5, 11.5].map(x => ({ x, y: 5, z: 0, w: 2, h: 3, d: 9 })),
];
export function build(T, mat) {
  const g = new T.Group();
  // Project the vertices of each corner onto a sphere, preserving flat panels.
  function pad(color, x, y, z, w, h, d, radius) {
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3);
    const { position, normal } = geo.attributes;
    const inner = new T.Vector3(w, h, d).multiplyScalar(.5).addScalar(-radius);
    const point = new T.Vector3(), n = new T.Vector3();
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i);
      const center = point.clone().clamp(inner.clone().negate(), inner);
      n.subVectors(point, center).normalize();
      point.copy(center).addScaledVector(n, radius);
      position.setXYZ(i, point.x, point.y, point.z);
      normal.setXYZ(i, n.x, n.y, n.z);
    }
    const mesh = new T.Mesh(geo, mat(color));
    mesh.position.set(x, y, z);
    g.add(mesh);
  }
  pad('walnut', 0, .6, 0, 23, 1.2, 7, .35);
  pad('berry', 0, 1.85, 0, 25, 1.7, 9, .55);
  for (const s of [-1, 1]) {
    pad('rose', s*11.5, 4.4, 0, 2, 4.3, 9, .65);
    pad('rose', s*5.25, 3.25, 1.15, 10.5, 1.5, 6.7, .48);
    pad('rose', s*5.25, 5.45, -3.15, 10.5, 6, 2.7, .87);
  }
  return g;
}
