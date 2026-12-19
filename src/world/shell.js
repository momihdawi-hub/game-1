// The house itself: walls with openings, frames, skirting, windows, floors, the outside, the sky.
import { ROOMS, DOORS, CEILING as H } from './house.js';
import { rect, cut, WALL } from './collide.js';

const TRIM = '#FFFBF2', SILL = '#FFF1D6', ROOF = ['#F08A63', '#E87852'], SHUTTER = '#8CC7A8', PLINTH = '#F3D9AE', HEDGE = ['#7FC46A', '#93D077', '#6FB562'];
export const TILE = { floor: 20, wall: H, ground: 24 };      // how many units one picture covers

// Windows: the side of the room, the middle along that wall in house coordinates, width and heights.
const WINDOWS = {
  living: [['west', -12], ['west', 14], ['north', -22], ['north', 4], ['south', -23], ['south', 23]],
  hall: [['south', 45, 9]],
  kitchen: [['east', -14], ['east', 10], ['north', 90]],
  bedroom: [['west', -66], ['west', -44], ['east', -66], ['east', -44], ['north', 45]],
  garden: [['north', -23], ['north', 23], ['north', 45, 9]],
};

/** The inside faces of a room's walls. `p(t, y, s)`: t along the wall, s into the room. Order t so that (t, y) faces the room. */
export function sides(id) {
  const r = rect(id), all = {
    west: { axis: 'x', at: r.x0, a: r.z0, b: r.z1, p: (t, y, s) => [r.x0 + s, y, t], turn: true }, east: { axis: 'x', at: r.x1, a: r.z0, b: r.z1, p: (t, y, s) => [r.x1 - s, y, t] },
    north: { axis: 'z', at: r.z0, a: r.x0, b: r.x1, p: (t, y, s) => [t, y, r.z0 + s] }, south: { axis: 'z', at: r.z1, a: r.x0, b: r.x1, p: (t, y, s) => [t, y, r.z1 - s], turn: true },
  };
  for (const s of Object.values(all)) s.doors = Object.entries(DOORS).filter(([n, d]) => n.split('-').includes(id) && d.axis === s.axis && d[d.axis] === s.at).map(([, d]) => { const m = d.axis === 'x' ? d.z : d.x; return { a: m - d.w / 2, b: m + d.w / 2, y0: d.y0, y1: d.y1 }; }).sort((p, q) => p.a - q.a);
  return all;
}
const boxOn = (brush, key, side, t0, t1, y0, y1, s0, s1, c) => { const a = side.p(t0, y0, s0), b = side.p(t1, y1, s1); brush.box(key, a[0], b[0], y0, y1, a[2], b[2], c); };
// West and south run the other way round when seen from inside.
const faceOn = (brush, key, side, t0, t1, y0, y1, s, c, uv) => { const flip = side.axis === 'x' ? !side.turn : side.turn, q = flip ? [t1, t0] : [t0, t1]; brush.face(key, [side.p(q[0], y0, s), side.p(q[1], y0, s), side.p(q[1], y1, s), side.p(q[0], y1, s)], c, uv && uv(q[0], q[1])); };

