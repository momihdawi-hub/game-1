// The island as a height function, the same for physics, fire and drawing. Metres. Sea level is y = 0.
// x east, z south, north is -z. No three.js.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const SIZE = 5200;                       // side of the square that is modelled
export const TOWN = { x: 820, z: 620, r: 250, y: 9 };
export const STRIP = { x: -620, z: 900, heading: 1.32, length: 620, width: 34, y: 14 };

const hash = (x, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * u * (u * (u * 6 - 15) + 10), b = v * v * v * (v * (v * 6 - 15) + 10);
  return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b) * 2 - 1;
}
export function fbm(x, z, n = 5) { let s = 0, a = 0.5; for (let k = 0; k < n; k++) { s += a * noise(x, z); const t = x * 0.8 - z * 0.6; z = (x * 0.6 + z * 0.8) * 2.03; x = t * 2.03; a *= 0.5; } return s; }
function ridge(x, z, n = 5) { let s = 0, a = 0.5, w = 1; for (let k = 0; k < n; k++) { const r = (1 - Math.abs(noise(x, z))) ** 2 * w; s += r * a; w = clamp(r * 1.6, 0, 1); const t = x * 0.8 - z * 0.6; z = (x * 0.6 + z * 0.8) * 2.1; x = t * 2.1; a *= 0.5; } return s; }

const strip = (x, z) => { const s = Math.sin(STRIP.heading), c = Math.cos(STRIP.heading), dx = x - STRIP.x, dz = z - STRIP.z; return { along: -dx * s - dz * c, across: dx * c - dz * s }; };
function raw(x, z) {
  const wx = x + 190 * fbm(x / 700 + 5, z / 700, 3), wz = z + 190 * fbm(x / 700, z / 700 + 9, 3);
  const main = 1 - Math.hypot(wx / 1500, (wz - 100) / 1180), bay = 1 - Math.hypot((x - 420) / 560, (z - 1180) / 520), isle = 1 - Math.hypot((wx + 1720) / 330, (wz + 1150) / 260), isle2 = 1 - Math.hypot((wx - 1840) / 300, (wz + 700) / 380);
  let h = smooth(-0.03, 0.42, main) * 95 + smooth(0.12, 0.85, main) * 330 * ridge(x / 980 + 3.7, z / 980 + 1.3) + fbm(x / 260, z / 260, 4) * 26 * smooth(0.02, 0.3, main);
  h -= smooth(0, 0.55, bay) * 130;
  h = Math.max(h, smooth(0, 0.6, isle) * (70 + 60 * ridge(x / 300, z / 300, 4)), smooth(0, 0.6, isle2) * (55 + 70 * ridge(x / 280 + 8, z / 280, 4)));
  const out = Math.max(main, isle * 0.4, isle2 * 0.4) - Math.max(0, bay) * 0.5;
  return h - 7 - 60 * smooth(0.02, -0.35, out);
}
/** The exact shape, slow. The game reads the baked grid. */
export function shape(x, z) {
  let h = raw(x, z);
  const t = smooth(TOWN.r * 1.5, TOWN.r * 0.55, Math.hypot(x - TOWN.x, z - TOWN.z)); if (t) h = mix(h, TOWN.y + clamp((h - TOWN.y) * 0.12, -3, 9), t);
  const q = strip(x, z), s = smooth(190, 34, Math.abs(q.across)) * smooth(STRIP.length / 2 + 520, STRIP.length / 2 + 60, Math.abs(q.along)); if (s) h = mix(h, STRIP.y, s);
  return h;
}
// The baked island: heights in 2 cm steps, smooth between the points.
export const GRID = 521;                        // points a side, 10 m apart
let grid = null;
export function useGrid(buffer) { grid = new Int16Array(buffer); }
export async function loadLand(url = new URL('../data/island.bin', import.meta.url)) {
  if (typeof process !== 'undefined' && process.versions?.node) { const { readFile } = await import('node:fs/promises'); const b = await readFile(url); useGrid(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); return; }
  const r = await fetch(url); if (!r.ok) throw new Error(`island ${r.status}`); useGrid(await r.arrayBuffer());
}
/** Height of the ground, below zero under the sea. */
export function ground(x, z) {
  if (!grid) return shape(x, z);
  const u = clamp((x / SIZE + 0.5) * (GRID - 1), 0, GRID - 1.001), v = clamp((z / SIZE + 0.5) * (GRID - 1), 0, GRID - 1.001), i = u | 0, j = v | 0, k = j * GRID + i, a = u - i, b = v - j;
  return ((grid[k] * (1 - a) + grid[k + 1] * a) * (1 - b) + (grid[k + GRID] * (1 - a) + grid[k + GRID + 1] * a) * b) / 50;
}
export function normal(x, z, e = 6) { const a = ground(x - e, z) - ground(x + e, z), b = ground(x, z - e) - ground(x, z + e), l = Math.hypot(a, 2 * e, b); return { x: a / l, y: 2 * e / l, z: b / l }; }
export const onStrip = (x, z, more = 0) => { const q = strip(x, z); return Math.abs(q.across) < STRIP.width / 2 + more && Math.abs(q.along) < STRIP.length / 2 + more; };
/** How much there is to burn, 0..1. */
export function fuel(x, z) {
  const h = ground(x, z); if (h < 3 || h > 330) return 0;
  const n = normal(x, z, 10), town = Math.hypot(x - TOWN.x, z - TOWN.z) / TOWN.r;
  if (onStrip(x, z, 45)) return 0;
  return clamp(smooth(0.62, 0.86, n.y) * smooth(3, 12, h) * smooth(330, 230, h) * (0.62 + 0.9 * fbm(x / 210 + 40, z / 210, 3)) * (0.42 + 0.58 * smooth(0.6, 1.2, town)), 0, 1) * smooth(0.12, 0.3, town);
}
