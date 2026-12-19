// Things of the scan in the player's hands: which one was tapped, its new name, where the runway fits, what was found in words. Pure.
import { corners } from '../flight/shape.js';
export const NAMES = ['sofa', 'bed', 'table', 'chair', 'cabinet', 'wardrobe', 'lamp', 'box'];
const ORDER = ['sofa', 'bed', 'table', 'chair', 'cabinet', 'wardrobe', 'lamp', 'box'], MANY = { box: 'boxes' };
const count = (n, one) => (n > 1 ? `${n} ${MANY[one] || `${one}s`}` : one);

/** 'Floor ✓ 3 walls, sofa, table' */
export function summary(room, floor = true) {
  const n = {}; for (const t of room.things) if (t.kind === 'box') n[t.name] = (n[t.name] || 0) + 1;
  const walls = room.things.reduce((s, t) => s + (t.kind === 'wall' ? 1 : t.kind === 'room' ? 4 : 0), 0), doors = room.plan().doors.length;
  const names = [...ORDER.filter((k) => n[k]), ...Object.keys(n).filter((k) => !ORDER.includes(k))];
  const list = [walls && (walls > 1 ? `${walls} walls` : '1 wall'), doors && count(doors, 'door'), ...names.map((k) => count(n[k], k))].filter(Boolean);
  return `${floor ? 'Floor ✓' : 'Floor …'}${list.length ? ` ${list.join(', ')}` : ''}`;
}

/** Direction in the map's world through a point of the picture, x and y 0..1 from the top left. */
export function ray(frame, x, y) {
  const P = frame.projection, M = frame.pose, u = (x * 2 - 1 + P[8]) / P[0], v = (1 - y * 2 + P[9]) / P[5], n = Math.hypot(u, v, 1), d = [u / n, v / n, -1 / n];
  return { x: M[0] * d[0] + M[4] * d[1] + M[8] * d[2], y: M[1] * d[0] + M[5] * d[1] + M[9] * d[2], z: M[2] * d[0] + M[6] * d[1] + M[10] * d[2] };
}
/** Where the ray meets the floor, or null when it looks up or more than `far` m away. */
export function onFloor(eye, d, floor, far = 7) { if (d.y > -0.05) return null; const t = (floor - eye.y) / d.y; return t > 0 && t * Math.hypot(d.x, d.z) < far ? { x: eye.x + d.x * t, y: floor, z: eye.z + d.z * t } : null; }

/** The box a ray meets first, a little grown so a thumb can hit it. */
export function pick(room, eye, d, floor, grow = 0.05) {
  let best = null;
  for (const t of room.things) {
    if (t.kind !== 'box') continue;
    const s = Math.sin(t.ry), k = Math.cos(t.ry), turn = (x, z) => [x * k - z * s, x * s + z * k], [ox, oz] = turn(eye.x - t.x, eye.z - t.z), [dx, dz] = turn(d.x, d.z);
    let a = 0, b = 12;
    for (const [o, v, lo, hi] of [[ox, dx, -t.w / 2, t.w / 2], [oz, dz, -t.d / 2, t.d / 2], [eye.y - floor, d.y, t.y, t.y + t.h]]) {
      if (Math.abs(v) < 1e-9) { if (o < lo - grow || o > hi + grow) b = -1; continue; }
      const p = (lo - grow - o) / v, q = (hi + grow - o) / v; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q));
    }
    if (a <= b && (!best || a < best.at)) best = { at: a, thing: t };
  }
  return best?.thing || null;
}

/** Why the runway cannot lie here: 'thing', 'wall', 'air' (nothing but a wall to fly into), or null. r: {x, z, heading, length, width}. */
export function runwayTrouble(room, r) {
  const fx = -Math.sin(r.heading), fz = -Math.cos(r.heading), sx = -fz, sz = fx, at = (a, b, y) => room.toGame({ x: r.x + fx * a + sx * b, y: room.toMetres({ x: 0, y: 0, z: 0 }).y + y, z: r.z + fz * a + sz * b });
  const h = r.length / 2, w = r.width / 2;
  for (const b of [-w, 0, w]) { const hit = room.sweep(at(-h, b, 0.06), at(h, b, 0.06), 0.3); if (hit) return hit.name === 'wall' ? 'wall' : 'thing'; }
  return room.sweep(at(0, 0, 0.12), at(h + 0.5, 0, 0.25), 0.9) ? 'air' : null;
}
/** The nearest place and direction that fit, if the one pointed at does not: turned a little, or moved up to 40 cm. */
export function fitRunway(room, r) {
  const first = runwayTrouble(room, r); if (!first) return { ...r, trouble: null };
  for (const move of [0, 0.2, 0.4]) for (const turn of [0, 1, -1, 2, -2, 3, -3, 4, -4, 6, -6, 8]) for (let k = 0; k < (move ? 6 : 1); k++) {
    const q = { ...r, heading: r.heading + turn * Math.PI / 8, x: r.x + Math.cos(k * Math.PI / 3) * move, z: r.z + Math.sin(k * Math.PI / 3) * move };
    if (!runwayTrouble(room, q)) return { ...q, trouble: null };
  }
  return { ...r, trouble: first };
}
export { corners };
