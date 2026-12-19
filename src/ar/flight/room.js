// A home on a map, as a flying ball meets it. Everything handed in is in METRES; heights of things count from the floor.
// The flight works in game units (1 = 10 cm, floor at 0): toGame and toMetres are the only place that converts.
// Offers what our house offers to the flight: sweep, floor, room. No three.js, no page, no tracking.
import { createCollider, cut } from '../../world/collide.js';
import { FURNITURE, DOOR, corners, wallsOf, inside, doorsFromPath } from './shape.js';

const THICK = 0.1, OPENS = 0.35;               // m; a doorway opens every wall this close to it (two rooms measured apart have two walls)
const STEP = 0.3, MOST = 1500;                 // m, points of the walked path
const SPECK = { cell: 0.1, seen: 3, r: 0.06, low: 0.15 };       // loose points: a cell seen this often is a thing
const CELL = 5, EPS = 1e-6;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), r2 = (v) => Math.round(v * 100) / 100;
const num = (v, d, a = -200, b = 200) => (Number.isFinite(v) ? clamp(v, a, b) : d), text = (v, d) => String(v || d).slice(0, 24);

const CLEAN = {
  room: (t) => ({ name: text(t.name, 'room'), x: num(t.x), z: num(t.z), w: num(t.w, 3, 0.5, 60), d: num(t.d, 3, 0.5, 60), ry: num(t.ry, 0) }),
  wall: (t) => ({ x0: num(t.x0), z0: num(t.z0), x1: num(t.x1), z1: num(t.z1), h: num(t.h, 2.4, 0.1, 10) }),
  door: (t) => ({ x: num(t.x), z: num(t.z), w: num(t.w, DOOR.w, 0.3, 10), h: num(t.h, DOOR.h, 0.5, 10), auto: !!t.auto }),
  box: (t) => {
    const f = FURNITURE[t.name] || FURNITURE.box;
    return { name: text(t.name, 'box'), x: num(t.x), y: num(t.y, 0), z: num(t.z), w: num(t.w, 0.5, 0.02, 20), h: num(t.h, f.h, 0.02, 10), d: num(t.d, f.d, 0.02, 20), ry: num(t.ry, 0), soft: t.soft ?? f.soft, land: t.land ?? f.land };
  },
};
const clean = (kind, t) => { const o = CLEAN[kind]?.(t || {}); return o && Object.values(o).every((v) => v !== undefined) ? { kind, ...o } : null; };

