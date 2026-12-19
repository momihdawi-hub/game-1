// From taps on the floor to rooms, furniture and doorways. Metres and radians, points are {x, z}. Pure.
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Depth (away from the front edge) and height, m. soft: a bump there is a soft one. land: the plane may land on top.
export const FURNITURE = {
  sofa:     { d: 0.9,  h: 0.75, soft: true,  land: false },
  bed:      { d: 2.0,  h: 0.55, soft: true,  land: true },
  chair:    { d: 0.55, h: 0.9,  soft: false, land: false },
  table:    { d: 0.8,  h: 0.75, soft: false, land: true },
  cabinet:  { d: 0.45, h: 0.8,  soft: false, land: true },
  wardrobe: { d: 0.6,  h: 2.0,  soft: false, land: false },
  box:      { d: 0.5,  h: 0.5,  soft: false, land: true },
};
export const DOOR = { w: 0.8, h: 2.05 };
export const turnOf = (a, b) => Math.atan2(-(b.z - a.z), b.x - a.x);        // turn about y that lays the x axis along a → b

/** Three floor corners tapped in a row → the room as a rectangle {x, z, w, d, ry}. Null if they do not make one. */
export function roomFromCorners(a, b, c) {
  const w = dist(a, b); if (!(w >= 0.8)) return null;
  const ux = (b.x - a.x) / w, uz = (b.z - a.z) / w, side = (c.x - b.x) * -uz + (c.z - b.z) * ux, d = Math.abs(side);   // the third tap only says how deep
  if (!(d >= 0.8)) return null;
  return { x: (a.x + b.x) / 2 - uz * side / 2, z: (a.z + b.z) / 2 + ux * side / 2, w, d, ry: turnOf(a, b) };
}

/** Two tapped corners of the front edge → a box that reaches away from the player. `size` overrides the preset d and h. */
export function boxFromCorners(a, b, name = 'box', player = null, size = {}) {
  const w = dist(a, b); if (!(w >= 0.15)) return null;
  const f = { ...FURNITURE[name] || FURNITURE.box, ...size }, ux = (b.x - a.x) / w, uz = (b.z - a.z) / w, m = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  const away = player && (player.x - m.x) * -uz + (player.z - m.z) * ux > 0 ? -1 : 1;
  return { name, x: m.x - uz * away * f.d / 2, y: 0, z: m.z + ux * away * f.d / 2, w, h: f.h, d: f.d, ry: turnOf(a, b), soft: f.soft, land: f.land };
}

/** Where a walked path goes through walls {x0,z0,x1,z1}: new doorways {x, z, w, h}. Both ends must be `clear` of the wall, so a phone held over it opens nothing. */
export function doorsFromPath(path, walls, doors = [], clear = 0.25) {
  const found = [];
  for (let j = 1; j < path.length; j++) for (let i = j - 1, len = 0; i >= 0; i--) {
    len += dist(path[i], path[i + 1]); if (len > 1.6 || dist(path[i], path[i + 1]) > 1) break;          // a longer step is a jump of the tracking
    const a = path[i], b = path[j];
    for (const q of walls) {
      const L = Math.hypot(q.x1 - q.x0, q.z1 - q.z0) || 1, ux = (q.x1 - q.x0) / L, uz = (q.z1 - q.z0) / L;
      const side = (p) => (p.x - q.x0) * -uz + (p.z - q.z0) * ux, s0 = side(a), s1 = side(b);
      if (s0 * s1 >= 0 || Math.min(Math.abs(s0), Math.abs(s1)) < clear) continue;
      const k = s0 / (s0 - s1), x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k, along = (x - q.x0) * ux + (z - q.z0) * uz, half = DOOR.w / 2;
      if (along < 0 || along > L || [...doors, ...found].some((d) => dist(d, { x, z }) < d.w / 2 + 0.3)) continue;
      const at = L > DOOR.w + 0.1 ? Math.min(L - half - 0.05, Math.max(half + 0.05, along)) : L / 2;     // keep the whole doorway in the wall
      found.push({ x: q.x0 + ux * at, z: q.z0 + uz * at, ...DOOR });
    }
  }
  return found;
}

/** The four corners of a rectangle {x, z, w, d, ry}, in order. */
export function corners(t) {
  const s = Math.sin(t.ry || 0), k = Math.cos(t.ry || 0);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const x = i * t.w / 2, z = j * t.d / 2; return { x: t.x + x * k + z * s, z: t.z - x * s + z * k }; });
}
/** The four walls of a room. */
export const wallsOf = (t) => corners(t).map((a, i, c) => { const b = c[(i + 1) % 4]; return { x0: a.x, z0: a.z, x1: b.x, z1: b.z, h: t.h || 2.4 }; });
export function inside(t, p) {
  const s = Math.sin(t.ry || 0), k = Math.cos(t.ry || 0), x = p.x - t.x, z = p.z - t.z;
  return Math.abs(x * k - z * s) <= t.w / 2 && Math.abs(x * s + z * k) <= t.d / 2;
}
