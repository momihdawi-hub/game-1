import test from 'node:test';
import assert from 'node:assert/strict';
import { createFire, houses } from '../src/fire.js';
const go = (f, t, each) => { for (let i = 0; i < t * 20; i++) { f.update(0.05); each?.(i / 20); } return f; };
test('there is a town and a forest', () => { const f = createFire(); console.log('houses', f.town.length, 'forest cells', f.forest, 'starts', f.first.length); assert.ok(f.town.length > 45 && f.forest > 3000 && f.first.length === 3); });
test('left alone it grows, runs with the wind and reaches the town', () => {
  const at = []; for (const seed of [1, 2, 3, 4, 5]) { const f = createFire({ seed }); let first = 0; const row = []; for (const t of [30, 60, 90, 120, 180, 240, 300]) { go(f, t - f.time, () => { if (!first && f.lost) first = f.time; }); row.push(f.burning.size); } at.push(first); console.log('seed', seed, 'burning at 30..300 s', row.join(' '), 'first house', first.toFixed(0), 'lost', f.lost, 'burnt', (f.gone / f.forest * 100).toFixed(0) + '%'); }
  assert.ok(at.every((t) => t > 90)); assert.ok(at.filter((t) => t && t < 300).length >= 3);
});
test('low drops kill, high drops only wet', () => {
  const kill = (y) => { const f = createFire({ seed: 2 }); go(f, 25); const k = [...f.burning][0], p = f.mid(k); const n = f.burning.size; for (let i = 0; i < 48; i++) f.release({ x: p.x - 60 + i * 2.5, y: f.high[k] + y, z: p.z }, { x: 40, y: 0, z: 0 }, 125); const b = f.burning.size; let dead = 0; for (let i = 0; i < 400; i++) dead += f.update(0.05).reduce((a, h) => a + h.killed, 0); return [n, b, dead]; };
  const low = kill(30), high = kill(230); console.log({ low, high }); assert.ok(low[2] >= 4 && low[2] > high[2] * 1.5);
});
test('wet forest does not catch', () => { const f = createFire(); const p = f.mid([...f.burning][0]); f.pour(p.x + 400, p.z, 40000, 60); assert.equal(f.light(p.x + 400, p.z), false); });
test('fast enough', () => { const f = createFire(); go(f, 200); const t = performance.now(); go(f, 10); const ms = (performance.now() - t) / 200; console.log('ms a frame', ms.toFixed(2), f.burning.size); assert.ok(ms < 2); });
