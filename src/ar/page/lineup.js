// A saved home used again: AR starts with a new zero point every time, so two known spots on the floor are pointed at.
// They give the turn and the shift from this visit's world to the map. Pure: metres, radians, 4x4 numbers in column order.
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), heading = (a, b) => Math.atan2(a.x - b.x, a.z - b.z);
export const WRONG = 0.3;                        // m: the two spots are further apart, or closer, than on the map
export const SAME = { turn: 0, x: 0, y: 0, z: 0 };

/** {turn, x, y, z}: turn about y, then move. */
export function apply(t, p) {
  const s = Math.sin(t.turn), k = Math.cos(t.turn);
  return { x: p.x * k + p.z * s + t.x, y: (p.y ?? 0) + t.y, z: p.z * k - p.x * s + t.z };
}
export const turned = (t, v) => { const q = apply({ ...SAME, turn: t.turn }, v); return q; };
/** First a, then b. */
export function after(a, b) { const q = apply(b, a); return { turn: a.turn + b.turn, x: q.x, y: q.y, z: q.z }; }

/** Two spots on the map and the same two as pointed at now → {t, off}. `off`: how much their distance differs, m. */
export function lineUp(map, seen, floor = 0) {
  const turn = heading(...map) - heading(...seen), mid = (a, b) => ({ x: (a.x + b.x) / 2, y: ((a.y ?? 0) + (b.y ?? 0)) / 2, z: (a.z + b.z) / 2 });
  const m = mid(...map), q = apply({ ...SAME, turn }, mid(...seen));
  return { t: { turn, x: m.x - q.x, y: floor - q.y, z: m.z - q.z }, off: Math.abs(dist(...map) - dist(...seen)) };
}

export function multiply(a, b) {
  const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
const matrix = (t) => { const s = Math.sin(t.turn), k = Math.cos(t.turn); return [k, 0, -s, 0, 0, 1, 0, 0, s, 0, k, 0, t.x, t.y, t.z, 1]; };
export function back(t) { const q = apply({ ...SAME, turn: -t.turn }, t); return { turn: -t.turn, x: -q.x, y: -t.y, z: -q.z }; }

/** A frame of kit/xr as if the phone had started where the map has its zero. */
export function onMap(t, f) {
  if (t === SAME) return f;
  const to = matrix(t), from = matrix(back(t)), view = (v) => multiply(v, from);
  return { ...f, pose: multiply(to, f.pose), view: view(f.view), eye: apply(t, f.eye), look: turned(t, f.look), photo: f.photo && { ...f.photo, view: view(f.photo.view) } };
}
export const hitOnMap = (t, h) => (t === SAME ? h : { ...h, point: apply(t, h.point), normal: turned(t, h.normal) });

/** The two floor spots that are easiest to find again, from room.plan(): door posts, then corners of walls, then furniture. Null if there are none. */
export function findSpots(plan) {
  const all = [];
  for (const d of plan.doors) if (d.ux !== undefined) for (const k of [-1, 1]) all.push({ x: d.x + d.ux * k * d.w / 2, z: d.z + d.uz * k * d.w / 2, what: 'door', good: 3 });
  const ends = plan.walls.flatMap((w, i) => [{ x: w.x0, z: w.z0, i, a: Math.atan2(w.z1 - w.z0, w.x1 - w.x0) }, { x: w.x1, z: w.z1, i, a: Math.atan2(w.z1 - w.z0, w.x1 - w.x0) }]);
  ends.forEach((p, i) => { for (const q of ends.slice(i + 1)) if (q.i !== p.i && dist(p, q) < 0.3 && Math.abs(Math.sin(p.a - q.a)) > 0.6) all.push({ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, what: 'corner', good: 2.5 }); });
  for (const b of plan.boxes) for (const c of b.corners) {
    const wall = Math.min(9, ...plan.walls.map((w) => toLine(c, w))), other = plan.boxes.some((o) => o !== b && within(o.corners, c));
    if (wall > 0.35 && !other) all.push({ x: c.x, z: c.z, what: b.name, good: 2 });
  }
  let best = null;
  all.forEach((a, i) => { for (const b of all.slice(i + 1)) {
    const d = dist(a, b); if (d < 1.2) continue;             // the turn gets better with the distance, up to what can be walked quickly
    const score = a.good + b.good + Math.min(d, 3) - Math.max(0, d - 4) + (a.what === b.what ? 0 : 0.2);
    if (!best || score > best.score) best = { score, spots: [a, b] };
  } });
  return best?.spots.map(({ x, z, what }) => ({ x, z, what })) || null;
}
function toLine(p, w) { const ux = w.x1 - w.x0, uz = w.z1 - w.z0, t = Math.min(1, Math.max(0, ((p.x - w.x0) * ux + (p.z - w.z0) * uz) / (ux * ux + uz * uz || 1))); return Math.hypot(p.x - w.x0 - ux * t, p.z - w.z0 - uz * t); }
function within(c, p) { let side = 0; for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4], s = Math.sign((b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x)); if (side && s && s !== side) return false; side ||= s; } return true; }
