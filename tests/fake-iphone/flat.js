// A made-up flat, as ARKit would meet it. Metres; x east, z south, y up, floor at 0. Runs in Node and in the browser, no imports.
//   const flat = createFlat({ seed: 1, noise: 1 });
//   flat.cast({x,y,z}, {x,y,z})  → [{ point, normal, sure, id }], nearest first, like cast() of kit/xr: noisy, sometimes empty
//   flat.hit(origin, direction)  → the truth: { t, point, normal, box, plane } or null
//   flat.look(origin, direction, weight) → the tracking has looked along this ray; surfaces become `sure` after a while
//   flat.boxes, flat.rooms, flat.doors → the truth, as { name, x, y (bottom), z, w, h, d }
// `sure` hits behave like ARKit's: a ray only meets surfaces that were already found, so it can go THROUGH a table that was not.

export const CEILING = 2.6;
export const ROOMS = [{ name: 'living', x: 2, z: 2.5, w: 4, d: 5 }, { name: 'hall', x: 4.75, z: 3, w: 1.3, d: 4 }, { name: 'bedroom', x: 7.25, z: 3, w: 3.5, d: 4 }];
export const DOORS = [{ x: 4.05, z: 4.05, w: 0.9, h: 2.05 }, { x: 5.45, z: 2.45, w: 0.9, h: 2.05 }];   // both in walls that run along z
// How much there is to see on a surface, 0..1: a plain wall or glass gives the tracking almost nothing.
const SEE = { wall: 0.05, paper: 0.55, ceiling: 0.05, wood: 0.8, floor: 0.85, rug: 1, cloth: 0.65, curtain: 0.6, leaves: 0.7, glass: 0.02, screen: 0.03, white: 0.3, picture: 1 };

// name, [x0,x1], [y0,y1], [z0,z1], look, colour. Parts with the same name belong to one thing.
const P = [
  ['floor', [0, 9], [-0.1, 0], [0, 5], 'floor', 0xb98a5e], ['ceiling', [0, 9], [2.6, 2.7], [0, 5], 'ceiling', 0xf4f1ea],
  // living room: window wall north, sofa corner south-west, doorway east
  ['wall', [-0.1, 4.1], [0, 0.9], [-0.1, 0], 'wall', 0xe9e4da], ['wall', [-0.1, 4.1], [2.2, 2.6], [-0.1, 0], 'wall', 0xe9e4da], ['wall', [-0.1, 1.1], [0.9, 2.2], [-0.1, 0], 'wall', 0xe9e4da], ['wall', [2.7, 4.1], [0.9, 2.2], [-0.1, 0], 'wall', 0xe9e4da],
  ['window', [1.1, 2.7], [0.9, 2.2], [-0.08, -0.04], 'glass', 0xbfe0f5],
  ['wall', [-0.1, 0], [0, 2.6], [0, 5], 'paper', 0x9fb8a6], ['wall', [-0.1, 9.1], [0, 2.6], [5, 5.1], 'wall', 0xe9e4da],
  ['wall', [4, 4.1], [0, 2.6], [0, 3.6], 'wall', 0xe9e4da], ['wall', [4, 4.1], [0, 2.6], [4.5, 5], 'wall', 0xe9e4da], ['wall', [4, 4.1], [2.05, 2.6], [3.6, 4.5], 'wall', 0xe9e4da],
  ['rug', [1, 2.9], [0, 0.012], [2.1, 3.8], 'rug', 0xa8433c],
  ['sofa', [0.05, 2.45], [0.05, 0.45], [4.05, 4.95], 'cloth', 0x4c6a92], ['sofa', [0.05, 2.45], [0.45, 0.85], [4.73, 4.95], 'cloth', 0x46628a], ['sofa', [2.27, 2.45], [0.45, 0.62], [4.05, 4.73], 'cloth', 0x46628a],
  ['sofa', [0.05, 0.95], [0.05, 0.45], [2.85, 4.05], 'cloth', 0x4c6a92], ['sofa', [0.05, 0.27], [0.45, 0.85], [2.85, 4.73], 'cloth', 0x46628a],
  ['armchair', [0.3, 1.1], [0.08, 0.43], [0.7, 1.5], 'cloth', 0xd09a3c], ['armchair', [0.3, 0.5], [0.43, 0.9], [0.7, 1.5], 'cloth', 0xc28d33], ['armchair', [0.5, 1.1], [0.43, 0.6], [0.7, 0.84], 'cloth', 0xc28d33], ['armchair', [0.5, 1.1], [0.43, 0.6], [1.36, 1.5], 'cloth', 0xc28d33],
  ['coffee table', [1.4, 2.4], [0.37, 0.42], [2.6, 3.2], 'wood', 0x8a5a34], ...legs('coffee table', 1.4, 2.4, 2.6, 3.2, 0.37),
  ['tv unit', [3.55, 4], [0, 0.5], [1.8, 3.4], 'wood', 0xd9c7a8], ['tv', [3.74, 3.79], [0.56, 1.3], [1.95, 3.25], 'screen', 0x0c0d11], ['tv', [3.7, 3.84], [0.5, 0.56], [2.4, 2.8], 'screen', 0x22242a],
  ['plant', [3.35, 3.65], [0, 0.32], [0.35, 0.65], 'white', 0xd8d3c8], ['plant', [3.47, 3.53], [0.32, 0.8], [0.47, 0.53], 'wood', 0x6b4a2c], ['plant', [3.25, 3.75], [0.75, 1.15], [0.28, 0.7], 'leaves', 0x3f7d46], ['plant', [3.33, 3.62], [1.15, 1.5], [0.38, 0.66], 'leaves', 0x4b8f52],
  ['curtain', [0.6, 1.15], [0.04, 2.4], [0.03, 0.13], 'curtain', 0xc9a27c], ['curtain', [2.65, 3.15], [0.04, 2.4], [0.03, 0.13], 'curtain', 0xc9a27c],
  ['picture', [0, 0.03], [1.25, 1.95], [2.5, 3.5], 'picture', 0xe0b64a], ['picture', [3.97, 4], [1.5, 1.9], [0.9, 1.5], 'picture', 0x5a86c4],
  // hall
  ['wall', [4.1, 5.5], [0, 2.6], [0.9, 1], 'wall', 0xe9e4da], ['wall', [5.4, 5.5], [0, 2.6], [1, 2], 'wall', 0xe9e4da], ['wall', [5.4, 5.5], [0, 2.6], [2.9, 5], 'wall', 0xe9e4da], ['wall', [5.4, 5.5], [2.05, 2.6], [2, 2.9], 'wall', 0xe9e4da],
  ['shoe cabinet', [5.1, 5.4], [0, 0.9], [3.7, 4.8], 'wood', 0xb7855a], ['picture', [4.5, 5], [1.3, 1.9], [4.97, 5], 'picture', 0xc4574a],
  // bedroom
  ['wall', [5.5, 9.1], [0, 2.6], [0.9, 1], 'wall', 0xe9e4da], ['wall', [9, 9.1], [0, 2.6], [0.9, 5], 'paper', 0xa9a3c4],
  ['bed', [6.9, 8.95], [0.15, 0.52], [2.2, 3.8], 'cloth', 0xdfe3ea], ['bed', [8.92, 9], [0, 1.05], [2.1, 3.9], 'wood', 0x7c5433], ['bed', [8.45, 8.9], [0.52, 0.66], [2.35, 3.65], 'cloth', 0xf3efe6],
  ['wardrobe', [5.6, 7.4], [0, 2.1], [4.4, 5], 'wood', 0xcdb592],
  ['desk', [7.2, 8.4], [0.7, 0.74], [1.03, 1.63], 'wood', 0x9a6b42], ...legs('desk', 7.2, 8.4, 1.03, 1.63, 0.7), ['nightstand', [8.55, 8.98], [0, 0.48], [4.0, 4.4], 'wood', 0x7c5433],
];
function legs(name, x0, x1, z0, z1, h) { return [[x0, z0], [x1 - 0.05, z0], [x0, z1 - 0.05], [x1 - 0.05, z1 - 0.05]].map(([x, z]) => [name, [x, x + 0.05], [0, h], [z, z + 0.05], 'wood', 0x6f4a2b]); }

