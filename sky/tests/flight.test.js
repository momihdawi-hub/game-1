import test from 'node:test';
import assert from 'node:assert/strict';
import { newPlane, fly, stallSpeed, PLANE, V } from '../src/flight.js';
import { STRIP, loadLand } from '../src/land.js';
await loadLand();
const deg = 180 / Math.PI, high = (o = {}) => newPlane({ x: 0, z: -2300, y: 500, speed: 75, ...o });
const run = (s, i, t, hz = 60, each) => { for (let k = 0; k < t * hz; k++) { fly(s, { mode: 'aim', x: 0, y: 0, ...(typeof i === 'function' ? i(s, k / hz) : i) }, 1 / hz); each?.(s, k / hz); } return s; };
const head = (s) => Math.atan2(-s.dir.x, -s.dir.z);

test('hands off, it flies level and settles at a cruise speed', () => {
  for (const water of [0, 6000]) { const s = run(high({ water }), {}, 40); console.log('cruise', water, s.speed.toFixed(0), 'stall', stallSpeed(s).toFixed(0)); assert.ok(Math.abs(s.dir.y) < 0.02 && s.u.y > 0.99); assert.ok(s.speed > 60 && s.speed < 105); }
});
test('turns are strong, cost speed, and are worse with a full tank', () => {
  const t = (water, i) => { const s = high({ water }); run(s, i, 1.2); const a = head(s), v0 = s.speed; let turn = 0, last = a; run(s, i, 4, 60, (q) => { let d = head(q) - last; d = Math.atan2(Math.sin(d), Math.cos(d)); turn += Math.abs(d); last = head(q); }); return { rate: turn / 4 * deg, loss: v0 - s.speed, y: s.y, bank: Math.acos(s.u.y) * deg }; };
  const e = t(0, { x: 1 }), f = t(6000, { x: 1 }), h = t(0, { x: 1, boost: true, brake: true }); console.log({ e, f, h });
  assert.ok(e.rate > 25 && e.rate > f.rate * 1.15); assert.ok(h.rate > e.rate * 1.12 && h.loss > e.loss + 4); assert.ok(Math.abs(e.y - 500) < 45);
});
test('it answers the thumb at once', () => { const s = high(); run(s, { x: 1 }, 0.25); const b = Math.acos(s.u.y) * deg; console.log('bank after 0.25 s', b.toFixed(0)); assert.ok(b > 9); run(s, {}, 1.6); assert.ok(s.u.y > 0.97); });
test('slow and pulling stalls; letting go saves it', () => { const s = high({ water: 6000, speed: 45 }); let st = 0; run(s, { mode: 'ace', y: 1, brake: true }, 6, 60, (q) => { st = Math.max(st, q.stalled); }); assert.ok(st > 0.8); run(s, {}, 8); assert.ok(s.speed > 45 && s.stalled < 0.1); });
test('ace: a full loop and a full roll', () => {
  const s = high({ speed: 95 }); let up = false, down = false; run(s, { mode: 'ace', y: 0.8, boost: true }, 14, 60, (q) => { if (q.u.y < -0.8) up = true; if (up && q.u.y > 0.9) down = true; }); assert.ok(up && down);
  const r = high(); let inv = false; run(r, { mode: 'ace', x: 1 }, 5, 60, (q) => { if (q.u.y < -0.9) inv = true; }); assert.ok(inv);
});
test('the drop makes it leap', () => { const a = high({ water: 6000 }), b = high({ water: 6000 }); const hold = { mode: 'ace', y: 0.2 }; run(a, hold, 1); run(b, hold, 1); run(a, hold, 2); run(b, { ...hold, drop: true }, 2); console.log('leap', (b.y - a.y).toFixed(1)); assert.ok(b.y > a.y + 4 && b.water === 0); });
const sea = (sink, speed = 62) => { const s = newPlane({ x: 0, z: -2300, y: 12, speed }); s.dir = V.unit({ x: 0, y: -sink / speed, z: -1 }); s.airTime = 9; return s; };
test('scooping: gentle fills, steep breaks', () => {
  const s = sea(2); run(s, (q) => ({ y: q.y > 2.6 ? -0.12 : 0.02 }), 14); console.log('filled', s.water.toFixed(0), 'speed', s.speed.toFixed(0), s.over, s.health); assert.ok(s.water === PLANE.tank && !s.over);
  run(s, { y: 0.6, boost: true }, 6); assert.ok(s.y > 20, `climbs away: ${s.y}`);
  const c = sea(26); run(c, { mode: 'ace', y: -0.2 }, 2); assert.equal(c.over, 'crash');
});
test('take off from the strip, land on it', () => {
  const h = STRIP.heading, at = (d) => ({ x: STRIP.x - Math.sin(h) * d, z: STRIP.z - Math.cos(h) * d }), s = newPlane({ ...at(-290), heading: h }); let off = 0;
  run(s, (q) => ({ go: true, y: q.speed > 38 ? 0.4 : 0 }), 22, 60, (q) => { if (!off && q.mode === 'air') off = Math.hypot(q.x - at(-290).x, q.z - at(-290).z); }); console.log('take-off run', off.toFixed(0)); assert.ok(s.mode === 'air' && !s.over && off > 120 && off < 430);
  const l = newPlane({ ...at(-700), y: STRIP.y + 40, heading: h, speed: 52 }); run(l, (q) => ({ brake: true, y: q.mode === 'ground' ? 0 : q.y > STRIP.y + 9 ? -0.13 : -0.045 }), 26); console.log('landed', l.mode, l.over, l.speed.toFixed(1), l.health.toFixed(2)); assert.ok(l.mode === 'ground' && !l.over);
});
test('the same at 30, 60 and 120 frames', () => { const e = [30, 60, 120].map((hz) => run(high(), (q, t) => ({ x: Math.sin(t), y: 0.5 * Math.cos(t * 0.7) }), 10, hz)); for (const s of e) assert.ok(Math.hypot(s.x - e[2].x, s.y - e[2].y, s.z - e[2].z) < 12); });
test('five minutes of wild input: no NaN, always over or flying', () => { let q = 7; const r = () => (q = q * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 30; k++) { const s = high({ x: r() * 2000 - 1000, z: r() * 2000 - 1000 }); let i = {}; run(s, (_, t) => { if ((t * 60 | 0) % 40 === 0) i = { mode: r() < 0.5 ? 'ace' : 'aim', x: r() * 2 - 1, y: r() * 2 - 1, boost: r() < 0.3, brake: r() < 0.3, drop: r() < 0.1 }; return i; }, 10); assert.ok(Number.isFinite(s.x + s.y + s.z + s.speed + s.alpha + s.u.x)); assert.ok(s.speed < 190, String(s.speed)); } });