function windowOn(brush, side, t, w, y0, y1, outside) {
  const a = t - w / 2, b = t + w / 2, s = WALL, m = (y0 + y1) / 2, f = 0.7, top = outside ? '#7CC4EE' : '#A9DDFB', low = outside ? '#CDEEFF' : '#FFF8DC', hill = y0 + (y1 - y0) * 0.26;
  const glass = (u0, u1, v0, v1, c0, c1) => { const n = outside ? c0 : c0; faceOn(brush, 'glow', side, u0, u1, v0, v1, s + 0.05, [n, n, c1, c1]); };
  if (outside) glass(a, b, y0, y1, low, top); else { glass(a, b, y0, hill, '#8FD36F', '#B9E58E'); glass(a, b, hill, y1, low, top); }
  for (const u of [a - f, b]) boxOn(brush, 'paint', side, u, u + f, y0 - f, y1 + f, 0, s + 0.4, TRIM);
  boxOn(brush, 'paint', side, a, b, y1, y1 + f, 0, s + 0.4, TRIM); boxOn(brush, 'paint', side, a - 1.2, b + 1.2, y0 - f, y0, 0, s + 1, SILL);
  boxOn(brush, 'paint', side, t - 0.2, t + 0.2, y0, y1, 0, s + 0.25, TRIM); boxOn(brush, 'paint', side, a, b, m - 0.2, m + 0.2, 0, s + 0.25, TRIM);
  if (outside) for (const u of [a - f - w * 0.28, b + f]) { boxOn(brush, 'paint', side, u, u + w * 0.28, y0 - f, y1 + f, 0, s + 0.3, SHUTTER); for (let y = y0 + 0.6; y < y1; y += 1.6) boxOn(brush, 'paint', side, u + 0.4, u + w * 0.28 - 0.4, y, y + 0.7, 0, s + 0.45, '#A5D8BE'); }
}

/** Draws a room's shell into the brush. `free(side, t0, t1, y0, y1)` says whether a window would be seen there. */
export function drawRoom(brush, id, free = () => true) {
  const R = ROOMS[id], r = rect(id), out = R.open, i = WALL, on = out ? { north: sides(id).north } : sides(id);
  const ground = (key, y, up, size) => { const q = [[r.x0, r.z1], [r.x1, r.z1], [r.x1, r.z0], [r.x0, r.z0]]; if (!up) q.reverse(); brush.face(key, q.map(([x, z]) => [x, y, z]), null, q.map(([x, z]) => [x / size, -z / size])); };
  ground('floor', 0, true, out ? TILE.ground : TILE.floor); if (!out) ground('ceiling', H, false, TILE.wall);
  for (const [name, s] of Object.entries(on)) {
    for (const [a, b, y0, y1] of cut(s.a + (out ? 0 : i), s.b - (out ? 0 : i), H, s.doors)) {
      faceOn(brush, 'wall', s, a, b, y0, y1, i, null, (p, q) => { const g = p < q ? 1 : -1; return [[g * p, y0], [g * q, y0], [g * q, y1], [g * p, y1]].map((c) => [c[0] / TILE.wall, c[1] / TILE.wall]); });
      if (y0 === 0 && !s.doors.some((d) => d.a === a)) { const hang = s.doors.some((d) => d.b === a) ? 0.8 : 0, end = s.doors.some((d) => d.a === b) ? 0.8 : 0; boxOn(brush, 'paint', s, a + hang, b - end, 0, out ? 2 : 1.3, i, i + 0.25, out ? PLINTH : TRIM); }
    }
    if (!out) boxOn(brush, 'paint', s, s.a, s.b, H - 0.8, H, i, i + 0.5, TRIM);
    for (const d of s.doors) {           // each room draws its half of the frame
      for (const u of [d.a - 0.8, d.b]) boxOn(brush, 'paint', s, u, u + 0.8, Math.max(0, d.y0 - 0.8), d.y1 + 0.8, 0, i + 0.35, TRIM);
      boxOn(brush, 'paint', s, d.a, d.b, d.y1, d.y1 + 0.8, 0, i + 0.35, TRIM);
      if (d.y0 > 0) boxOn(brush, 'paint', s, d.a - 1.4, d.b + 1.4, d.y0 - 0.8, d.y0, 0, i + 0.9, SILL);
    }
    for (const [side, t, w = 13] of WINDOWS[id]) if (side === name && free(s, t - w / 2, t + w / 2, 10, 20)) windowOn(brush, s, t, w, 10, 20, out);
  }
  if (out) drawOutside(brush, r);
}

