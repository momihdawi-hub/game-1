// Nose towards -z, right wing +x, middle of the body at 0. Moving parts have their origin on the hinge.
export function build(THREE, mat) {
  const g = new THREE.Group(), V = (a) => new THREE.Vector2(...a);
  const put = (geo, c, x = 0, y = 0, z = 0, name = '', to = g) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.name = name; to.add(m); return m; };
  const part = (name, x, y, z) => { const p = new THREE.Group(); p.name = name; p.position.set(x, y, z); g.add(p); return p; };
  // A foam plate with round corners and edges, cut from [x, z] corners (lying) or [z, y] corners (standing).
  const plate = (pts, t, r = 0.04, stand = false) => {
    const s = new THREE.Shape(), n = pts.length, at = (i) => V([pts[(i + n) % n][0], stand ? pts[(i + n) % n][1] : -pts[(i + n) % n][1]]), b = t * 0.35;
    for (let i = 0; i < n; i++) { const p = at(i), a = at(i - 1).sub(p), c = at(i + 1).sub(p), k = Math.min(r, a.length() * 0.48, c.length() * 0.48), A = a.setLength(k).add(p), C = c.setLength(k).add(p); if (i) s.lineTo(A.x, A.y); else s.moveTo(A.x, A.y); s.quadraticCurveTo(p.x, p.y, C.x, C.y); }
    s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: t - 2 * b, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 1, curveSegments: r > 0.042 ? 2 : 1 }).translate(0, 0, b - t / 2);
    return stand ? e.rotateY(-Math.PI / 2) : e.rotateX(-Math.PI / 2);
  };
  const both = (f) => { f(-1); f(1); }, flip = (s, pts) => pts.map(([x, z]) => [s * x, z]);
  const tube = (pts, seg = 18) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(V)).getPoints(11).map((p) => p.setX(Math.max(0, p.x))), seg).rotateX(-Math.PI / 2);      // [radius, forward]
  const ball = (r, w, h, d, c, x, y, z, to) => put(new THREE.SphereGeometry(r, 10, 7).scale(w, h, d), c, x, y, z, '', to);
  const wheel = (x, y, z, r, w) => { put(new THREE.CylinderGeometry(r, r, w, 10).rotateZ(Math.PI / 2), 'rubber', x, y, z); put(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w * 1.15, 6).rotateZ(Math.PI / 2), 'white', x, y, z); };
  put(tube([[0, -0.62], [0.022, -0.6], [0.03, -0.35], [0.055, -0.05], [0.09, 0.2], [0.085, 0.36], [0.05, 0.47], [0, 0.5]]), 'body').scale.y = 1.15;
  ball(0.074, 1, 0.95, 2.2, 'glass', 0, 0.062, -0.25); ball(0.03, 1, 1, 0.7, 'accent', 0, 0, -0.485);
  both((s) => {                            // long wings, a little raised at the tips
    const w = part('', s * 0.03, 0.085, -0.08); w.rotation.z = s * 0.07;
    put(plate(flip(s, [[-0.04, -0.11], [0.56, -0.085], [0.56, 0.06], [0.24, 0.085], [-0.04, 0.1]]), 0.03, 0.02), 'body', 0, 0, 0, '', w);
    put(plate(flip(s, [[0.562, -0.085], [0.74, -0.065], [0.8, -0.02], [0.8, 0.055], [0.562, 0.085]]), 0.028, 0.045), 'accent', 0, 0.001, 0, '', w);
    const a = new THREE.Group(); a.name = s < 0 ? 'aileronL' : 'aileronR'; a.position.set(s * 0.26, 0, 0.088); a.rotation.y = s * 0.085; w.add(a); put(plate(flip(s, [[0, 0], [0.29, 0], [0.29, 0.045], [0, 0.05]]), 0.02, 0.012), 'white', 0, 0, 0, '', a);
  });
  put(plate([[0.42, 0.01], [0.6, 0.01], [0.6, 0.27], [0.53, 0.27]], 0.026, 0.02, true), 'body');
  const r = part('rudder', 0, 0, 0.605); put(plate([[0, 0.02], [0.07, 0.04], [0.085, 0.24], [0, 0.265]], 0.022, 0.02, true), 'accent', 0, 0, 0, '', r);
  put(plate([[-0.21, 0.53], [-0.17, 0.47], [0.17, 0.47], [0.21, 0.53], [0.21, 0.565], [-0.21, 0.565]], 0.024, 0.03), 'body', 0, 0.285, 0);
  const e = part('elevator', 0, 0.285, 0.57); put(plate([[-0.21, 0], [0.21, 0], [0.2, 0.06], [-0.2, 0.06]], 0.02, 0.02), 'accent', 0, 0, 0, '', e);
  wheel(0, -0.125, -0.16, 0.05, 0.035); ball(0.06, 0.45, 0.8, 1.5, 'body', 0, -0.085, -0.16); ball(0.02, 1, 1, 1.4, 'rubber', 0, -0.04, 0.56);
  return g;
}
