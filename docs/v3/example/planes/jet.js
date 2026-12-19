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
  put(tube([[0.075, -0.46], [0.1, -0.3], [0.115, 0], [0.095, 0.25], [0.05, 0.46], [0, 0.56]]), 'body'); ball(0.03, 1, 1, 1.5, 'accent', 0, 0, -0.545);
  ball(0.08, 0.85, 0.9, 2.1, 'glass', 0, 0.085, -0.2); put(new THREE.TorusGeometry(0.078, 0.02, 6, 14), 'steel', 0, 0, 0.46); put(new THREE.CircleGeometry(0.075, 16), 'rubber', 0, 0, 0.465);
  const f = part('flame', 0, 0, 0.46); put(new THREE.ConeGeometry(0.06, 0.26, 14).rotateX(Math.PI / 2), 'flame', 0, 0, 0.13, '', f); put(new THREE.ConeGeometry(0.034, 0.17, 12).rotateX(Math.PI / 2), 'cream', 0, 0, 0.1, '', f);
  both((s) => {
    put(plate(flip(s, [[0, -0.26], [0.1, -0.24], [0.4, 0.13], [0.4, 0.285], [0, 0.3]]), 0.04, 0.03), 'body', 0, -0.03, 0); put(plate(flip(s, [[0.402, 0.135], [0.5, 0.25], [0.52, 0.33], [0.47, 0.35], [0.402, 0.35]]), 0.04, 0.03), 'accent', 0, -0.03, 0);
    const a = part(s < 0 ? 'aileronL' : 'aileronR', s * 0.23, -0.03, 0.298); put(plate(flip(s, [[0, 0], [0.16, -0.008], [0.16, 0.055], [0, 0.065]]), 0.028, 0.016), 'white', 0, 0, 0, '', a);
    ball(0.055, 0.9, 1, 2.6, 'body', s * 0.115, -0.01, -0.08); put(new THREE.CircleGeometry(0.04, 14).rotateY(Math.PI), 'rubber', s * 0.115, -0.01, -0.206); put(new THREE.TorusGeometry(0.042, 0.012, 4, 12), 'white', s * 0.115, -0.01, -0.2);
    put(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 5), 'steel', s * 0.17, -0.1, 0.12); wheel(s * 0.17, -0.18, 0.12, 0.048, 0.04);
  });
  put(plate([[0.1, 0.07], [0.4, 0.06], [0.4, 0.36], [0.33, 0.36]], 0.034, 0.04, true), 'body');
  const r = part('rudder', 0, 0, 0.405); put(plate([[0, 0.12], [0.07, 0.12], [0.085, 0.33], [0, 0.355]], 0.028, 0.025, true), 'accent', 0, 0, 0, '', r);
  const e = part('elevator', 0, -0.03, 0.303); both((s) => put(plate(flip(s, [[0.1, 0], [0.222, 0], [0.222, 0.068], [0.1, 0.072]]), 0.028, 0.016), 'accent', 0, 0, 0, '', e));
  put(new THREE.CylinderGeometry(0.013, 0.013, 0.14, 5), 'steel', 0, -0.11, -0.32); wheel(0, -0.185, -0.32, 0.042, 0.035);
  return g;
}
