export const colliders = [{ x: -4.2, y: 3.5, z: 0, w: 1, h: 7, d: 9 }, { x: 4.2, y: 3.5, z: 0, w: 1, h: 7, d: 9 }, { x: 0, y: 8.6, z: 0, w: 8, h: 2.6, d: 10 }];
export function build(THREE, mat) {
  const g = new THREE.Group(), put = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  for (const x of [-4.2, 4.2]) put(new THREE.BoxGeometry(1, 7, 9), 'cream', x, 3.5, 0);                                  // open at both ends: a tunnel
  for (const s of [-1, 1]) { put(new THREE.BoxGeometry(7.4, 0.8, 11), 'coral', s * 2.7, 9, 0).rotation.z = -s * 0.72; const f = new THREE.Shape(); f.moveTo(-3.7, 0); f.lineTo(3.7, 0); f.lineTo(0, 3.6); put(new THREE.ExtrudeGeometry(f, { depth: 0.8, bevelEnabled: false }), 'cream', 0, 6.9, s * 4.1 - 0.4); }
  return g;
}
