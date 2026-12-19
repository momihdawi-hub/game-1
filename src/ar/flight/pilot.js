// The small autopilot: flies to a point round what is in the way, or circles in clear air. Game units, no state.
// Used by 'bring it back' and by the circling when nobody steers. The robot players in the tests use it too.
const DEG = Math.PI / 180;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const headingTo = (a, b) => Math.atan2(a.x - b.x, a.z - b.z);

/** The stick that turns to heading h and path angle g. `p` is the plane's numbers, `late` the delay of the thumb in s. */
export function steer(s, p, h, g, late = 0) {
  const rate = -Math.sin(s.roll) / Math.sin(p.bank) * p.turn;                // the turn it is already in
  const err = wrap(h - s.heading - rate * (late + p.bankLag) * 0.8);
  return { x: clamp(-err * 2.4, -1, 1), y: clamp(g / (g > 0 ? p.climb : p.dive), -1, 1), boost: false, brake: false };
}

/** Seconds of free flight if it turned to (h, g) now, up to `time`. */
export function free(s, p, world, h, g, time, brake = false, late = 0.1) {
  const n = 7, dt = time / n, v = brake ? Math.max(p.min, s.speed * 0.8) : Math.max(s.speed, p.min);
  let a = { x: s.x, y: s.y, z: s.z }, at = s.heading, up = s.pitch;
  for (let i = -1; i < n; i++) {
    const t = i < 0 ? late : dt, can = i < 0 ? 0 : p.turn * t * (i ? 1 : 0.6);
    at += clamp(wrap(h - at), -can, can); up += (g - up) * (1 - Math.exp(-t / 0.3));
    const b = { x: a.x - Math.sin(at) * Math.cos(up) * v * t, y: a.y + Math.sin(up) * v * t, z: a.z - Math.cos(at) * Math.cos(up) * v * t };
    const hit = world.sweep(a, b, p.radius + 0.25); if (hit) return Math.max(0, i) * dt + hit.t * t;
    a = b;
  }
  return time;
}

/** The stick that flies to a point. `see`: seconds it looks ahead. */
export function goTo(s, p, world, aim, { see = 1.3, late = 0.1 } = {}) {
  const d = flat(s, aim), slowR = p.min * 1.15 / p.turn;
  let h = headingTo(s, aim), g = clamp(Math.atan2(aim.y - s.y, Math.max(d, 3)), -p.dive * 0.8, p.climb * 0.9);
  const off = Math.abs(wrap(h - s.heading)), needs = 2 * Math.sin(Math.min(off, Math.PI / 2)), time = Math.min(see, Math.max(0.4, d / Math.max(s.speed, 1)));
  let brake = off > 0.5 && d < needs * p.cruise / p.turn * 1.3;
  if (off > 0.5 && d < needs * slowR) h = s.heading;                       // inside the turning circle: fly on, then come back
  if (free(s, p, world, h, g, time, brake, late) < time) {
    let best = -Infinity, way = null;
    for (const up of [0, 0.4, -0.35]) for (const i of [0, 1, -1, 2, -2, 3, -3, 5, -5, 7, -7]) {
      const hh = h + i * 22 * DEG, gg = clamp(g + up, -p.dive * 0.9, p.climb), t = free(s, p, world, hh, gg, see, true, late);
      const score = t / see * 3 - Math.abs(i) * 0.15 - Math.abs(up) * 0.6 - Math.abs(wrap(hh - s.heading)) * 0.12;
      if (score > best) { best = score; way = { h: hh, g: gg }; }
    }
    ({ h, g } = way); brake = true;
  }
  return { ...steer(s, p, h, g, late), brake };
}

/** A clear circle in sight of the plane, near `about`: {x,y,z,r,dir} or null. dir 1 turns left. */
export function findCircle(s, p, world, about = s) {
  const list = [], room = p.radius + 0.4, top = world.ceiling * world.scale - room - 1, wide = p.cruise / p.turn * 1.2;
  for (const r of [wide, p.min / p.turn * 1.4]) for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) for (const y of [clamp(about.y, 10, 16), 13, 17]) {
    const c = { x: about.x + i * 3, y: Math.min(y, top), z: about.z + j * 3, r };
    c.dir = -(c.x - s.x) * Math.cos(s.heading) + (c.z - s.z) * Math.sin(s.heading) >= 0 ? 1 : -1;
    const off = Math.abs(wrap(headingTo(c, s) + c.dir * Math.PI / 2 - s.heading));        // how far it is from flying that circle already
    c.cost = Math.abs(flat(c, s) - r) + off * 2 + flat(c, about) * 0.3 + Math.abs(c.y - s.y) * 0.7 + (r < wide ? 5 : 0);
    list.push(c);
  }
  list.sort((a, b) => a.cost - b.cost);
  const at = (c, k) => ({ x: c.x + Math.cos(k * Math.PI / 5) * c.r, y: c.y, z: c.z + Math.sin(k * Math.PI / 5) * c.r });
  return list.find((c) => {
    if (world.limit(c)) return false;
    for (let k = 0; k < 10; k++) if (world.sweep(at(c, k), at(c, k + 1), room)) return false;
    return !world.sweep(s, c, p.radius * 0.9);
  }) || null;
}

/** The stick that flies round a circle, and to it without hitting things. */
export function orbit(s, p, world, c) {
  const d = flat(s, c), along = headingTo(c, s) + c.dir * Math.PI / 2, there = Math.abs(d - c.r) < 1.2 && Math.abs(wrap(along - s.heading)) < 0.5;
  if (!there && free(s, p, world, s.heading, s.pitch, 0.9) < 0.9) return goTo(s, p, world, c);
  const inward = clamp((d - c.r) / c.r * 1.3, -0.7, 1.4), slow = c.r < p.cruise / p.turn;
  const o = steer(s, p, along + c.dir * inward, clamp((c.y - s.y) / 5, -0.4, 0.5));
  return { ...o, x: clamp(o.x - c.dir * (slow ? p.min : p.cruise) / c.r / p.turn * 0.8, -1, 1), brake: slow };
}
