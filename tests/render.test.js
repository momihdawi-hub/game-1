import test from 'node:test';
import assert from 'node:assert/strict';
import { createStepper, LEVELS } from '../src/render/quality.js';
import { createPool, KIND } from '../src/render/pool.js';
import { openings, MOODS, SUN, GLSL_OPEN } from '../src/render/light.js';
import { ROOMS, DOORS } from '../src/world/house.js';

/** A phone whose frame takes `cost(level)` seconds. */
function run(q, seconds, cost) { let changes = 0; for (let t = 0; t < seconds;) { const dt = cost(q.level); if (q.feed(dt)) changes++; t += dt; } return changes; }
const sync = (ms) => Math.ceil(ms / (1000 / 60) - 0.01) / 60;        // a frame waits for the screen

test('a fast phone climbs to the best picture and stays', () => {
  const q = createStepper(1); run(q, 60, () => 1 / 60); assert.equal(q.level, 0); assert.equal(run(q, 300, () => 1 / 60), 0);
});
test('a slow phone steps down within seconds and settles', () => {
  const q = createStepper(0), cost = (l) => sync([40, 30, 22, 15, 12][l]); run(q, 8, cost); assert.equal(q.level, 3);
  const later = run(q, 600, cost); assert.ok(later <= 4, `${later} changes in ten minutes`); assert.equal(q.level, 3);
});
test('a phone held at 30 frames keeps its detail', () => {
  const q = createStepper(1); run(q, 20, () => 1 / 30); assert.equal(q.level, 1); assert.equal(run(q, 120, () => 1 / 30), 0);
});
test('one hiccup or a sleeping page changes nothing', () => {
  const q = createStepper(1); for (let i = 0; i < 400; i++) assert.equal(q.feed(i === 200 ? 0.2 : i === 250 ? 5 : 1 / 60), false); assert.equal(q.level, 1);
});
test('levels only get lighter', () => { for (let i = 1; i < LEVELS.length; i++) { assert.ok(LEVELS[i].ratio < LEVELS[i - 1].ratio); assert.ok(LEVELS[i].shadow <= LEVELS[i - 1].shadow); } });

const add = (p, kind, life = 1, floor) => p.add(kind, 0, 5, 0, 1, 0, 0, 0.2, 1, 1, 1, 1, life, floor);
test('the pool never grows, and new particles always get in', () => {
  const p = createPool(8), arrays = [p.pos, p.tint, p.info]; for (let i = 0; i < 50; i++) { add(p, KIND.dust); p.step(0.01); } assert.equal(p.count, 8); assert.deepEqual([p.pos, p.tint, p.info], arrays);
  p.add(KIND.drop, 77, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1); assert.ok([...p.pos].includes(77)); p.step(2); assert.equal(p.count, 0);
});
test('particles die one by one without harming the others', () => {
  const p = createPool(8); add(p, KIND.dust, 0.1); add(p, KIND.ripple, 9); add(p, KIND.dust, 0.1); p.step(0.2); assert.equal(p.count, 1); assert.equal(p.info[0], KIND.ripple); assert.equal(p.pos[0].toFixed(2), '0.20');
});
test('drops stop on the floor, and nothing becomes NaN', () => {
  const p = createPool(8); add(p, KIND.confetti, 5, 2); for (let i = 0; i < 120; i++) p.step(1 / 60); assert.equal(p.pos[1], 2); assert.ok([...p.pos, ...p.tint, ...p.info].every(Number.isFinite));
});
test('every room has a mood, and the light falls through the real openings', () => {
  for (const id of Object.keys(ROOMS)) assert.ok(MOODS[id], id); assert.ok(Math.abs(Math.hypot(...SUN) - 1) < 1e-9);
  for (const n of ['living-garden', 'kitchen-garden']) { const d = DOORS[n], o = openings.find((q) => q.room === n.split('-')[0] && q.open); assert.deepEqual([o.c, o.at, o.w, o.y0, o.y1], [d.x, d.z, d.w, d.y0, d.y1]); }
  assert.doesNotMatch(GLSL_OPEN, /--|undefined|NaN/);
});