export const PARTS = P.map(([name, x, y, z, look, color]) => ({ name, lo: [x[0], y[0], z[0]], hi: [x[1], y[1], z[1]], look, color, see: SEE[look] }));

/** Repeatable random numbers. */
export function random(seed = 1) {
  let s = seed >>> 0; const next = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  next.bell = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(6.283185 * next()); return next;
}

const CELL = 0.1, REACH = 0.3, SMALL = 0.28;        // m: size of a looked-at cell, how far a found surface grows past it, and the smallest side ARKit calls a plane
const FOUND = { cells: 12, sum: 110 };              // a surface is found after this much looking
const AX = ['x', 'y', 'z'], arr = (p) => (Array.isArray(p) ? p : [p.x, p.y, p.z]), obj = (a) => ({ x: a[0], y: a[1], z: a[2] });
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };

export function createFlat({ seed = 1, noise = 1, learn = true, sure = false } = {}) {
  const rnd = random(seed), planes = new Map();

  /** The first real surface along a ray. */
  function hit(origin, direction, far = 12) {
    const o = arr(origin), d = unit(arr(direction)); let best = null, t = far;
    for (const b of PARTS) {
      let near = 0, out = t, axis = -1, sign = 0;
      for (let i = 0; i < 3 && near <= out; i++) {
        if (Math.abs(d[i]) < 1e-9) { if (o[i] < b.lo[i] || o[i] > b.hi[i]) near = Infinity; continue; }
        const s = d[i] > 0 ? -1 : 1, a = ((s < 0 ? b.lo[i] : b.hi[i]) - o[i]) / d[i], c = ((s < 0 ? b.hi[i] : b.lo[i]) - o[i]) / d[i];
        if (a > near) { near = a; axis = i; sign = s; } out = Math.min(out, c);
      }
      if (axis >= 0 && near <= out && near < t) { t = near; best = { b, axis, sign }; }
    }
    if (!best) return null;
    const p = o.map((v, i) => v + d[i] * t), n = [0, 0, 0]; n[best.axis] = best.sign;
    return { t, point: obj(p), normal: obj(n), box: best.b, plane: `${best.b.name}:${AX[best.axis]}${best.sign > 0 ? '+' : '-'}${p[best.axis].toFixed(2)}`, p, n, axis: best.axis, sign: best.sign, slant: Math.abs(d[best.axis]) };
  }

  const key = (u, v) => Math.floor(u / CELL) * 1000 + Math.floor(v / CELL);
  function look(origin, direction, weight = 1) {
    const h = hit(origin, direction, 5); if (!h) return null;
    const [i, j] = [0, 1, 2].filter((k) => k !== h.axis); let q = planes.get(h.plane);
    if (!q) planes.set(h.plane, (q = { id: uuid(rnd), at: h.p[h.axis], axis: h.axis, sign: h.sign, i, j, cells: new Map(), sum: 0, off: rnd.bell() * 0.006, tilt: [rnd.bell() * 0.008, rnd.bell() * 0.008], lo: [99, 99], hi: [-99, -99], found: false }));
    const k = key(h.p[i], h.p[j]); q.cells.set(k, (q.cells.get(k) || 0) + 1); q.sum += weight * h.box.see * Math.min(1, 2.2 / Math.max(0.5, h.t)) * Math.min(1, h.slant * 2);
    q.lo = [Math.min(q.lo[0], h.p[i]), Math.min(q.lo[1], h.p[j])]; q.hi = [Math.max(q.hi[0], h.p[i]), Math.max(q.hi[1], h.p[j])];
    if (!q.found && q.cells.size >= FOUND.cells && q.sum >= FOUND.sum && q.hi[0] - q.lo[0] >= SMALL && q.hi[1] - q.lo[1] >= SMALL) q.found = true;
    return h;
  }
  const covers = (q, u, v) => {
    if (u < q.lo[0] - REACH / 3 || u > q.hi[0] + REACH / 3 || v < q.lo[1] - REACH / 3 || v > q.hi[1] + REACH / 3) return false;
    const r = Math.round(REACH / CELL); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (q.cells.has(key(u + a * CELL, v + b * CELL))) return true; return false;
  };

  /** What the phone answers. Found surfaces first (all that the ray meets); only without any, one guess. */
  function cast(origin, direction) {
    const o = arr(origin), d = unit(arr(direction)), out = [];
    const h = learn ? look(o, d, 6) : hit(o, d, 8);
    for (const q of planes.values()) {
      if (!q.found && !sure) continue;
      const t = (q.at + q.off * noise - o[q.axis]) / d[q.axis]; if (!(t > 0.05 && t < 12)) continue;
      const u = o[q.i] + d[q.i] * t, v = o[q.j] + d[q.j] * t; if (!covers(q, u, v)) continue;
      const tilt = noise * (q.tilt[0] * (u - (q.lo[0] + q.hi[0]) / 2) + q.tilt[1] * (v - (q.lo[1] + q.hi[1]) / 2)), s = t + (tilt + noise * rnd.bell() * 0.001) / d[q.axis];
      const n = [0, 0, 0]; n[q.axis] = q.sign; n[q.i] = -q.tilt[0] * noise * q.sign; n[q.j] = -q.tilt[1] * noise * q.sign;
      out.push({ t: s, point: obj(o.map((c, k) => c + d[k] * s)), normal: obj(unit(n)), sure: true, id: q.id });
    }
    if (!out.length && h) {
      if (rnd() > Math.min(0.97, h.box.see * 1.6) * (h.t > 4 ? 0.5 : 1)) return [];
      let t = h.t + noise * rnd.bell() * (0.004 + 0.006 * h.t * h.t); if (rnd() < 0.03 * noise) t *= 0.85 + rnd() * 0.3;         // now and then plainly wrong
      const bend = noise * (0.04 + 0.04 * h.t), n = unit(h.n.map((c) => c + rnd.bell() * bend));
      out.push({ t, point: obj(o.map((c, k) => c + d[k] * Math.max(0.1, t))), normal: obj(n), sure: false, id: null });
    }
    return out.sort((a, b) => a.t - b.t).map(({ t, ...rest }) => rest);
  }

  const solid = (b) => ({ name: b.name, x: (b.lo[0] + b.hi[0]) / 2, y: b.lo[1], z: (b.lo[2] + b.hi[2]) / 2, w: b.hi[0] - b.lo[0], h: b.hi[1] - b.lo[1], d: b.hi[2] - b.lo[2] });
  return { hit, look, cast, planes, rooms: ROOMS, doors: DOORS, ceiling: CEILING, boxes: PARTS.map(solid), get found() { return [...planes].filter(([, q]) => q.found).map(([name]) => name); } };
}
function uuid(r) { const h = (n) => Array.from({ length: n }, () => Math.floor(r() * 16).toString(16).toUpperCase()).join(''); return `${h(8)}-${h(4)}-4${h(3)}-A${h(3)}-${h(12)}`; }