function drawOutside(brush, g) {
  // Roof: eaves, gutter and two slopes of soft stripes, seen from the garden.
  brush.box('paint', g.x0 - 2, g.x1 + 2, H, H + 1, g.z0 - 1, g.z0 + 2, TRIM);
  const n = 12, z = (k) => g.z0 + 2.4 - 32.4 * k / n, y = (k) => H + 1 + 15 * k / n;
  for (let k = 0; k < n; k++) { brush.face('paint', [[g.x0 - 3, y(k), z(k)], [g.x1 + 3, y(k), z(k)], [g.x1 + 3, y(k + 1), z(k + 1)], [g.x0 - 3, y(k + 1), z(k + 1)]], ROOF[k % 2]); brush.box('paint', g.x0 - 3, g.x1 + 3, y(k) - 0.35, y(k) + 0.1, z(k) - 0.4, z(k) + 0.3, ROOF[1]); }
  for (const x of [-18, 62]) { brush.box('paint', x - 3, x + 3, 30, 46, 10, 16, '#FFE6C4'); brush.box('paint', x - 3.6, x + 3.6, 46, 47.4, 9.4, 16.6, TRIM); }
  // Picket fence.
  const post = (x, z, flat) => { const [w, d] = flat ? [0.9, 0.2] : [0.2, 0.9]; brush.box('paint', x - w, x + w, 0.4, 7, z - d, z + d, TRIM); };
  for (let x = g.x0 + 1.5; x < g.x1; x += 3) post(x, g.z1, true);
  for (let z = g.z0 + 2.5; z < g.z1; z += 3) { post(g.x0, z); post(g.x1, z); }
  for (const h of [2, 5]) { brush.box('paint', g.x0, g.x1, h, h + 0.8, g.z1 + 0.2, g.z1 + 0.6, SILL); for (const s of [g.x0 - 0.6, g.x1 + 0.2]) brush.box('paint', s, s + 0.4, h, h + 0.8, g.z0, g.z1, SILL); }
}

/** What lies beyond the fence: meadow, round bushes, hills, clouds. Nobody can fly there. */
export function drawBeyond(THREE, brush) {
  const g = rect('garden'), blob = new THREE.IcosahedronGeometry(1, 2), m = new THREE.Matrix4(), q = new THREE.Quaternion(), put = (key, x, y, z, w, h, d, c) => brush.add(key, blob, m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(w, h, d)), c);
  const far = 420, mx = (g.x0 + g.x1) / 2; brush.face('far', [[mx - far, -0.3, 30 + far], [mx + far, -0.3, 30 + far], [mx + far, -0.3, g.z0 - 60], [mx - far, -0.3, g.z0 - 60]], '#A5D97C');
  let k = 0; const spin = (n) => ((Math.sin(++k * 12.9898) * 43758.5453) % 1 + 1) % 1 * n;       // the same garden every time
  for (let x = g.x0 - 8; x < g.x1 + 12; x += 13) put('far', x, 2, g.z1 + 9 + spin(5), 8 + spin(4), 8 + spin(6), 7, HEDGE[k % 3]);
  for (let z = g.z0 - 6; z < g.z1 + 8; z += 13) { put('far', g.x0 - 10 - spin(4), 2, z, 7, 8 + spin(6), 8 + spin(4), HEDGE[k % 3]); put('far', g.x1 + 10 + spin(4), 2, z, 7, 8 + spin(6), 8 + spin(4), HEDGE[k % 3]); }
  for (const [x, z, w, h] of [[-150, 180, 110, 34], [20, 290, 140, 46], [170, 230, 120, 38], [-220, 70, 90, 30], [290, 90, 100, 34]]) put('far', x, -6, z, w, h, w * 0.5, HEDGE[(k += 1) % 2]);
  for (const [x, y, z, s] of [[-120, 92, 210, 13], [10, 110, 270, 17], [130, 88, 220, 12], [-210, 100, 60, 14], [270, 104, 70, 15]]) for (const [a, b, w] of [[0, 0, 1], [-1.1, -0.25, 0.7], [1.1, -0.2, 0.75], [0.4, 0.35, 0.8]]) put('far', x + a * s, y + b * s, z, w * s * 1.2, w * s * 0.75, w * s * 0.8, '#FFFFFF');
  blob.dispose();
}

