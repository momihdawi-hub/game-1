// What the phone has told us so far: surfaces it hit, in 10 cm cells, and the rays themselves (the air up to the hit is empty).
// Metres, y up. Bounded: at most CELLS cells and RAYS rays, the oldest rays go first.
export const CELL = 0.1, RAYS = 24576, CELLS = 60000;
const FINE = 4, SAME = 0.055, WEIGHT = { sure: 1, guess: 0.2 };          // a guessed surface counts a fifth of a confirmed one
export const FLAT = 0.82, STEEP = 0.5;                                   // |normal.y| of a top and of a wall
const at = (v) => Math.floor(v / CELL) + 1024;
export const column = (x, z) => at(x) * 2048 + at(z);

export function createEvidence() {
  let tops = new Map(), sides = new Map(), rays = new Float32Array(RAYS * 6), n = 0, size = 0;
  const bit = (x, z) => 1 << (Math.floor((x / CELL - Math.floor(x / CELL)) * FINE) * FINE + Math.floor((z / CELL - Math.floor(z / CELL)) * FINE));
  function put(map, p, fits, make) {
    const k = column(p.x, p.z); let list = map.get(k); if (!list) { if (size >= CELLS) return null; map.set(k, (list = [])); }
    for (const c of list) if (fits(c)) return c;
    if (size >= CELLS || list.length > 40) return null;
    const c = make(); list.push(c); size++; return c;
  }
  return {
    /** p: the point, m: its normal turned towards the eye. */
    add(p, m, eye, sure) {
      rays.set([eye.x, eye.y, eye.z, p.x, p.y, p.z], (n++ % RAYS) * 6);
      const w = sure ? WEIGHT.sure : WEIGHT.guess;
      if (m.y > FLAT) {
        const c = put(tops, p, (c) => Math.abs(c.y - p.y) < SAME, () => ({ w: 0, x: 0, y: 0, z: 0, bits: 0 })); if (!c) return;
        const k = w / (c.w += w); c.x += (p.x - c.x) * k; c.y += (p.y - c.y) * k; c.z += (p.z - c.z) * k; c.bits |= bit(p.x, p.z);
      } else if (Math.abs(m.y) < STEEP) {
        const l = Math.hypot(m.x, m.z), nx = m.x / l, nz = m.z / l, layer = Math.floor(p.y / CELL);
        const c = put(sides, p, (c) => c.layer === layer && c.nx * nx + c.nz * nz > 0.3 * c.w, () => ({ w: 0, x: 0, y: 0, z: 0, nx: 0, nz: 0, layer })); if (!c) return;
        const k = w / (c.w += w); c.x += (p.x - c.x) * k; c.y += (p.y - c.y) * k; c.z += (p.z - c.z) * k; c.nx += nx * w; c.nz += nz * w;
      }
    },
    tops: () => [...tops.values()].flat(), sides: () => [...sides.values()].flat(),
    columns: tops,
    rays: () => ({ data: rays, n: Math.min(n, RAYS) }), get count() { return n; }, get cells() { return size; },
    clear() { tops.clear(); sides.clear(); n = size = 0; },
  };
}

/** The middles of the hit 2.5 cm squares of a cell, as points: every square counts once, however long the player looked at it. */
export function squares(c, out = []) {
  const x0 = Math.floor(c.x / CELL) * CELL, z0 = Math.floor(c.z / CELL) * CELL;
  for (let i = 0; i < 16; i++) if (c.bits >> i & 1) out.push({ x: x0 + ((i >> 2) + 0.5) * CELL / FINE, z: z0 + ((i & 3) + 0.5) * CELL / FINE });
  return out;
}