/** scale: game units for one metre. floor: its height in the map's world. margin: free air round everything known, m. */
export function createRoom({ scale = 10, floor = 0, ceiling = 2.4, margin = 1.3 } = {}) {
  let things = [], walked = [], trail = [], specks = new Map(), mesh = null, solid = null, version = 0;
  const changed = () => { solid = null; version++; }, of = (kind) => things.filter((t) => t.kind === kind);
  const walls = () => [...of('wall'), ...of('room').flatMap((r) => wallsOf({ ...r, h: ceiling }))];
  const toGame = (p) => ({ x: p.x * scale, y: ((p.y ?? floor) - floor) * scale, z: p.z * scale });
  const toMetres = (p) => ({ x: p.x / scale, y: p.y / scale + floor, z: p.z / scale });

  // ---------- filling it ----------

  /** kind: 'room' {name,x,z,w,d,ry}, 'wall' {x0,z0,x1,z1,h}, 'box' {name,x,y,z,w,h,d,ry,soft,land}, 'door' {x,z,w,h}. Null if it is broken. */
  function add(kind, t) { const o = clean(kind, t); if (o) { things.push(o); changed(); } return o; }
  /** Takes back the last thing the player added. Doorways found by walking stay. */
  function undo() { const i = things.findLastIndex((t) => !t.auto); if (i < 0) return null; changed(); return things.splice(i, 1)[0]; }
  /** Triangles: positions [x,y,z…] in the map's world, indices optional. Replaces the last mesh; null removes it. */
  function setMesh(positions, indices = null) { mesh = positions?.length ? { positions, indices } : null; changed(); }
  /** Loose points of the tracking. */
  function addPoints(list) {
    let fresh = false;
    for (const p of list) {
      const y = p.y - floor; if (!(y > SPECK.low && y < ceiling)) continue;
      const k = [p.x, y, p.z].map((v) => Math.floor(v / SPECK.cell)).join(), c = specks.get(k) || { n: 0 };
      Object.assign(c, { n: c.n + 1, x: p.x, y, z: p.z }); if (c.n === SPECK.seen) fresh = true;
      if (specks.size < 5000) specks.set(k, c);
    }
    if (fresh) changed();
  }
  /** The player walks here while making the map: free air, and going through a wall cuts a doorway. */
  function walk(p) {
    const last = trail.at(-1); if (last && Math.hypot(p.x - last.x, p.z - last.z) < STEP) return;
    trail = [...trail.slice(-5), { x: p.x, z: p.z }];
    for (const d of doorsFromPath(trail, walls(), of('door'))) add('door', { ...d, auto: true });
    if (walked.length < MOST && !walked.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < STEP)) { walked.push({ x: p.x, z: p.z }); changed(); }
  }

  /** Small JSON text. The mesh and loose points are left out. */
  const save = () => JSON.stringify({ v: 1, floor: r2(floor), ceiling, walked: walked.flatMap((p) => [r2(p.x), r2(p.z)]),
    things: things.map((t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, typeof v === 'number' ? (k === 'ry' ? Math.round(v * 1e3) / 1e3 : r2(v)) : v]))) });
  /** True if the text was a home. Broken text changes nothing. */
  function load(saved) {
    try {
      const d = typeof saved === 'string' ? JSON.parse(saved) : saved; if (d?.v !== 1 || !Array.isArray(d.things)) return false;
      const w = Array.isArray(d.walked) ? d.walked : [];
      things = d.things.slice(0, 500).map((t) => clean(t?.kind, t)).filter(Boolean); walked = []; trail = []; specks = new Map(); mesh = null;
      for (let i = 0; i + 1 < w.length && i < 2 * MOST; i += 2) if (Number.isFinite(w[i]) && Number.isFinite(w[i + 1])) walked.push({ x: w[i], z: w[i + 1] });
      floor = num(d.floor, 0); ceiling = num(d.ceiling, 2.4, 1.5, 10); changed(); return true;
    } catch { return false; }
  }

  // ---------- what is solid ----------

  function build() {
    if (solid) return solid;
    const S = scale, boxes = [], lines = [], doors = of('door').map((d) => ({ ...d })), T = THICK / 2, all = walls();
    for (const t of of('box')) boxes.push({ name: t.name, soft: t.soft, x: t.x * S, y: (t.y + t.h / 2) * S, z: t.z * S, w: t.w * S, h: t.h * S, d: t.d * S, ry: t.ry });
    for (const t of all) {
      const L = Math.hypot(t.x1 - t.x0, t.z1 - t.z0), ux = (t.x1 - t.x0) / (L || 1), uz = (t.z1 - t.z0) / (L || 1), open = []; if (L < 0.01) continue;
      for (const d of doors) {
        const along = (d.x - t.x0) * ux + (d.z - t.z0) * uz, off = Math.abs((d.x - t.x0) * -uz + (d.z - t.z0) * ux);
        if (off > OPENS || along < 0 || along > L) continue;
        Object.assign(d, { ux, uz }); open.push({ a: along - d.w / 2, b: along + d.w / 2, y0: 0, y1: Math.min(d.h, t.h) });
      }
      for (const [a, b, y0, y1] of cut(-T, L + T, t.h, open.sort((p, q) => p.a - q.a))) {
        const m = (a + b) / 2, x = t.x0 + ux * m, z = t.z0 + uz * m, w = b - a;
        boxes.push({ name: 'wall', x: x * S, y: (y0 + y1) / 2 * S, z: z * S, w: w * S, h: (y1 - y0) * S, d: THICK * S, ry: Math.atan2(-uz, ux) });
        if (y0 === 0) lines.push({ x0: x - ux * w / 2, z0: z - uz * w / 2, x1: x + ux * w / 2, z1: z + uz * w / 2 });
      }
    }
    const rough = [], known = [...walked, ...of('box').flatMap(corners), ...of('door')];
    for (const w of all) known.push({ x: w.x0, z: w.z0 }, { x: w.x1, z: w.z1 });
    for (const c of specks.values()) if (c.n >= SPECK.seen) { const p = { x: c.x * S, y: c.y * S, z: c.z * S }; rough.push({ name: 'thing', p: [p, p, p], r: SPECK.r * S }); known.push(c); }
    if (mesh) {
      const P = mesh.positions, I = mesh.indices, n = I ? I.length : P.length / 3;
      const at = (i) => { const p = { x: P[i * 3], y: P[i * 3 + 1], z: P[i * 3 + 2] }; known.push(p); return toGame(p); };
      for (let i = 0; i + 2 < n; i += 3) rough.push({ name: 'thing', p: [0, 1, 2].map((k) => at(I ? I[i + k] : i + k)), r: 0 });
    }
    return (solid = { ...createCollider(boxes), rough: createRough(rough), lines, doors, edge: hull(known) });
  }

  const top = () => ceiling * scale;
  /** First hit of a ball going from → to, in game units: {t, x,y,z, nx,ny,nz, depth, name} or null. */
  function sweep(from, to, radius = 0) {
    const w = build(), dy = to.y - from.y; let best = w.sweep(from, to, radius);
    const plane = (gap, move, ny, name) => {
      if (move >= -1e-12 || gap + move >= 0) return;
      const t = gap <= EPS ? 0 : gap / -move; if (best && best.t <= t) return;
      best = { t, x: from.x + (to.x - from.x) * t, y: from.y + dy * t, z: from.z + (to.z - from.z) * t, nx: 0, ny, nz: 0, depth: Math.max(0, -gap), name };
    };
    plane(from.y - radius, dy, 1, 'floor'); plane(top() - radius - from.y, -dy, -1, 'ceiling');
    return w.rough.sweep(from, to, radius, best);
  }
  /** Height of the first surface under a point. */
  function floorAt(x, y, z) {
    const w = build(), a = w.floor(x, y, z); if (!w.rough.size || y < a) return a;
    const hit = w.rough.sweep({ x, y, z }, { x, y: a, z }, 0.01, null); return hit ? Math.max(a, hit.y - 0.01) : a;
  }
  /** The surface nearest to a point, within `reach`: {d, nx,ny,nz, x,y,z, name, soft}. The nearest called `name`, if there is one. */
  function near(p, reach, name = null) {
    const w = build(), all = []; let q;
    if (p.y < reach) all.push({ d: p.y, nx: 0, ny: 1, nz: 0, name: 'floor' });
    if (top() - p.y < reach) all.push({ d: top() - p.y, nx: 0, ny: -1, nz: 0, name: 'ceiling' });
    for (const b of w.boxes) if (Math.abs(p.x - b.x) < b.ex + reach && Math.abs(p.z - b.z) < b.ez + reach && (q = toBox(b, p)).d < reach) all.push({ ...q, name: b.name, soft: b.soft });
    if ((q = w.rough.near(p, reach))) all.push(q);
    const mine = all.filter((h) => h.name === name), h = (mine.length ? mine : all).sort((a, b) => a.d - b.d)[0];
    return h ? { ...h, soft: !!h.soft, x: p.x - h.nx * h.d, y: p.y - h.ny * h.d, z: p.z - h.nz * h.d } : null;
  }
  /** Past the soft edge of the known home: {out, heading back}, else null. Nothing to hit there: the flight turns round. */
  function limit(p) {
    const e = build().edge; if (!e.length) return null;
    const x = p.x / scale, z = p.z / scale, q = toHull(e, x, z), out = (q.d - margin) * scale;
    return out > 0 ? { out, heading: Math.atan2(x - q.x, z - q.z) } : null;
  }
  /** Name of the room a point is in, 'home' where no room is marked, null past the edge. */
  function room(p) {
    const m = { x: p.x / scale, z: p.z / scale }, r = of('room').find((t) => inside(t, m));
    return r ? r.name : limit(p) ? null : 'home';
  }

  return {
    scale, toGame, toMetres, add, undo, walk, addPoints, setMesh, save, load, sweep, floor: floorAt, near, limit, room,
    /** Doorways in game units, with the direction of their wall. */
    doorways: () => (build().ways ||= solid.doors.filter((d) => d.ux !== undefined).map((d) => ({ x: d.x * scale, z: d.z * scale, w: d.w * scale, h: d.h * scale, ux: d.ux, uz: d.uz }))),
    /** For drawing, metres: wall lines with the doorways left out, doorways, rooms, and things with their corners. */
    plan: () => { const w = build(); return { walls: w.lines, doors: w.doors, rooms: of('room').map((t) => ({ name: t.name, x: t.x, z: t.z, corners: corners(t) })), boxes: of('box').map((t) => ({ name: t.name, top: t.y + t.h, corners: corners(t) })) }; },
    setFloor(y) { floor = num(y, floor); changed(); }, setCeiling(h) { ceiling = num(h, ceiling, 1.5, 10); changed(); },
    get things() { return things; }, get version() { return version; }, get ceiling() { return ceiling; },
  };
}

