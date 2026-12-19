// A model: origin on the floor in the middle, front towards +z, units of 10 cm.
export const colliders = [{ x: 0, y: 2, z: 0, w: 22, h: 4, d: 12 }];          // boxes, x y z = centre
export function build(THREE, mat) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(22, 0.6, 12), mat('wood')); top.position.y = 3.7; g.add(top);
  for (const x of [-9.5, 9.5]) for (const z of [-4.5, 4.5]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 3.4, 8), mat('cream')); leg.position.set(x, 1.7, z); g.add(leg); }
  return g;
}
