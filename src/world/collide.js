// What a flying ball can hit. Boxes turned about y, in a grid seen from above. No three.js.
import { ROOMS, DOORS, CEILING } from './house.js';

export const WALL = 0.5;                 // half the thickness of a wall
export const TOP = 40;                   // how high you may fly in the garden
const CELL = 5, SKIN = 1e-9;
const names = Object.keys(ROOMS), closed = names.filter((n) => !ROOMS[n].open);

export const rect = (id) => { const r = ROOMS[id]; return { x0: r.x - r.w / 2, x1: r.x + r.w / 2, z0: r.z - r.d / 2, z1: r.z + r.d / 2 }; };
export function roomAt(p) {
  for (const id of names) { const r = rect(id); if (p.x >= r.x0 && p.x <= r.x1 && p.z >= r.z0 && p.z <= r.z1) return id; }
  return null;
}

/** Every wall of the house once: `axis` is across the wall, `at` its middle, a..b along it, with its openings. */
export function wallLines() {
  const lines = new Map();
  for (const id of closed) {
    const r = rect(id);
    for (const [axis, at, a, b] of [['x', r.x0, r.z0, r.z1], ['x', r.x1, r.z0, r.z1], ['z', r.z0, r.x0, r.x1], ['z', r.z1, r.x0, r.x1]]) {
      const k = axis + at; if (!lines.has(k)) lines.set(k, { axis, at, spans: [] }); lines.get(k).spans.push([a, b]);
    }
  }
  return [...lines.values()].flatMap(({ axis, at, spans }) => {
    const out = []; spans.sort((p, q) => p[0] - q[0]);
    for (const [a, b] of spans) { const l = out.at(-1); if (l && a <= l.b) l.b = Math.max(l.b, b); else out.push({ axis, at, a, b }); }
    for (const l of out) l.doors = Object.values(DOORS).filter((d) => d.axis === axis && d[axis] === at).map((d) => { const m = axis === 'x' ? d.z : d.x; return { a: m - d.w / 2, b: m + d.w / 2, y0: d.y0, y1: d.y1 }; }).filter((d) => d.a >= l.a && d.b <= l.b).sort((p, q) => p.a - q.a);
    return out;
  });
}

/** The pieces left of a wall from a to b and 0 to h when its openings are cut out: [a, b, y0, y1]. */
export function cut(a, b, h, doors) {
  const out = []; let at = a;
  for (const d of doors) { out.push([at, d.a, 0, h]); if (d.y0 > 0) out.push([d.a, d.b, 0, d.y0]); if (d.y1 < h) out.push([d.a, d.b, d.y1, h]); at = d.b; }
  out.push([at, b, 0, h]); return out.filter((p) => p[1] - p[0] > 1e-6);
}

const box = (name, x0, x1, y0, y1, z0, z1) => ({ name, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, w: x1 - x0, h: y1 - y0, d: z1 - z0, ry: 0 });

export function shellBoxes() {
  const out = [], g = rect('garden');
  for (const l of wallLines()) for (const [a, b, y0, y1] of cut(l.a - WALL, l.b + WALL, CEILING, l.doors))
    out.push(l.axis === 'x' ? box('wall', l.at - WALL, l.at + WALL, y0, y1, a, b) : box('wall', a, b, y0, y1, l.at - WALL, l.at + WALL));
  for (const id of names) { const r = rect(id); out.push(box(ROOMS[id].open ? 'ground' : 'floor', r.x0, r.x1, -4, 0, r.z0, r.z1)); if (!ROOMS[id].open) out.push(box('ceiling', r.x0, r.x1, CEILING, CEILING + 4, r.z0, r.z1)); }
  // The soft edge of the garden: you cannot see it above the fence, and it goes over the roof too.
  out.push(box('edge', g.x0 - WALL, g.x0 + WALL, 0, TOP, g.z0, g.z1), box('edge', g.x1 - WALL, g.x1 + WALL, 0, TOP, g.z0, g.z1), box('edge', g.x0, g.x1, 0, TOP, g.z1 - WALL, g.z1 + WALL),
    box('edge', g.x0, g.x1, CEILING, TOP, g.z0 - WALL, g.z0 + WALL), box('edge', g.x0, g.x1, TOP, TOP + 4, g.z0, g.z1));
  return out;
}

/** The colliders of a room's items in house coordinates. Broken or unknown models are skipped. */
export function itemBoxes(id, room, models) {
  const R = ROOMS[id], out = [];
  for (const i of room?.items || []) {
    const a = (i.ry || 0) * Math.PI / 180, s = Math.sin(a), k = Math.cos(a);
    for (const c of models[i.model]?.colliders || []) out.push({ name: i.model, x: R.x + i.x + c.x * k + c.z * s, y: i.y + c.y, z: R.z + i.z - c.x * s + c.z * k, w: c.w, h: c.h, d: c.d, ry: a });
  }
  return out;
}