// ---------- shapes ----------

function toBox(b, p) {
  const px = p.x - b.x, pz = p.z - b.z, o = [px * b.k - pz * b.s, p.y - b.y, px * b.s + pz * b.k], h = [b.hx, b.hy, b.hz];
  const n = o.map((v, i) => Math.sign(v) * Math.max(0, Math.abs(v) - h[i])); let d = Math.hypot(...n);
  if (d > EPS) n.forEach((v, i) => { n[i] = v / d; });
  else { const gap = o.map((v, i) => Math.abs(v) - h[i]), i = gap.indexOf(Math.max(...gap)); d = gap[i]; n.fill(0); n[i] = o[i] < 0 ? -1 : 1; }
  return { d, nx: n[0] * b.k + n[2] * b.s, ny: n[1], nz: -n[0] * b.s + n[2] * b.k };
}

function hull(points) {
  const P = points.map((p) => [p.x, p.z]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (P.length < 3) return P;
  const half = (list) => { const o = []; for (const p of list) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; };
  const out = [...half(P), ...half(P.reverse())]; return out.length ? out : [P[0]];
}
function toHull(e, x, z) {
  let within = e.length > 2, best = { d: Infinity };
  for (let i = 0; i < e.length; i++) {
    const [ax, az] = e[i], [bx, bz] = e[(i + 1) % e.length], ux = bx - ax, uz = bz - az, t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1), 0, 1);
    if (ux * (z - az) - uz * (x - ax) < 0) within = false;
    const q = { x: ax + ux * t, z: az + uz * t }, d = Math.hypot(x - q.x, z - q.z); if (d < best.d) best = { ...q, d };
  }
  return within ? { x, z, d: 0 } : best;
}

