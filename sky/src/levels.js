// The ladder: the first fires teach and forgive, later ones do neither. No three.js.
import { ground, TOWN, STRIP } from './land.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const TELL = ['One small fire. Follow the arrow to the water.', 'A bigger one. Two drops should do it.', 'Two fires. Take the one near the town first.', 'Now from the runway. The wind is waking up.', 'It spreads. Be quick.'];
export function level(n) {
  const t = n - 1; return { n, tell: TELL[t] || 'Bigger wind, bigger fire. Save the town.', help: clamp(1 - t * 0.1, 0, 1), rate: clamp(0.06 + t * 0.065, 0.06, 1.1), last: clamp(5 - t * 0.7, 1, 5), starts: n < 3 ? 1 : n < 7 ? 2 : 3, size: clamp(3 + t, 3, 8), wind: clamp(2 + t * 0.55, 2, 8), warm: clamp(8 + t * 2, 8, 30), air: n < 4 };
}
/** Straight stretches of open sea for filling the tank, the best ones near the town and the runway. */
export function lanes() {
  const L = 640, all = []; for (let x = -2300; x <= 2300; x += 115) for (let z = -2000; z <= 2300; z += 115) { if (ground(x, z) > -5) continue; for (let a = 0; a < 6; a++) { const h = a * Math.PI / 6, dx = Math.sin(h), dz = -Math.cos(h); let ok = true; for (let d = -L / 2 - 420; ok && d <= L / 2 + 420; d += 70) for (const e of [-45, 45]) if (ground(x + dx * d + dz * e, z + dz * d - dx * e) > (Math.abs(d) <= L / 2 + 60 ? -4 : 12)) { ok = false; break; } if (ok) all.push({ x, z, dx, dz, L, far: Math.hypot(x - TOWN.x, z - TOWN.z), strip: Math.hypot(x - STRIP.x, z - STRIP.z) }); } }
  const out = [], take = (cost) => { let b = null; for (const q of all) if (out.every((o) => Math.hypot(o.x - q.x, o.z - q.z) > 1300) && (!b || cost(q) < cost(b))) b = q; if (b) out.push(b); }; take((q) => q.far); take((q) => q.strip); take((q) => q.far); take((q) => q.far); return out;
}
/** Which lane, and from which end, is the least trouble from here. */
export function nearest(list, s) { let b = null, c = 1e9; for (const l of list) for (const e of [-1, 1]) { const x = l.x + l.dx * e * l.L / 2, z = l.z + l.dz * e * l.L / 2, d = Math.hypot(x - s.x, z - s.z) || 1, turn = 1 - ((x - s.x) * s.dir.x + (z - s.z) * s.dir.z) / d, line = 1 + ((x - s.x) * l.dx + (z - s.z) * l.dz) / d * e, k = d + turn * 420 + line * 380; if (k < c) { c = k; b = { l, e, x, z }; } } return b; }