export function createCollider(boxes) {
  const B = boxes.map((b) => {
    const s = Math.sin(b.ry || 0), k = Math.cos(b.ry || 0), hx = b.w / 2, hy = b.h / 2, hz = b.d / 2;
    return { ...b, s, k, hx, hy, hz, ex: Math.abs(hx * k) + Math.abs(hz * s), ez: Math.abs(hx * s) + Math.abs(hz * k), seen: 0 };
  });
  const X0 = Math.min(0, ...B.map((b) => b.x - b.ex)), Z0 = Math.min(0, ...B.map((b) => b.z - b.ez));
  const NX = Math.ceil((Math.max(1, ...B.map((b) => b.x + b.ex)) - X0) / CELL), NZ = Math.ceil((Math.max(1, ...B.map((b) => b.z + b.ez)) - Z0) / CELL);
  const cx = (x) => Math.max(0, Math.min(NX - 1, Math.floor((x - X0) / CELL))), cz = (z) => Math.max(0, Math.min(NZ - 1, Math.floor((z - Z0) / CELL)));
  const grid = Array.from({ length: NX * NZ }, () => []); let turn = 0;
  for (const b of B) for (let j = cz(b.z - b.ez); j <= cz(b.z + b.ez); j++) for (let i = cx(b.x - b.ex); i <= cx(b.x + b.ex); i++) grid[j * NX + i].push(b);

  // One ball against one box, in the box's own directions. The squared distance to a box along a line
  // is a chain of parabolas, so this is exact on faces, edges and corners. Result goes into `T`, `N`, `DEPTH`.
  const o = [0, 0, 0], v = [0, 0, 0], h = [0, 0, 0], N = [0, 0, 0]; let T = 0, DEPTH = 0;
  const normal = (t) => {                // fills N and returns the distance from the box at time t
    let q = 0; for (let i = 0; i < 3; i++) { const p = o[i] + v[i] * t, e = Math.abs(p) - h[i]; N[i] = e > 0 ? Math.sign(p) * e : 0; q += N[i] * N[i]; }
    if (q > 1e-20) { q = Math.sqrt(q); N[0] /= q; N[1] /= q; N[2] /= q; return q; }
    let a = 0, e = -Infinity; for (let i = 0; i < 3; i++) { const d = Math.abs(o[i] + v[i] * t) - h[i]; if (d > e) { e = d; a = i; } }
    N[0] = N[1] = N[2] = 0; N[a] = o[a] + v[a] * t < 0 ? -1 : 1; return e;
  };
  function test(b, from, dx, dy, dz, r, best) {
    const px = from.x - b.x, pz = from.z - b.z;
    o[0] = px * b.k - pz * b.s; o[1] = from.y - b.y; o[2] = px * b.s + pz * b.k;
    v[0] = dx * b.k - dz * b.s; v[1] = dy; v[2] = dx * b.s + dz * b.k; h[0] = b.hx; h[1] = b.hy; h[2] = b.hz;
    let t0 = 0, t1 = best;               // first against the box grown by the radius
    for (let i = 0; i < 3; i++) {
      const e = h[i] + r;
      if (Math.abs(v[i]) < 1e-12) { if (Math.abs(o[i]) > e) return false; continue; }
      const a = (-e - o[i]) / v[i], c = (e - o[i]) / v[i]; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
      if (t0 > t1) return false;
    }
    if (t0 === 0) {
      const d = normal(0);
      if (d <= r + SKIN) {               // touching: moving off or along it is free, or a ball would freeze on the wall
        if ((dx || dy || dz) && v[0] * N[0] + v[1] * N[1] + v[2] * N[2] > -1e-12) return false;
        T = 0; DEPTH = Math.max(0, r - d); return true;
      }
    }
    for (let n = 0, t = t0; n < 7 && t <= t1; n++) {
      let next = t1; for (let i = 0; i < 3; i++) if (Math.abs(v[i]) > 1e-12) for (const e of [-h[i], h[i]]) { const c = (e - o[i]) / v[i]; if (c > t + 1e-12 && c < next) next = c; }
      const m = (t + next) / 2; let A = 0, H = 0, C = -r * r;
      for (let i = 0; i < 3; i++) { const p = o[i] + v[i] * m; if (Math.abs(p) > h[i]) { const c = o[i] - Math.sign(p) * h[i]; A += v[i] * v[i]; H += v[i] * c; C += c * c; } }
      let hit = -1; if ((A * t + 2 * H) * t + C <= 0) hit = t;
      else { const q = H * H - A * C; if (A > 0 && q >= 0) { const c = (-H - Math.sqrt(q)) / A; if (c >= t - 1e-9 && c <= next + 1e-9 && A * t + H < 0) hit = Math.min(Math.max(c, t), next); } }
      if (hit >= 0) { normal(hit); T = hit; DEPTH = 0; return true; }
      if (next >= t1) return false; t = next;
    }
    return false;
  }

  /** First hit of a ball going from → to. Starting inside something gives t 0, the way out and `depth`; a ball already leaving is free. */
  function sweep(from, to, radius = 0) {
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, r = Math.max(radius, 1e-4); turn++;
    const x0 = Math.min(from.x, to.x) - r, x1 = Math.max(from.x, to.x) + r, y0 = Math.min(from.y, to.y) - r, y1 = Math.max(from.y, to.y) + r, z0 = Math.min(from.z, to.z) - r, z1 = Math.max(from.z, to.z) + r;
    let found = null, t = 1, depth = 0, nx = 0, ny = 0, nz = 0;
    for (let j = cz(z0), j1 = cz(z1), i1 = cx(x1); j <= j1; j++) for (let i = cx(x0); i <= i1; i++) for (const b of grid[j * NX + i]) {
      if (b.seen === turn) continue; b.seen = turn;
      if (b.y - b.hy > y1 || b.y + b.hy < y0 || b.x - b.ex > x1 || b.x + b.ex < x0 || b.z - b.ez > z1 || b.z + b.ez < z0) continue;
      if (!test(b, from, dx, dy, dz, r, t) || (found && T === t && DEPTH <= depth)) continue;
      found = b; t = T; depth = DEPTH; nx = N[0] * b.k + N[2] * b.s; ny = N[1]; nz = -N[0] * b.s + N[2] * b.k;
    }
    return found && { t, x: from.x + dx * t, y: from.y + dy * t, z: from.z + dz * t, nx, ny, nz, depth, name: found.name };
  }

  /** Height of the first surface under a point, 0 if there is none. */
  function floor(x, y, z) {
    let top = 0;
    for (const b of grid[cz(z) * NX + cx(x)]) {
      const t = b.y + b.hy; if (t > y + 0.1 || t <= top) continue;
      const px = x - b.x, pz = z - b.z; if (Math.abs(px * b.k - pz * b.s) <= b.hx && Math.abs(px * b.s + pz * b.k) <= b.hz) top = t;
    }
    return top;
  }
  return { boxes: B, sweep, floor };
}

