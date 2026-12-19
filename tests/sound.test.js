// The pure parts of the flying sound: numbers and loops. What it sounds like is for human ears.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PUFF_HZ, engineMix, placeMix, purrLoop, windLoops } from '../content/sounds.js';

const TYPES = ['glider', 'firefighter', 'jet'], LEVELS = ['purr', 'low', 'body', 'air', 'flap'];
const sum = (m) => LEVELS.reduce((n, k) => n + m[k], 0);

test('no power is silence for every plane', () => { for (const t of TYPES) assert.equal(sum(engineMix(t, 0, 1, { climb: -1, turn: 1, surge: 1 })), 0); });
test('only the firefighter has a propeller, and a missing type is the firefighter', () => {
  assert.equal(engineMix('glider', 1, 1).purr, 0); assert.equal(engineMix('jet', 1, 1).purr, 0); assert.ok(engineMix('firefighter', 0.1, 0).purr > 0);
  assert.deepEqual(engineMix(undefined, 0.6, 0.5), engineMix('firefighter', 0.6, 0.5));
});
test('boost is louder than cruise, brake is quieter', () => {
  for (const t of TYPES) { const cruise = sum(engineMix(t, 0.6, 0.55)); assert.ok(sum(engineMix(t, 1, 0.8, { surge: 0.3 })) > cruise * 1.25, t); assert.ok(sum(engineMix(t, 0.3, 0.3)) < cruise * 0.8, t); }
});
test('the propeller stays a low putter, far under an insect (about 200 Hz), and works harder in a climb', () => {
  for (let p = 0.05; p <= 1; p += 0.05) for (const speed of [0, 0.5, 1]) for (const climb of [-1, 0, 1]) { const hz = engineMix('firefighter', p, speed, { climb, surge: 1 }).puffHz; assert.ok(hz >= 42 && hz <= 92, `${hz}`); }
  const level = engineMix('firefighter', 0.6, 0.5), up = engineMix('firefighter', 0.6, 0.5, { climb: 1 }); assert.ok(up.puffHz < level.puffHz && up.purr > level.purr);
});
test('wind rises in a dive, flutter comes only in a tight turn, either way', () => {
  assert.ok(engineMix('glider', 0.6, 0.4, { climb: -1 }).air > engineMix('glider', 0.6, 0.4).air);
  assert.equal(engineMix('glider', 0.6, 0.4, { turn: 0.3 }).flap, 0); assert.ok(engineMix('glider', 0.6, 0.4, { turn: 1 }).flap > 0.05);
  assert.deepEqual(engineMix('glider', 0.6, 0.4, { turn: -0.9 }), engineMix('glider', 0.6, 0.4, { turn: 0.9 }));
});
test('bad numbers from the game never reach the speakers', () => {
  for (const t of TYPES) for (const bad of [NaN, undefined, Infinity, -9, 99]) for (const v of Object.values(engineMix(t, 0.5, bad, { climb: bad, turn: bad, surge: bad }))) assert.ok(Number.isFinite(v) && v >= 0, t);
  for (const bad of [NaN, undefined, Infinity, -9]) for (const v of Object.values(placeMix({ pan: bad, distance: bad, muffled: bad }))) assert.ok(Number.isFinite(v));
});
test('far is quieter, a wall is darker, and the plane in the next room can still be heard', () => {
  const near = placeMix(), far = placeMix({ distance: 6 }), wall = placeMix({ distance: 6, muffled: 1 });
  assert.equal(near.gain, 1); assert.ok(far.gain < near.gain && wall.gain < far.gain && wall.hz < far.hz / 5);
  assert.ok(wall.gain > 0.25 && wall.hz > 400); assert.ok(placeMix({ pan: -1 }).pan < -0.5 && placeMix({ pan: 1 }).pan > 0.5);
});
test('the loops are whole, and no step at the seam is bigger than inside', () => {
  for (const loop of [purrLoop(), ...windLoops()]) {
    let biggest = 0; for (let i = 1; i < loop.length; i++) { assert.ok(Number.isFinite(loop[i])); biggest = Math.max(biggest, Math.abs(loop[i] - loop[i - 1])); }
    assert.ok(Math.abs(loop[0] - loop.at(-1)) <= biggest);
  }
});
test('no steady tone in the propeller: between 150 and 1000 Hz the sharpest line holds under 6% of the sound', () => {
  const loop = purrLoop(), rate = 22050, size = 8192, power = new Float64Array(512);
  for (let at = 0; at + size <= loop.length; at += size) for (let k = 56; k < 372; k++) {   // one line is 2.7 Hz
    const w = 2 * Math.PI * k / size, c = 2 * Math.cos(w); let a = 0, b = 0;
    for (let i = 0; i < size; i++) { const v = loop[at + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / size)) + c * a - b; b = a; a = v; }
    power[k] += a * a + b * b - c * a * b;
  }
  const total = power.reduce((n, v) => n + v, 0); assert.ok(Math.max(...power) / total < 0.06, `${Math.max(...power) / total}`); assert.equal(PUFF_HZ, 64);
});
