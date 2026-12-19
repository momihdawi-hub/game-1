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
  put(tube([[0, -0.55], [0.04, -0.53], [0.09, -0.3], [0.155, 0], [0.175, 0.2], [0.16, 0.36], [0.13, 0.42], [0, 0.425]], 15), 'body');
  put(new THREE.TorusGeometry(0.135, 0.035, 6, 16), 'accent', 0, 0, -0.41); put(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 16).rotateX(Math.PI / 2), 'rubber', 0, 0, -0.42);
  ball(0.115, 0.95, 0.95, 1.25, 'glass', 0, 0.14, -0.12); put(plate([[-0.02, 0.13], [0.3, 0.1], [0.02, 0.235]], 0.12, 0.04, true), 'body');
  const p = part('prop', 0, 0, -0.47); put(new THREE.SphereGeometry(0.05, 8, 5).scale(1, 1, 1.5), 'accent', 0, 0, 0, '', p);
  for (let i = 0; i < 3; i++) put(new THREE.SphereGeometry(0.1, 7, 4).scale(0.34, 1, 0.12).rotateY(0.5).translate(0, 0.12, 0).rotateZ(i * Math.PI * 2 / 3), 'white', 0, 0, 0, '', p);
  both((s) => {
    put(plate(flip(s, [[0, -0.2], [0.46, -0.17], [0.46, 0.055], [0, 0.07]]), 0.055, 0.03), 'body', 0, -0.03, 0); put(plate(flip(s, [[0.462, -0.17], [0.6, -0.155], [0.66, -0.1], [0.66, 0.03], [0.6, 0.085], [0.462, 0.085]]), 0.054, 0.06), 'accent', 0, -0.03, 0);
    const a = part(s < 0 ? 'aileronL' : 'aileronR', s * 0.2, -0.03, 0.068); put(plate(flip(s, [[0, 0], [0.25, -0.006], [0.25, 0.06], [0, 0.065]]), 0.034, 0.016), 'white', 0, 0, 0, '', a);
    ball(0.075, 0.6, 0.75, 1.25, 'body', s * 0.22, -0.16, -0.14); put(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 8), 'body', s * 0.22, -0.09, -0.13); wheel(s * 0.22, -0.215, -0.14, 0.07, 0.055);
  });
  const t = part('tank', 0, -0.17, 0.02); put(new THREE.CapsuleGeometry(0.085, 0.24, 3, 10).rotateX(Math.PI / 2), 'warning', 0, 0, 0, '', t); for (const z of [-0.09, 0.09]) put(new THREE.CylinderGeometry(0.092, 0.092, 0.03, 12, 1, true).rotateX(Math.PI / 2), 'white', 0, 0, z, '', t);
  put(plate([[0.28, 0.05], [0.48, 0.02], [0.48, 0.33], [0.42, 0.33]], 0.045, 0.05, true), 'body');
  const r = part('rudder', 0, 0, 0.485); put(plate([[0, 0.02], [0.085, 0.05], [0.095, 0.28], [0, 0.325]], 0.036, 0.03, true), 'accent', 0, 0, 0, '', r);
  put(plate([[-0.25, 0.39], [-0.19, 0.31], [0.19, 0.31], [0.25, 0.39], [0.25, 0.44], [-0.25, 0.44]], 0.04, 0.04), 'body', 0, 0.06, 0);
  const e = part('elevator', 0, 0.06, 0.447); both((s) => put(plate(flip(s, [[0.03, 0], [0.25, 0], [0.23, 0.08], [0.03, 0.08]]), 0.032, 0.03), 'accent', 0, 0, 0, '', e));
  wheel(0, -0.07, 0.46, 0.03, 0.03);
  return g;
}