/** Door points from room to room: before, middle and after each door, the shortest way round. */
export function doorPath(from, to, gap = 7) {
  const came = { [from]: null }, queue = [from];
  while (queue.length && !(to in came)) { const id = queue.shift(); for (const [door, d] of Object.entries(DOORS)) { const ends = door.split('-'), next = ends[1 - ends.indexOf(id)]; if (ends.includes(id) && !(next in came)) { came[next] = { id, door, d }; queue.push(next); } } }
  const out = [];
  for (let c = came[to], id = to; c; id = c.id, c = came[id]) {
    const s = Math.sign(ROOMS[id][c.d.axis] - c.d[c.d.axis]), y = (c.d.y0 + c.d.y1) / 2;
    const p = (k) => ({ x: c.d.x + (c.d.axis === 'x' ? s * k : 0), y, z: c.d.z + (c.d.axis === 'z' ? s * k : 0), door: c.door, room: k > 0 ? id : c.id });
    out.unshift(p(-gap), p(0), p(gap));
  }
  return out;
}

/** Runways and spots of all rooms in house coordinates, heading in radians. */
export function places(rooms, floor = null) {
  const runways = {}, spots = {};
  for (const [room, r] of Object.entries(rooms)) {
    const R = ROOMS[room]; if (!R || !r) continue;
    for (const [name, q] of Object.entries(r.runways || {})) {
      const x = R.x + q.x, z = R.z + q.z, top = floor ? floor(x, q.y + 0.1, z) : q.y;
      runways[`${room}/${name}`] = { ...q, id: `${room}/${name}`, room, x, z, y: Math.abs(top - q.y) < 0.21 ? top : q.y, heading: q.heading * Math.PI / 180 };
    }
    for (const [name, q] of Object.entries(r.spots || {})) spots[`${room}/${name}`] = { ...q, id: `${room}/${name}`, room, x: R.x + q.x, z: R.z + q.z };
  }
  return { runways, spots };
}

/** Everything solid, the runways, spots and paths, without three.js: tests and the robot pilot use this. */
export function createSolid(content) {
  const c = createCollider([...shellBoxes(), ...names.flatMap((id) => itemBoxes(id, content.rooms[id], content.models))]);
  return { ...c, ...places(content.rooms, c.floor), room: roomAt, path: doorPath };
}