/** The nearest point of a triangle (Ericson, Real-Time Collision Detection). */
function onTriangle(p, [a, b, c]) {
  const sub = (u, v) => [u.x - v.x, u.y - v.y, u.z - v.z], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const to = (o, e, s, f, t) => ({ x: o.x + e[0] * s + f[0] * t, y: o.y + e[1] * s + f[1] * t, z: o.z + e[2] * s + f[2] * t });
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return a;
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return b;
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return to(a, ab, d1 / (d1 - d3), ac, 0);
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return c;
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return to(a, ab, 0, ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return to(b, sub(c, b), (d4 - d3) / (d4 - d3 + d5 - d6), ac, 0);
  const n = va + vb + vc; return to(a, ab, vb / n, ac, vc / n);
}

/** Triangles and small balls, {p: 3 points, r, name}, in a grid seen from above. */
function createRough(items) {
  const grid = new Map(), cell = (v) => Math.floor(v / CELL); let turn = 0;
  for (const o of items) {
    for (const k of ['x', 'y', 'z']) { const v = o.p.map((q) => q[k]); o[`${k}0`] = Math.min(...v) - o.r; o[`${k}1`] = Math.max(...v) + o.r; }
    for (let i = cell(o.x0); i <= cell(o.x1); i++) for (let j = cell(o.z0); j <= cell(o.z1); j++) { const k = `${i},${j}`; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(o); }
  }
  function around(x0, x1, y0, y1, z0, z1) {
    const out = []; if (!items.length) return out; turn++;
    for (let i = cell(x0); i <= cell(x1); i++) for (let j = cell(z0); j <= cell(z1); j++) for (const o of grid.get(`${i},${j}`) || []) {
      if (o.seen === turn) continue; o.seen = turn;
      if (o.x0 <= x1 && o.x1 >= x0 && o.y0 <= y1 && o.y1 >= y0 && o.z0 <= z1 && o.z1 >= z0) out.push(o);
    }
    return out;
  }
  const gapTo = (o, p) => { const c = o.p[0] === o.p[1] ? o.p[0] : onTriangle(p, o.p), x = p.x - c.x, y = p.y - c.y, z = p.z - c.z, d = Math.hypot(x, y, z); return d > 1e-9 ? { d: d - o.r, nx: x / d, ny: y / d, nz: z / d } : { d: -o.r, nx: 0, ny: 1, nz: 0 }; };
  return {
    size: items.length,
    // The distance to a convex thing along a line only bends upwards, so Newton's steps never jump over the first touch.
    sweep(from, to, r, best) {
      const v = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z }, lo = (k) => Math.min(from[k], to[k]) - r, hi = (k) => Math.max(from[k], to[k]) + r;
      for (const o of around(lo('x'), hi('x'), lo('y'), hi('y'), lo('z'), hi('z'))) for (let t = 0, i = 0; i < 40; i++) {
        const p = { x: from.x + v.x * t, y: from.y + v.y * t, z: from.z + v.z * t }, q = gapTo(o, p), gap = q.d - r, closing = -(v.x * q.nx + v.y * q.ny + v.z * q.nz);
        if (closing <= 1e-12) break;
        if (gap <= EPS) { const depth = t ? 0 : Math.max(0, -gap); if (!best || t < best.t || (t === best.t && depth > best.depth)) best = { t, ...p, nx: q.nx, ny: q.ny, nz: q.nz, depth, name: o.name }; break; }
        if ((t += gap / closing) > (best ? best.t : 1)) break;
      }
      return best;
    },
    near(p, reach) {
      let best = null; for (const o of around(p.x - reach, p.x + reach, p.y - reach, p.y + reach, p.z - reach, p.z + reach)) { const q = gapTo(o, p); if (q.d < (best?.d ?? reach)) best = { ...q, name: o.name }; }
      return best;
    },
  };
}