/** A sky that is always behind everything and never too far for the camera. */
export function drawSky(THREE, picture = null) {
  const geo = new THREE.SphereGeometry(40, 24, 12), p = geo.attributes.position, c = [], k = new THREE.Color(), low = new THREE.Color('#FFF3D6'), mid = new THREE.Color('#BDE6FB'), top = new THREE.Color('#63B4EE');
  for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 40; k.copy(h < 0.25 ? low : mid).lerp(h < 0.25 ? mid : top, h < 0.25 ? Math.max(0, h) * 4 : (h - 0.25) / 0.75); c.push(k.r, k.g, k.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  const sky = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: !picture, map: picture, depthWrite: false, depthTest: false, fog: false, toneMapped: false }));
  sky.name = 'sky'; sky.renderOrder = -100; sky.frustumCulled = false; return sky;
}

/** A runway in one piece, so nothing can flicker: every patch has its own colour and no two overlap. */
export function drawRunway(brush, q, y, colours) {
  const W = q.width / 2, L = q.length / 2, s = Math.sin(q.heading), k = Math.cos(q.heading), P = (u, v, h = 0) => [q.x + u * k - v * s, y + h, q.z - u * s - v * k];    // v runs forward
  const e = 0.28, stripe = [], bars = Math.max(2, Math.round((W - e - 0.5) / 0.62)), dash = [];
  for (let i = 0; i < bars; i++) for (const g of [-1, 1]) { const u = 0.45 + i * 0.62; if (u + 0.32 < W - e) stripe.push(g > 0 ? [u, u + 0.32] : [-u - 0.32, -u]); }
  for (let v = -L + 4; v < L - 3.4; v += 2.4) dash.push([v, v + 1.3]);
  const us = [...new Set([-W, -W + e, W - e, W, -0.14, 0.14, ...stripe.flat()])].sort((a, b) => a - b), vs = [...new Set([-L, -L + e, -L + 0.8, -L + 2.8, L - 2.8, L - 0.8, L - e, L, ...dash.flat()])].sort((a, b) => a - b);
  const among = (list, x) => list.some(([a, b]) => x > a && x < b), look = (u, v) => Math.abs(u) > W - e || Math.abs(v) > L - e ? colours.edge : (Math.abs(v) > L - 2.8 && Math.abs(v) < L - 0.8 && among(stripe, u)) || (Math.abs(u) < 0.14 && among(dash, v)) ? '#FFFFFF' : colours.strip;
  for (let j = 1; j < vs.length; j++) for (let i = 1, from = 0; i < us.length; i++) {        // neighbours of one colour become one patch
    const c = look((us[i - 1] + us[i]) / 2, (vs[j - 1] + vs[j]) / 2); if (i + 1 < us.length && look((us[i] + us[i + 1]) / 2, (vs[j - 1] + vs[j]) / 2) === c) continue;
    brush.face('strip', [P(us[from], vs[j - 1]), P(us[i], vs[j - 1]), P(us[i], vs[j]), P(us[from], vs[j])], c); from = i;
  }
  const lamp = (u, v, c, b = 0.16, h = 0.3) => { const t = P(u, v, h), r = [P(u - b, v - b), P(u + b, v - b), P(u + b, v + b), P(u - b, v + b)]; for (let i = 0; i < 4; i++) brush.face('glow', [r[i], r[(i + 1) % 4], t], c); };
  const n = Math.round(q.length / 3); for (let i = 1; i < n; i++) for (const g of [-1, 1]) lamp(g * (W - 0.14), -L + q.length * i / n, '#FFF6B8');
  for (let i = 0; i <= 4; i++) { lamp(-W + 0.2 + (q.width - 0.4) * i / 4, -L + 0.14, colours.start); lamp(-W + 0.2 + (q.width - 0.4) * i / 4, L - 0.14, colours.end); }
}
