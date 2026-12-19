import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, scoreLanding, wrap, dirOf, flat, AHEAD } from '../src/ar/rules.js';

const cam = (x, y, z, heading = 0, pitch = 0) => { const d = dirOf(heading); return { x, y, z, f: { x: d.x * Math.cos(pitch), y: Math.sin(pitch), z: d.z * Math.cos(pitch) } }; };
const DOWN = -0.9;

// Two airports 4 m apart along -z. The player ends at B and then flies back to A.
function ready(hz = 60) {
  const g = new Game(() => 0.5);
  let c = cam(0, 1.5, 0, 0, DOWN);
  assert.ok(g.place(Game.floorPoint(c), c));
  for (let z = 0; z > -4; z -= 1 / hz) g.update(1 / hz, (c = cam(0, 1.5, z, 0, DOWN)));
  assert.ok(g.place(Game.floorPoint(c), c));
  return { g, c };
}

// Fly from B to A: turn round, walk, stop over the runway, tilt the phone down at `tilt` radians a second.
function flight(hz, tilt, finalHeading = Math.PI, off = 0) {
  const { g } = ready(hz), dt = 1 / hz;
  let z = -4.2, pitch = -0.3; const y = 1.5;
  assert.ok(g.takeOff(cam(0, y, z, Math.PI)));
  const stop = g.airports[0].z - AHEAD;
  for (let i = 0; i < hz * 3; i++) g.update(dt, cam(0, y, z, Math.PI, pitch));
  while (z < stop) g.update(dt, cam(0, y, (z += 0.7 * dt), Math.PI, pitch));
  for (let i = 0; i < hz * 1.5; i++) g.update(dt, cam(off, y, z, finalHeading, pitch));
  for (let i = 0; i < hz * 12 && g.state === 'fly'; i++) g.update(dt, cam(off, y, z, finalHeading, (pitch = Math.max(-1.3, pitch - tilt * dt))));
  return g;
}

test('a second airport too close is refused', () => {
  const g = new Game(), c = cam(0, 1.5, 0, 0, DOWN);
  g.place(Game.floorPoint(c), c);
  assert.equal(g.place(Game.floorPoint(c), c), false);
  assert.equal(g.state, 'placeB');
});

test('looking at the horizon gives no floor point', () => assert.equal(Game.floorPoint(cam(0, 1.5, 0, 0, 0)), null));

test('the route follows the walked path in the direction of flight', () => {
  const { g } = ready();
  assert.ok(g.route.length >= 5);
  assert.ok(flat(g.route[0], g.home) < 0.01 && flat(g.route.at(-1), g.dest) < 0.01);
});

test('a slow, straight landing earns three stars', () => {
  const g = flight(60, 0.12);
  assert.equal(g.state, 'result'); assert.ok(g.last.hit);
  assert.equal(g.last.stars, 3, JSON.stringify(g.last));
});

test('throwing the phone down crashes', () => { const g = flight(60, 4); assert.equal(g.last.crash, true, JSON.stringify(g.last)); });

test('a faster landing never scores higher', () => {
  const s = [0.1, 0.3, 0.6, 1.2].map((v) => flight(60, v).last.total);
  for (let i = 1; i < s.length; i++) assert.ok(s[i] <= s[i - 1], s.join());
});

test('a wrong angle costs points', () => assert.ok(scoreLanding({ sink: 0.2, angle: 0.6, across: 0, pace: 0.5 }).total < scoreLanding({ sink: 0.2, angle: 0, across: 0, pace: 0.5 }).total));

test('missing the runway is not a landing', () => { const g = flight(60, 0.12, Math.PI, 0.45); assert.equal(g.last.hit, false); assert.equal(g.last.stars, 0); });

test('the same flight scores alike at 30, 60 and 120 frames a second', () => {
  const s = [30, 60, 120].map((hz) => flight(hz, 0.4).last.total);
  assert.ok(Math.max(...s) - Math.min(...s) <= 6, s.join());
});

test('the plane never touches the floor away from the runway', () => {
  const { g } = ready();
  g.takeOff(cam(0, 1.5, -4.2, Math.PI));
  for (let i = 0; i < 400; i++) { g.update(1 / 60, cam(3, 0.4, -6, 0, -1.2)); assert.ok(g.plane.y > 0.04); }
});

test('after a retry the player must step back first', () => {
  const g = flight(60, 0.12), z = g.airports[0].z - AHEAD;
  g.retry(cam(0, 1.5, z, Math.PI));
  for (let i = 0; i < 200; i++) g.update(1 / 60, cam(0, 0.9, z, Math.PI));
  assert.equal(g.state, 'fly');
});

test('flying back swaps airports, and a crash does not', () => {
  const g = flight(60, 0.12); g.flyBack();
  assert.equal(g.here, 0); assert.equal(g.state, 'ready');
  const bad = flight(60, 4); bad.flyBack(); assert.equal(bad.state, 'result');
});

test('the first way back can be landed straight on from the walked path', () => {
  const { g } = ready(); const d = dirOf(g.dest.heading), r = g.route, a = r.at(-3), b = r.at(-1);
  assert.ok((b.x - a.x) * d.x + (b.z - a.z) * d.z > 0, 'runway faces the arriving player');
  const h = dirOf(g.home.heading); assert.ok((r[2].x - r[0].x) * h.x + (r[2].z - r[0].z) * h.z > 0, 'take-off leads to the way out');
});

test('walking does not let the plane fall back towards the phone', () => {
  for (const pitch of [0, -0.4, -0.7]) for (const pace of [0.5, 1, 1.4]) {
    const { g } = ready(); let z = -4.2; g.dest.z = 40; g.takeOff(cam(0, 1.5, z, Math.PI));
    for (let i = 0; i < 360; i++) g.update(1 / 60, cam(0, 1.5, (z += pace / 60), Math.PI, pitch));
    assert.ok(Math.abs(g.plane.z - z - AHEAD) < 0.1, `${pitch} ${pace}: ${(g.plane.z - z).toFixed(2)} m`);
  }
});

test('the plane stays where the middle of the screen points', () => {
  const { g } = ready(); g.dest.z = 40; g.takeOff(cam(0, 1.5, -4.2, Math.PI));
  for (let i = 0; i < 240; i++) g.update(1 / 60, cam(0, 1.5, -4.2, Math.PI + 0.8, -0.5));
  const p = g.plane, d = dirOf(Math.PI + 0.8);
  assert.ok(Math.hypot(p.x - d.x * AHEAD, p.z + 4.2 - d.z * AHEAD, p.y - (1.5 - Math.tan(0.5) * AHEAD)) < 0.05);
});

test('looking straight down does not spin the plane', () => {
  const { g } = ready(); g.dest.z = 40; g.takeOff(cam(0, 1.5, -4.2, Math.PI));
  for (let i = 0; i < 200; i++) g.update(1 / 60, cam(0, 1.5, -4.2, Math.PI, -0.5));
  for (let i = 0; i < 60; i++) g.update(1 / 60, cam(0, 1.5, -4.2, i, -1.5));
  assert.ok(Math.abs(wrap(g.plane.heading - Math.PI)) < 0.05);
});
